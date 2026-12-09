import type {EarthPoint} from './atlas';
import type {VectorShape} from './vectorAtlas';
type Line=Extract<VectorShape,{type:'line'}>;
const yes=(v:unknown)=>v!==undefined&&!['','false','no','0'].includes(String(v).toLowerCase());
export const earthHighwayKind=(line:Line)=>String(line.tags.highway??'').replace(/_link$/,'');
export const earthExpresswayRamp=(line:Line)=>line.kind==='road'&&(/^(motorway|trunk)_link$/.test(String(line.tags.highway))||['motorway','trunk'].includes(earthHighwayKind(line))&&yes(line.tags['earth:ramp']));
export const earthExpresswayMain=(line:Line)=>line.kind==='road'&&['motorway','trunk'].includes(earthHighwayKind(line))&&!earthExpresswayRamp(line);
type Node={point:EarthPoint;edges:{to:number;distance:number}[]};
const distance=(a:EarthPoint,b:EarthPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const EPS=.16, MAX=176;
function taggedRise(line:Line){
 const layer=Number(line.tags.layer??0)||0;
 return layer>=0&&!yes(line.tags.tunnel)&&(layer>0||yes(line.tags.bridge))
  ?Math.max(5,Math.min(28,layer*5)):0;
}
export const earthExpresswayRise=(line:Line)=>earthExpresswayMain(line)?taggedRise(line):0;
export function earthJunctionHalo(shapes:VectorShape[],bounds:readonly number[]){
 return shapes.some(s=>s.type==='line'&&(earthExpresswayMain(s)||earthExpresswayRamp(s))&&
  s.bounds[0]<=bounds[2]&&s.bounds[2]>=bounds[0]&&s.bounds[1]<=bounds[3]&&s.bounds[3]>=bounds[1])?192:0;
}
/** Inferred gradients apply only to mapped links whose ends connect to actual
 * upper and lower roads. A crossing without a shared node creates no ramp. */
export function earthInterchangeProfiles(shapes:VectorShape[]){
 const links=shapes.filter((s):s is Line=>s.type==='line'&&earthExpresswayRamp(s)&&!yes(s.tags.tunnel)&&distance(s.a,s.b)>.01);
 const roads=shapes.filter((s):s is Line=>s.type==='line'&&s.kind==='road'&&!earthExpresswayRamp(s));
 const interpolants=new Map<Line,{a:number;b:number}>();
 if(!links.length||links.length>900)return interpolants;
 const buckets=new Map<string,number[]>(),nodes:Node[]=[];
 function nearby(p:EarthPoint){
  const x=Math.floor(p.x*4),z=Math.floor(p.z*4);
  for(let j=z-1;j<=z+1;j++)for(let i=x-1;i<=x+1;i++)
   for(const idx of buckets.get(i+','+j)??[])if(distance(nodes[idx].point,p)<=EPS)return idx;
  return -1;
 }
 const node=(p:EarthPoint)=>{
  const previous=nearby(p);if(previous>=0)return previous;
  const key=Math.floor(p.x*4)+','+Math.floor(p.z*4),list=buckets.get(key)??[];
  const index=nodes.length;nodes.push({point:p,edges:[]});list.push(index);buckets.set(key,list);return index;
 };
 const edges=links.map(line=>{
  const a=node(line.a),b=node(line.b),d=distance(line.a,line.b);
  if(a!==b){nodes[a].edges.push({to:b,distance:d});nodes[b].edges.push({to:a,distance:d});}
  return {line,a,b,d};
 });
 const upper=new Map<number,number>(),ground=new Set<number>();
 for(const road of roads)for(const p of [road.a,road.b]){
  const id=nearby(p);if(id<0)continue;
  const rise=earthExpresswayRise(road);
  if(rise>0)upper.set(id,Math.max(rise,upper.get(id)??0));
  else if(!yes(road.tags.tunnel)&&!yes(road.tags.bridge)&&!(Number(road.tags.layer)||0)&&
   !['footway','path','cycleway','steps','pedestrian'].includes(earthHighwayKind(road)))ground.add(id);
 }
 // Endpoints also used by a raised mainline are elevated, even if vector data
 // includes a nearby at-grade stub snapped to the same node.
 for(const id of upper.keys())ground.delete(id);
 // Some mapped ramps themselves cross another road on a viaduct without
 // touching a bridge-tagged motorway. Keep their explicitly elevated part.
 for(const {line,a,b} of edges){
  const rise=taggedRise(line);
  if(rise)for(const id of [a,b])if(!ground.has(id))upper.set(id,Math.max(rise,upper.get(id)??0));
 }
 if(!upper.size||!ground.size)return interpolants;
 function shortest(anchors:Iterable<number>){
  const ds=new Float64Array(nodes.length).fill(Infinity),selected=new Int32Array(nodes.length).fill(-1);
  const done=new Uint8Array(nodes.length);
  for(const n of anchors){ds[n]=0;selected[n]=n;}
  for(let i=0;i<nodes.length;i++){
   let at=-1;for(let j=0;j<nodes.length;j++)if(!done[j]&&(at<0||ds[j]<ds[at]))at=j;
   if(at<0||ds[at]>MAX)break;done[at]=1;
   for(const e of nodes[at].edges)if(ds[at]+e.distance<ds[e.to]){
    ds[e.to]=ds[at]+e.distance;selected[e.to]=selected[at];
   }
  }
  return {ds,selected};
 }
 const high=shortest(upper.keys()),low=shortest(ground);
 const value=(id:number)=>{
  const d=high.ds[id]+low.ds[id],rise=upper.get(high.selected[id])??0;
  return d<=MAX&&d>=rise*2.5&&rise>0?rise*low.ds[id]/d:undefined;
 };
 for(const {line,a,b,d} of edges){
  const ya=value(a),yb=value(b);
  if(ya!==undefined&&yb!==undefined&&Math.abs(ya-yb)<=d*.45)interpolants.set(line,{a:ya,b:yb});
 }
 return interpolants;
}
export function earthInterchangeRise(line:Line,profile:{a:number;b:number},x:number,z:number){
 const dx=line.b.x-line.a.x,dz=line.b.z-line.a.z;
 const t=Math.max(0,Math.min(1,((x-line.a.x)*dx+(z-line.a.z)*dz)/(dx*dx+dz*dz)));
 return Math.round(profile.a+(profile.b-profile.a)*t);
}

type Approach={fromA:boolean;startRise:number;distance:number};
/** A viaduct can split from an unraised part of the same expressway way.
 * Carry the grade down the mapped continuation instead of leaving a wall at
 * the tag boundary. Do not apply this to ordinary city streets crossing it. */
export function earthExpresswayApproaches(shapes:VectorShape[]){
 const main=shapes.filter((s):s is Line=>s.type==='line'&&earthExpresswayMain(s)&&!yes(s.tags.tunnel)&&distance(s.a,s.b)>.01);
 const out=new Map<Line,Approach[]>();
 const scale=5;
 const index=new Map<string,{line:Line;at:EarthPoint;end:EarthPoint;fromA:boolean}[]>();
 for(const line of main)if(!earthExpresswayRise(line)&&!yes(line.tags.bridge)&&!(Number(line.tags.layer)||0)){
  for(const [i,at] of [line.a,line.b].entries()){
   const key=Math.floor(at.x*scale)+','+Math.floor(at.z*scale),list=index.get(key)??[];
   list.push({line,at,end:i===0?line.b:line.a,fromA:i===0});index.set(key,list);
  }
 }
 for(const bridge of main){
  const rise=earthExpresswayRise(bridge);
  if(!rise)continue;
  for(const [start,before] of [[bridge.a,bridge.b],[bridge.b,bridge.a]]){
   const pending=[{at:start,before,travel:0}],seen=new Set<Line>(),length=Math.max(28,rise*6);
   for(let i=0;i<pending.length&&i<128;i++){
    const frontier=pending[i],{at,before,travel}=frontier,ix=Math.floor(at.x*scale),iz=Math.floor(at.z*scale);
    for(let z=iz-1;z<=iz+1;z++)for(let x=ix-1;x<=ix+1;x++)for(const edge of index.get(x+','+z)??[]){
     const {line,end}=edge,segment=distance(at,end),prev=distance(at,before);
     if(seen.has(line)||distance(edge.at,at)>EPS||!segment||!prev||earthHighwayKind(line)!==earthHighwayKind(bridge)||
       (end.x-at.x)*(at.x-before.x)+(end.z-at.z)*(at.z-before.z)<.65*segment*prev||
       line.tags.ref&&bridge.tags.ref&&line.tags.ref!==bridge.tags.ref)continue;
     seen.add(line);
     const rows=out.get(line)??[];
     rows.push({fromA:edge.fromA,startRise:rise*(1-travel/length),distance:length-travel});out.set(line,rows);
     if(travel+segment<length)pending.push({at:end,before:at,travel:travel+segment});
    }
   }
  }
 }
 return out;
}
export function earthExpresswayApproachRise(line:Line,profiles:Approach[]|undefined,x:number,z:number){
 if(!profiles?.length)return 0;
 const dx=line.b.x-line.a.x,dz=line.b.z-line.a.z,len=Math.hypot(dx,dz);
 const at=Math.max(0,Math.min(len,((x-line.a.x)*dx+(z-line.a.z)*dz)/len));
 let grade=0;
 for(const p of profiles)grade=Math.max(grade,p.startRise*(1-(p.fromA?at:len-at)/p.distance));
 return Math.round(grade);
}
