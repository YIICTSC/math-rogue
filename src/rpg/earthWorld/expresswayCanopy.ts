import type {VectorShape} from './vectorAtlas';
import {earthExpresswayMain,earthExpresswayRamp} from './expresswayGrades';

type Footprint=Extract<VectorShape,{type:'area'}>;
type Line=Extract<VectorShape,{type:'line'}>;
type Point=Line['a'];

export function earthExpresswayCanopy(area:Footprint,lines:VectorShape[]){
 const tags=area.tags;
 if(tags.building==='roof'||tags.barrier==='toll_booth'||tags.amenity==='toll_booth')return true;
 // Only infer from a narrow, elongated single-storey mapped footprint. A
 // generic ordinary overlap, station or multi-storey building stays solid.
 if(tags.building!=='yes'||tags.name||tags.amenity||tags.shop||tags.office||area.rings.length!==1||
    Number(tags.height)>7||Number(tags.min_height)>0||Number(tags['building:levels'])>1||
    !String(tags['earth:vector-id']??'').startsWith('buildings:'))return false;
 const ring=area.rings[0];
 if(ring.length<4||ring.length>48)return false;
 let a=ring[0],b=ring[1],axis=0;
 for(let i=0;i<ring.length;i++){
  const p=ring[i],q=ring[(i+1)%ring.length],len=Math.hypot(q.x-p.x,q.z-p.z);
  if(len>axis){a=p;b=q;axis=len;}
 }
 if(axis<32||axis>200)return false;
 const dx=(b.x-a.x)/axis,dz=(b.z-a.z)/axis;
 const project=(p:Point)=>({s:(p.x-a.x)*dx+(p.z-a.z)*dz,t:(p.z-a.z)*dx-(p.x-a.x)*dz});
 const plane=ring.map(project),s0=Math.min(...plane.map(p=>p.s)),s1=Math.max(...plane.map(p=>p.s)),
    t0=Math.min(...plane.map(p=>p.t)),t1=Math.max(...plane.map(p=>p.t)),span=s1-s0,depth=t1-t0;
 if(depth<2||depth>20||span/depth<4)return false;
 const center=(t0+t1)/2;
 const crossings:number[]=[];
 for(const line of lines){
  if(line.type!=='line'||!earthExpresswayMain(line)&&!earthExpresswayRamp(line)||Number(line.tags.layer)<0||
     line.tags.tunnel&&line.tags.tunnel!=='no')continue;
  const p=project(line.a),q=project(line.b),delta=q.t-p.t;
  if((p.t-center)*(q.t-center)>0||Math.abs(delta)<.01||Math.abs(q.s-p.s)>.8*Math.abs(delta))continue;
  const at=p.s+(q.s-p.s)*(center-p.t)/delta;
  if(at>=s0&&at<=s1&&crossings.every(v=>Math.abs(v-at)>5))crossings.push(at);
 }
 return crossings.length>=2;
}
