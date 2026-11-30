import * as THREE from 'three';
import {earthGeo,inEarthWorld,type EarthProject} from './atlas';
import {MISSING_HEIGHT,type ElevationResult} from './rasterAtlas';

const TILE = 256;
const STEP = 32;
const CELLS = TILE / STEP;
type Tile = {x:number;z:number;values:ElevationResult; mesh?:THREE.Mesh;mask?:string};
export type ReliefSampler = (x:number,z:number,signal:AbortSignal)=>Promise<ElevationResult>;

export function reliefSamplePoints(project:EarthProject,x:number,z:number){
  return Array.from({length:(CELLS+1)**2},(_,index)=>{
    const east=x+index%(CELLS+1)*STEP,south=z+Math.floor(index/(CELLS+1))*STEP;
    return inEarthWorld(project,east,south)?earthGeo(project,{x:east,z:south}):undefined;
  });
}

function geometry(tile:Tile,nearX:number,nearZ:number,hole:number){
  const positions:number[]=[], normals:number[]=[], colors:number[]=[];
  const pigment=new THREE.Color();
  const heights=tile.values.heights;
  for(let j=0;j<CELLS;j++)for(let i=0;i<CELLS;i++){
    const x=i*STEP,z=j*STEP, ax=tile.x+x+STEP/2,az=tile.z+z+STEP/2;
    if(Math.abs(ax-nearX)<hole&&Math.abs(az-nearZ)<hole)continue;
    const n=j*(CELLS+1)+i, a=heights[n],b=heights[n+1],c=heights[n+CELLS+1],d=heights[n+CELLS+2];
    if([a,b,c,d].includes(MISSING_HEIGHT))continue;
    positions.push(x,a-1.2,z, x,c-1.2,z+STEP, x+STEP,b-1.2,z,
      x+STEP,b-1.2,z, x,c-1.2,z+STEP, x+STEP,d-1.2,z+STEP);
    const grade=Math.max(a,b,c,d)-Math.min(a,b,c,d),altitude=(a+b+c+d)/4;
    pigment.set(altitude<1?'#367ca3':altitude>2200?'#afae9e':grade>32?'#637562':'#748561');
    for(let k=0;k<6;k++){normals.push(0,1,0);colors.push(pigment.r,pigment.g,pigment.b);}
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  shape.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  shape.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  shape.computeVertexNormals();
  return shape;
}

export class EarthRelief {
  readonly group = new THREE.Group();
  private material = new THREE.MeshLambertMaterial({vertexColors:true});
  private tiles = new Map<string,Tile>();
  private running = new Map<string,AbortController>();
  private wanted = new Map<string,{x:number;z:number}>();
  private missing = new Map<string,number>();
  private sampled?: ReliefSampler;
  private center = {x:0,z:0};
  private selection = '';
  private mask = '';
  constructor(private map:EarthProject, private low:boolean) {}
  update(sample:ReliefSampler|undefined,x:number,z:number) {
    if(!sample)return;
    this.sampled=sample;
    const gx=Math.floor(x/TILE),gz=Math.floor(z/TILE);
    const radius=this.low?2:4;
    const key=[gx,gz,radius].join(':');
    this.center={x:Math.floor(x/16)*16+8,z:Math.floor(z/16)*16+8};
    const mask=[this.center.x,this.center.z].join(':');
    if(mask!==this.mask){this.mask=mask;for(const row of this.tiles.values())this.render(row);}
    if(key===this.selection)return;
    this.selection=key;
    const rows=[];
    for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++){
      const px=(gx+dx)*TILE,pz=(gz+dz)*TILE;
      if(this.map.size&&(px+TILE< -this.map.size/2||px>=this.map.size/2||pz+TILE< -this.map.size/2||pz>=this.map.size/2))continue;
      rows.push({x:px,z:pz,d:dx*dx+dz*dz});
    }
    this.wanted=new Map(rows.sort((a,b)=>a.d-b.d).map(row=>[[row.x,row.z].join(','),row]));
    for(const [id,c] of this.running)if(!this.wanted.has(id))c.abort();
    for(const id of this.missing.keys())if(!this.wanted.has(id))this.missing.delete(id);
    for(const [id,t] of this.tiles)if(!this.wanted.has(id)){
      if(t.mesh){t.mesh.geometry.dispose();this.group.remove(t.mesh);}
      this.tiles.delete(id);
    }
    this.pump();
  }
  private render(tile:Tile) {
    const hole = this.low?70:86;
    const c=this.center;
    const touch=tile.x<c.x+hole&&tile.x+TILE>c.x-hole&&tile.z<c.z+hole&&tile.z+TILE>c.z-hole;
    const mask=touch?this.mask:'';
    if(tile.mesh&&tile.mask===mask)return;
    const next=geometry(tile,c.x,c.z,hole);
    if(tile.mesh){tile.mesh.geometry.dispose();tile.mesh.geometry=next;}
    else {
      tile.mesh=new THREE.Mesh(next,this.material);
      tile.mesh.position.set(tile.x,0,tile.z);
      this.group.add(tile.mesh);
    }
    tile.mask=mask;
  }
  private pump() {
    const sample=this.sampled;
    if(!sample)return;
    for(const [key,p] of this.wanted){
      if(this.running.size>=2)break;
      if(this.tiles.has(key)||this.running.has(key)||(this.missing.get(key)??0)>Date.now())continue;
      const timer=new AbortController();
      this.running.set(key,timer);
      void sample(p.x,p.z,timer.signal).then(result=>{
        if(timer.signal.aborted||!this.wanted.has(key))return;
        if(result.sources.some(Boolean)){
          const tile={...p,values:result};
          this.tiles.set(key,tile);this.render(tile);
        }else this.missing.set(key,Date.now()+60_000);
      }).catch(()=>{if(!timer.signal.aborted)this.missing.set(key,Date.now()+60_000);}).finally(()=>{
        this.running.delete(key); this.pump();
      });
    }
  }
  dispose() {
    this.wanted.clear();
    for(const run of this.running.values())run.abort();
    for(const tile of this.tiles.values())tile.mesh?.geometry.dispose();
    this.tiles.clear();
    this.group.removeFromParent();this.group.clear();this.material.dispose();
  }
}
