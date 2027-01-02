import {earthStreetShapes,installEarthStreetRows,type StreetLocal} from './streetDetails';
import { EARTH_CHUNK, earthChunkAt, earthChunkInWorld, earthChunkKey, type EarthPoint, type EarthProject } from './atlas';
import { type EarthChunk, type VectorState } from './atlasChunk';
import {checkedPhotoBuildings,type PhotoBuilding} from './photoGeometry';
import {MISSING_HEIGHT} from './rasterAtlas';
import {maxGroundPaint} from './groundPaint';
import type { EarthChunks } from './atlasRuntime';

const signed = ['heights', 'water', 'deck', 'base', 'roof'] as const;
const unsigned = ['sources', 'cover', 'track', 'building', 'walls'] as const;
const cells = EARTH_CHUNK ** 2;
const paintMaskBytes=Math.ceil(cells/8), paintBytes=paintMaskBytes+cells*6;
const bytesPerChunk = cells * (signed.length * 2 + unsigned.length);
const statuses = new Set<VectorState>(['ready','imported','failed','unmapped']);
export type EarthChunkWire = {cx: number; cz: number; status: VectorState; fails: number; data: string; paint?: string; groundPaint?: string; roadBelow?: string; photoBuildings?: PhotoBuilding[]; street?: StreetLocal[]};
export type EarthChunkPacket = {type: 'earth-atlas-chunks'; id: string; chunks: EarthChunkWire[]};
const packed = new WeakMap<EarthChunk, EarthChunkWire>();

function encode(chunk: EarthChunk) {
  let cached = packed.get(chunk);
  if (cached) return cached;
  const data = new Uint8Array(bytesPerChunk), view = new DataView(data.buffer);
  let offset = 0;
  for (const key of signed) for (const value of chunk[key]) {
    view.setInt16(offset, value, true);
    offset += 2;
  }
  for (const key of unsigned) {
    data.set(chunk[key], offset);
    offset += cells;
  }
  cached = {cx: chunk.cx, cz: chunk.cz, status: chunk.status, fails: chunk.failures, data: btoa(String.fromCharCode(...data))};
  if(chunk.paint){
    const paint=new Uint8Array(paintBytes);
    for(let i=0;i<cells;i++){
      const wall=chunk.paint[i*2],roof=chunk.paint[i*2+1];
      if(!wall||!roof)continue;
      paint[i>>3]|=1<<(i&7);
      const j=paintMaskBytes+i*6;
      for(const [k,color] of [wall-1,roof-1].entries()){
        paint[j+k*3]=color>>>16;paint[j+k*3+1]=color>>>8;paint[j+k*3+2]=color;
      }
    }
    cached.paint=btoa(String.fromCharCode(...paint));
  }
  if(chunk.groundPaint)cached.groundPaint=btoa(String.fromCharCode(...chunk.groundPaint));
  if(chunk.roadBelow){
    const lower=new Uint8Array(cells*2),view=new DataView(lower.buffer);
    chunk.roadBelow.forEach((y,i)=>view.setInt16(i*2,y,true));
    cached.roadBelow=btoa(String.fromCharCode(...lower));
  }
  if(chunk.photoBuildings)cached.photoBuildings=chunk.photoBuildings;
  const street=earthStreetShapes(chunk);if(street.length)cached.street=street;
  packed.set(chunk, cached);
  return cached;
}

function decode(project: EarthProject, row: EarthChunkWire, around: {cx: number; cz: number}) {
  if (!row || !earthChunkInWorld(project,row.cx,row.cz) || Math.abs(row.cx-around.cx)>9 || Math.abs(row.cz-around.cz)>9 ||
      !statuses.has(row.status) || !Number.isInteger(row.fails) || row.fails<0 || row.fails>32 ||
      typeof row.data !== 'string' || row.data.length !== Math.ceil(bytesPerChunk/3)*4) return undefined;
  let binary: string;
  try { binary = atob(row.data); } catch { return undefined; }
  if (binary.length !== bytesPerChunk) return undefined;
  const data = Uint8Array.from(binary, ch => ch.charCodeAt(0)), view = new DataView(data.buffer);
  let offset = 0;
  const chunk = {cx: row.cx, cz: row.cz, status: row.status, failures: row.fails} as EarthChunk;
  for (const key of signed) {
    chunk[key] = Int16Array.from({length:cells}, () => {const n=view.getInt16(offset,true);offset+=2;return n;});
  }
  for (const key of unsigned) { chunk[key] = data.slice(offset,offset+cells);offset+=cells; }
  if (chunk.sources.some(n=>n>6)||chunk.cover.some(n=>n>12)||chunk.track.some(n=>n>2)||chunk.building.some(n=>n>7)||chunk.walls.some(n=>n>3)) return undefined;
  // Separate optional field: older clients continue to accept the
  // unchanged terrain bytes, and old packets keep the legacy paint.
  if(typeof row.paint==='string'&&row.paint.length===Math.ceil(paintBytes/3)*4)try{
    const binary=atob(row.paint);
    if(binary.length===paintBytes){
      const paint=new Uint32Array(cells*2);
      for(let i=0;i<cells;i++)if(chunk.building[i]&&(binary.charCodeAt(i>>3)&(1<<(i&7)))){
        for(let k=0;k<2;k++){
          const j=paintMaskBytes+i*6+k*3;
          paint[i*2+k]=((binary.charCodeAt(j)<<16)|(binary.charCodeAt(j+1)<<8)|binary.charCodeAt(j+2))+1;
        }
      }
      if(paint.some(Boolean))chunk.paint=paint;
    }
  }catch{ /* Malformed optional paint never discards terrain. */ }
  if(typeof row.groundPaint==='string'&&row.groundPaint.length===Math.ceil(cells/3)*4)try{
    const ground=Uint8Array.from(atob(row.groundPaint),char=>char.charCodeAt(0));
    if(ground.length===cells&&ground.every(code=>code<=maxGroundPaint))chunk.groundPaint=ground;
  }catch{ /* Legacy and malformed optional data use the normal terrain colors. */ }
  if(typeof row.roadBelow==='string'&&row.roadBelow.length===Math.ceil(cells*2/3)*4)try{
    const data=Uint8Array.from(atob(row.roadBelow),ch=>ch.charCodeAt(0));
    if(data.length===cells*2){
      const view=new DataView(data.buffer);
      const lower=Int16Array.from({length:cells},(_,i)=>{const y=view.getInt16(i*2,true);
        return chunk.heights[i]!==MISSING_HEIGHT&&chunk.deck[i]!==MISSING_HEIGHT&&y>=chunk.heights[i]&&y<=chunk.deck[i]-3&&
          (chunk.water[i]===MISSING_HEIGHT||y>chunk.water[i])?y:MISSING_HEIGHT;});
      if(lower.some(y=>y!==MISSING_HEIGHT))chunk.roadBelow=lower;
    }
  }catch{ /* Optional layer; legacy or malformed packets still load. */ }
  if(project.appearance==='photoreal'){chunk.photoBuildings=checkedPhotoBuildings(row.photoBuildings,chunk);installEarthStreetRows(chunk,project,row.street);}
  return chunk;
}

export function earthInterest(point:EarthPoint,radius:number) {
  const center=earthChunkAt(point.x,point.z);
  const keys=new Map<string,{cx:number;cz:number;priority:number}>();
  for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++){
    const cx=center.cx+dx,cz=center.cz+dz;
    keys.set(earthChunkKey(cx,cz),{cx,cz,priority:dx*dx+dz*dz});
  }
  return keys;
}

/** Per-connection natural terrain interest. Player edits use the existing world delta channel. */
export class EarthChunkWriter {
  private sent = new Map<string,EarthChunk>();
  private pending = new Map<string,EarthChunkWire>();
  build(store:EarthChunks, point:EarthPoint):EarthChunkPacket|undefined {
    const keys=earthInterest(point,4);
    for(const key of this.sent.keys())if(!keys.has(key))this.sent.delete(key);
    this.pending.clear();
    for(const [key,{cx,cz}] of [...keys].sort(([,a],[,b])=>a.priority-b.priority)){
      if(this.pending.size>=4)break;
      const chunk=store.get(cx,cz);
      if(chunk&&this.sent.get(key)!==chunk)this.pending.set(key,encode(chunk));
    }
    if(this.pending.size===0)return undefined;
    for(const [key,row] of this.pending)this.sent.set(key,store.get(row.cx,row.cz)!);
    return {type:'earth-atlas-chunks',id:store.project.id,chunks:[...this.pending.values()]};
  }
}

export function applyEarthChunks(store:EarthChunks, point:EarthPoint, packet:EarthChunkPacket) {
  if(packet.id!==store.project.id||!Array.isArray(packet.chunks)||packet.chunks.length>4)return false;
  const center=earthChunkAt(point.x,point.z);
  for(const wire of packet.chunks){
    const chunk=decode(store.project,wire,center);
    if(chunk)store.put(chunk);
  }
  store.unload(new Set(earthInterest(point,5).keys()));
  return true;
}
