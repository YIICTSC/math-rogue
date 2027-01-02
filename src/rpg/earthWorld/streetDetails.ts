import {EARTH_CHUNK,earthXY,inEarthWorld,type EarthProject,type EarthPoint,type GeoPoint} from './atlas';
import type {EarthChunk} from './atlasChunk';
import type {VectorShape} from './vectorAtlas';
export type StreetKind='signal'|'bus'|'lamp'|'bench'|'sign'|'guide'|'place'|'road';
export type StreetLocal=EarthPoint&{id:string;kind:StreetKind;name:string;en?:string;placement:'mapped-node'|'guide-estimate'};
export type StreetPhoto=GeoPoint&{id:string;name:string;title:string;artist:string;license:string;licenseUrl:string;source:string;provider:'commons'|'kartaview';image:string;heading?:number;captured?:string};
export const streetText=(v:unknown,max=100)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f-\u009f]/g,'').trim().slice(0,max):'';
export function validGeo(p:Partial<GeoPoint>){return typeof p.lat==='number'&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=85&&typeof p.lon==='number'&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180;}
export function streetDistance(a:GeoPoint,b:GeoPoint){const p=earthXY(a,b);return Math.hypot(p.x,p.z);}
export function streetLicense(label:string,url:string){return (/^CC BY(-SA)? (2\.0|2\.5|3\.0|4\.0)$/.test(label)&&url===`https://creativecommons.org/licenses/${label.includes('BY-SA')?'by-sa':'by'}/${label.split(' ').at(-1)}/`)||label==='CC0 1.0'&&url==='https://creativecommons.org/publicdomain/zero/1.0/';}
/** Weak local metadata: does not enter collision, saves or server messages. The position of each guide
 * is modeled from source geometry and deliberately is NOT described as a physical sign. */
const pointByShapes=new WeakMap<readonly VectorShape[],readonly StreetLocal[]>();
export function withStreetPoints<T extends VectorShape[]>(shapes:T,points:readonly StreetLocal[]):T{pointByShapes.set(shapes,points);return shapes;}
export const streetPointsOf=(shapes:readonly VectorShape[])=>pointByShapes.get(shapes)??[];
export function mappedVectorPoint(project:EarthProject,coord:unknown,t:Record<string,unknown>,id:string):StreetLocal|undefined{
 if(!Array.isArray(coord)||!validGeo({lat:coord[1],lon:coord[0]}))return;
 const h=String(t.highway??t.kind??t.class??''),name=streetText(t['name:ja']??t.name_ja??t.name),en=streetText(t['name:en']??t.name_en);
 let kind:StreetKind|undefined;
 if(h==='traffic_signals')kind='signal';
 else if(h==='bus_stop')kind='bus';
 else if(h==='street_lamp')kind='lamp';
 else if(t.amenity==='bench'||h==='bench')kind='bench';
 else if(t.information==='guidepost'||h==='guidepost')kind='guide';
 else if(t.traffic_sign||h==='traffic_sign')kind='sign';
 else if(name&&!/^(city|town|village|hamlet|suburb|neighbou?rhood|locality|district|borough|region|county|state|country|bar|pub|nightclub|casino|gambling|alcohol|tobacco|wine|adult)$/.test(h)&&!['bar','pub','nightclub','gambling','casino'].includes(String(t.amenity))&&!['wine','alcohol','tobacco','adult'].includes(String(t.shop)))kind='place';
 if(!kind)return;const point=earthXY(project,{lon:coord[0],lat:coord[1]});if(!inEarthWorld(project,point.x,point.z))return;return {...point,id,kind,name:name||streetText(t.traffic_sign),en,placement:kind==='place'?'guide-estimate':'mapped-node'};
}
const detailByChunk=new WeakMap<EarthChunk,StreetLocal[]>();
export const earthStreetShapes=(c:EarthChunk)=>detailByChunk.get(c)??[];
/** Optional bounded visual metadata for an area the authority already loaded.
 * Remains outside the save and collision state, and malformed rows never affect terrain. */
export function installEarthStreetRows(chunk:EarthChunk,project:EarthProject,raw:unknown){
 if(project.appearance!=='photoreal'||!['ready','imported'].includes(chunk.status)||!Array.isArray(raw)||raw.length>24)return;
 const left=chunk.cx*EARTH_CHUNK,front=chunk.cz*EARTH_CHUNK,seen=new Set<string>(),rows:StreetLocal[]=[];
 for(const p of raw){
  if(!p||typeof p!=='object'||typeof p.id!=='string'||!p.id||p.id.length>250||streetText(p.id,250)!==p.id||seen.has(p.id)||
   !['signal','bus','lamp','bench','sign','guide','place','road'].includes(p.kind)||!['mapped-node','guide-estimate'].includes(p.placement)||(['place','road'].includes(p.kind)?p.placement!=='guide-estimate':p.placement!=='mapped-node')||
   !Number.isFinite(p.x)||!Number.isFinite(p.z)||!inEarthWorld(project,p.x,p.z)||p.x<left||p.x>=left+EARTH_CHUNK||p.z<front||p.z>=front+EARTH_CHUNK)continue;
  seen.add(p.id);rows.push({x:p.x,z:p.z,id:streetText(p.id,250),kind:p.kind,name:streetText(p.name),en:streetText(p.en),placement:p.placement});
 }
 if(rows.length)detailByChunk.set(chunk,rows);
}
export function rememberEarthStreetShapes(chunk:EarthChunk,shapes:readonly VectorShape[],project:EarthProject){
 if(project.appearance!=='photoreal'||!['ready','imported'].includes(chunk.status))return;
 const result:StreetLocal[]=[],seen=new Set<string>(),left=chunk.cx*EARTH_CHUNK,front=chunk.cz*EARTH_CHUNK;
 for(const p of streetPointsOf(shapes)){if(result.length>=24)break;if(inEarthWorld(project,p.x,p.z)&&p.x>=left&&p.x<left+EARTH_CHUNK&&p.z>=front&&p.z<front+EARTH_CHUNK&&!seen.has(p.id)){seen.add(p.id);result.push(p);}}
 for(const s of shapes){
  if(result.length>=24)break;
  const t=s.tags,name=streetText(t['name:ja']??t.name),en=streetText(t['name:en']);
  if(!name||['bar','pub','nightclub','gambling','casino'].includes(String(t.amenity))||['wine','alcohol','tobacco','adult'].includes(String(t.shop)))continue;
  let p:EarthPoint,kind:StreetKind;
  if(s.type==='line'&&s.kind==='road'&&String(t.tunnel??'')!=='yes'){
   const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,len=Math.hypot(dx,dz);
   if(len<8||String(t.highway)==='motorway')continue;
   const margin=Math.max(3.8,Math.min(12,Number(t.width)||Number(t.lanes)*1.8||4));
   p={x:(s.a.x+s.b.x)/2+dz/len*margin,z:(s.a.z+s.b.z)/2-dx/len*margin};kind='road';
  }else if(s.type==='area'&&['building','land','platform'].includes(s.kind)){
   p={x:(s.bounds[0]+s.bounds[2])/2,z:(s.bounds[1]+s.bounds[3])/2};kind='place';
  }else continue;
  if(!inEarthWorld(project,p.x,p.z)||p.x<left||p.x>=left+EARTH_CHUNK||p.z<front||p.z>=front+EARTH_CHUNK)continue;
  const id=kind+':'+name+':'+Math.round(p.x/12)+':'+Math.round(p.z/12);
  if(seen.has(id))continue;seen.add(id);result.push({...p,id,kind,name,en,placement:'guide-estimate'});
 }
 detailByChunk.set(chunk,result);
}
export function selectStreetDetails(records:readonly StreetLocal[],x:number,z:number,radius:number,max:number){
 const seen=new Set<string>(),kept:StreetLocal[]=[];
 const sorted=records.filter(p=>Math.hypot(p.x-x,p.z-z)<=radius).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
 for(const p of sorted){
  if(seen.has(p.id)||kept.some(q=>p.name&&p.name===q.name&&p.kind===q.kind&&p.placement===q.placement&&Math.hypot(p.x-q.x,p.z-q.z)<25))continue;
  seen.add(p.id);kept.push(p);if(kept.length>=max)break;
 }
 return kept;
}
