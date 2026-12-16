import {EARTH_CHUNK,type EarthPoint,type EarthProject} from './atlas';
import type {EarthChunk} from './atlasChunk';
import type {VectorShape} from './vectorAtlas';
import {JAPAN_TRAFFIC_OUTLINES} from './earthRoadTrafficJapan';

/** Local-only metadata: do not put roads, traffic or licenses into save/wire state. */
export type TrafficRoad={key:string;a:EarthPoint;b:EarthPoint;width:number;direction:-1|0|1;
 speed:number;elevated:boolean;large:boolean};
const metadata=new WeakMap<EarthChunk,readonly TrafficRoad[]>();
export const earthTrafficRoads=(chunk:EarthChunk)=>metadata.get(chunk)??[];
const token=(v:unknown)=>String(v??'').trim().toLowerCase();
const flag=(v:unknown)=>!['','no','false','0'].includes(token(v));
const vehicular=new Set(['motorway','trunk','primary','secondary','tertiary','residential','unclassified','minor','major','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link']);
const formatPoint=({x,z}:EarthPoint)=>Math.round(x*20)+','+Math.round(z*20);
export const trafficPointKey=formatPoint;

/** Only Japan's mapped regions are enabled initially. Unknown traffic regimes
 * are not guessed from the UI language, clock, or the renderer. */
export function earthTrafficSide(project:Pick<EarthProject,'lat'|'lon'>):'left'|undefined {
 const {lat,lon}=project;
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat<24||lat>46||lon<122||lon>146)return;
 for(const ring of JAPAN_TRAFFIC_OUTLINES){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [x,z]=ring[i],[tx,tz]=ring[j];
   if((z>lat)!==(tz>lat)&&lon<(tx-x)*(lat-z)/(tz-z)+x)inside=!inside;
  }
  if(inside)return 'left';
 }
}
export function rememberEarthTrafficRoads(chunk:EarthChunk,shapes:readonly VectorShape[],roadWidth:(road:Extract<VectorShape,{type:'line'}>)=>number){
 if(chunk.status!=='ready'&&chunk.status!=='imported')return;
 const left=chunk.cx*EARTH_CHUNK,top=chunk.cz*EARTH_CHUNK,pad=4,line:TrafficRoad[]=[];
 for(const shape of shapes){
  if(line.length>=128)break;
  const [l,f,r,bottom]=shape.bounds;
  if(shape.kind!=='road'||shape.type!=='line'||l>left+EARTH_CHUNK+pad||r<left-pad||f>top+EARTH_CHUNK+pad||bottom<top-pad)continue;
  const tags=shape.tags,kind=token(tags.highway),junction=token(tags.junction);
  if(!vehicular.has(kind)||flag(tags.tunnel)||Number(tags.layer)<0||
     [tags.access,tags.motor_vehicle,tags.motorcar].map(token).some(v=>['no','private','customers','delivery','destination','permit'].includes(v))||
     junction==='roundabout'||junction==='circular'||flag(tags['earth:ramp'])||kind.endsWith('_link'))continue;
  const oneWay=token(tags.oneway);
  const direction=oneWay==='-1'||oneWay==='reverse'?-1:['yes','true','1'].includes(oneWay)||kind==='motorway'&&!['no','false','0'].includes(oneWay)?1:0;
  if(oneWay&&!['-1','reverse','yes','true','1','no','false','0'].includes(oneWay))continue;
  const width=roadWidth(shape),length=Math.hypot(shape.a.x-shape.b.x,shape.a.z-shape.b.z);
  if(width<(direction?3.4:4.8)||!Number.isFinite(length)||length<.15)continue;
  const elevated=flag(tags.bridge)||Number(tags.layer)>0;
  const cap=kind==='motorway'?90:kind==='trunk'?65:['primary','major'].includes(kind)?50:['secondary','tertiary'].includes(kind)?40:30;
  const raw=token(tags.maxspeed),speed=raw.match(/^(\d+)(?:\s*(?:km\/h|kph))?$/),mph=raw.match(/^(\d+)\s*mph$/);
  const legal=speed?Number(speed[1]):mph?Number(mph[1])*1.609:cap;
  if(legal<=0)continue;
  const a=shape.a,b=shape.b,key=formatPoint(a)+'/'+formatPoint(b)+'/'+direction+'/'+Number(elevated);
  line.push({key,a,b,width,direction,elevated,large:width>=6.8,speed:Math.min(cap,legal)/3.6});
 }
 if(line.length)metadata.set(chunk,line);
}
