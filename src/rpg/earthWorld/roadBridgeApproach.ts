import type {EarthChunk} from './atlasChunk';
import type {EarthPoint} from './atlas';
import type {VectorShape} from './vectorAtlas';
import {MISSING_HEIGHT} from './rasterAtlas';

type Line = Extract<VectorShape,{type:'line'}>;
const streets = new Set(['primary','secondary','tertiary','unclassified','residential','living_street','service']);
const JOINT_EPSILON = .12;
export const BRIDGE_APPROACH_LENGTH = 9;
const PORTAL_PROBE = .25;
const enabled = (v: unknown) => v !== undefined && !['', 'no', 'false', '0'].includes(String(v).trim().toLowerCase());
const taggedBridge = (line: Line) => line.kind==='road' && enabled(line.tags.bridge);
const protectedGrade = (line: Line) => ['tunnel','embankment','cutting','ford','incline','covered','ramp'].some(key=>enabled(line.tags[key])) ||
  ['roundabout','circular'].includes(String(line.tags.junction)) || (line.tags.layer!==undefined && Number(line.tags.layer)!==0);
const ordinary = (line: Line) => line.kind==='road' && streets.has(String(line.tags.highway)) && !taggedBridge(line) && !protectedGrade(line);
const distance=(a:EarthPoint,b:EarthPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
function awayFrom(line:Line,p:EarthPoint){
  const a=distance(line.a,p)<=JOINT_EPSILON,b=distance(line.b,p)<=JOINT_EPSILON;
  if(a===b)return undefined;
  const far=a?line.b:line.a,length=distance(far,p);
  return length?{x:(far.x-p.x)/length,z:(far.z-p.z)/length,length}:undefined;
}
const add=(p:EarthPoint,d:EarthPoint,t:number)=>({x:p.x+d.x*t,z:p.z+d.z*t});

export type EarthBridgeApproach = {
  road:Line; bridge:Line; joint:EarthPoint; outward:EarthPoint;
  deckProbe:EarthPoint; middleProbe:EarthPoint; outerProbe:EarthPoint;
};

/** Same street class and exactly two nearly straight, incident vector segments:
 * never infer an approach from parallel proximity, a fork or a guessed connection. */
export function knownEarthBridgeApproaches(shapes:VectorShape[],width:(line:Line)=>number):EarthBridgeApproach[]{
  const transport=shapes.filter((s):s is Line=>s.type==='line'&&(s.kind==='road'||s.kind==='rail'));
  const found:EarthBridgeApproach[]=[];
  for(const bridge of transport){
    if(!taggedBridge(bridge)||protectedGrade(bridge)||!streets.has(String(bridge.tags.highway))||width(bridge)>7)continue;
    for(const joint of [bridge.a,bridge.b]){
      const inward=awayFrom(bridge,joint);
      if(!inward||inward.length<6)continue;
      const others=transport.filter(s=>s!==bridge&&[s.a,s.b].some(p=>distance(p,joint)<=JOINT_EPSILON));
      if(others.length!==1)continue;
      const [road]=others,d=awayFrom(road,joint);
      if(!d||!ordinary(road)||road.tags.highway!==bridge.tags.highway||
        d.length<BRIDGE_APPROACH_LENGTH+1||Math.abs(width(road)-width(bridge))>1||
        inward.x*d.x+inward.z*d.z>-.94)continue;
      const compatible=(key:'name'|'ref')=>bridge.tags[key]===undefined||road.tags[key]===undefined||bridge.tags[key]===road.tags[key];
      if(!compatible('name')||!compatible('ref'))continue;
      found.push({road,bridge,joint,outward:d,deckProbe:add(joint,inward,PORTAL_PROBE),
        middleProbe:add(joint,d,4.5),outerProbe:add(joint,d,BRIDGE_APPROACH_LENGTH)});
    }
  }
  // One ordinary segment can lie between two bridges. Avoid overlapping grades
  // (and async load-order dependence) instead of choosing one endpoint arbitrarily.
  const degrees=new Map<Line,number>();
  for(const a of found)degrees.set(a.road,(degrees.get(a.road)??0)+1);
  return found.filter(a=>degrees.get(a.road)===1);
}

// A nearby segment at the outer anchor can be the same ordinary feature after a
// harmless OSM polyline split. A matching ID alone is not a geometrical join.
export function continuesEarthBridgeApproach(a:EarthBridgeApproach,line:Line){
  const id=a.road.tags['earth:vector-id'];
  if(!id||line===a.road||line.tags['earth:vector-id']!==id||!ordinary(line)||line.tags.highway!==a.road.tags.highway)return false;
  const end=distance(a.road.a,a.joint)>distance(a.road.b,a.joint)?a.road.a:a.road.b;
  const next=awayFrom(line,end);
  return !!next&&next.x*a.outward.x+next.z*a.outward.z>=.94;
}

export function earthBridgeApproachDistance(a:EarthBridgeApproach,p:EarthPoint){
  return (p.x-a.joint.x)*a.outward.x+(p.z-a.joint.z)*a.outward.z;
}

/** Only support the existing default 3 m bridge case on a stable dry approach.
 * The bridge itself keeps the existing raw ground + 3 m deck. */
export function earthBridgeApproachGrade(raw:number,along:number,deckGround:number|undefined,
  middleGround:number|undefined,outerGround:number|undefined):number{
  if(!Number.isFinite(along)||along < -3.5||along>=BRIDGE_APPROACH_LENGTH||!Number.isSafeInteger(raw)||raw===MISSING_HEIGHT||
    [deckGround,middleGround,outerGround].some(v=>v===undefined||v===MISSING_HEIGHT||!Number.isSafeInteger(v)))return raw;
  const deckBase=deckGround!,middle=middleGround!,outer=outerGround!,deck=deckBase+3;
  if(Math.abs(middle-outer)>1||Math.abs(raw-outer)>1||Math.abs(deckBase-outer)>1||deck-outer<2||deck-outer>3)return raw;
  const alpha=1-Math.max(along,0)/BRIDGE_APPROACH_LENGTH;
  const target=Math.round(outer+(deck-outer)*alpha);
  return Math.min(raw+3,Math.max(raw,target));
}

// A short single mapped span can grade its own dry ends. Do not alter incident
// road intersections to match it, e.g. when a small bridge meets a primary road.
export const PROFILE_MAX_SPAN=45;
export type EarthBridgeProfileCandidate={bridge:Line;length:number;direction:EarthPoint};
const mappedShortBridge=(shape:VectorShape):shape is Line=>{
 if(shape.type!=='line'||!taggedBridge(shape)||protectedGrade(shape)||
  !String(shape.tags['earth:vector-id']??'').startsWith('streets:')||
  !streets.has(String(shape.tags.highway)))return false;
 const span=distance(shape.a,shape.b);
 return span>=12&&span<=PROFILE_MAX_SPAN;
};
export function earthBridgeNeedsHalo(shapes:VectorShape[],[left,front,right,back]:readonly number[]){
 return shapes.some(shape=>mappedShortBridge(shape)&&shape.bounds[0]<=right&&shape.bounds[2]>=left&&
  shape.bounds[1]<=back&&shape.bounds[3]>=front);
}
export function earthBridgeProfiles(shapes:VectorShape[],width:(line:Line)=>number):EarthBridgeProfileCandidate[]{
 const roads=shapes.filter((s):s is Line=>s.type==='line'&&s.kind==='road');
 return roads.flatMap(bridge=>{
  const length=distance(bridge.a,bridge.b);
  if(!mappedShortBridge(bridge)||width(bridge)>7)return [];
  const connects=(p:EarthPoint)=>roads.some(s=>s!==bridge&&ordinary(s)&&s.tags['earth:vector-id']&&awayFrom(s,p));
  if(!connects(bridge.a)||!connects(bridge.b))return [];
  return [{bridge,length,direction:{x:(bridge.b.x-bridge.a.x)/length,z:(bridge.b.z-bridge.a.z)/length}}];
 });
}
export async function sampleEarthBridgeProfile(candidate:EarthBridgeProfileCandidate, width:number,
 rawAt:(p:EarthPoint)=>number|undefined|Promise<number|undefined>,waterAt:(p:EarthPoint)=>boolean,blocked:(p:EarthPoint)=>boolean){
 const {bridge,direction:d,length}=candidate;
 if(!Number.isFinite(width)||width<1||width>7)return;
 const half=width/2;
 const wet:Array<{p:EarthPoint;t:number}>=[];
 // Scan the actual rasterized footprint, not a sample grid that can miss
 // a high water cell on a diagonal edge. The width and length are capped.
 const [left,front,right,back]=bridge.bounds;
 for(let z=Math.floor(front-half);z<Math.ceil(back+half);z++)
  for(let x=Math.floor(left-half);x<Math.ceil(right+half);x++){
   const p={x:x+.5,z:z+.5};
   const t=(p.x-bridge.a.x)*d.x+(p.z-bridge.a.z)*d.z;
   if(t>0&&t<length&&distance(p,add(bridge.a,d,t))<=half&&waterAt(p))wet.push({p,t});
  }
 if(!wet.length||waterAt(bridge.a)||waterAt(bridge.b)||wet.some(({p})=>blocked(p)))return;
 const [start,end,...water]=await Promise.all([bridge.a,bridge.b,...wet.map(x=>x.p)].map(rawAt));
 if([start,end,...water].some(v=>v===undefined||v===MISSING_HEIGHT||!Number.isSafeInteger(v)))return;
 const slope=.58;
 const envelope=(t:number)=>Math.max(start!+(end!-start!)*t/length,
  ...wet.map(({t:where},i)=>water[i]!+3-slope*Math.abs(where-t)));
 if(Math.abs(end!-start!)>slope*length||envelope(0)>start!+1||envelope(length)>end!+1)return;
 return (p:EarthPoint)=>{
  const t=Math.max(0,Math.min(length,(p.x-bridge.a.x)*d.x+(p.z-bridge.a.z)*d.z));
  return Math.ceil(envelope(t)-1e-6);
 };
}

// Runtime-only provenance for exact older solo saves. Never sent in a chunk
// packet or written to project/asset caches.
export const MAX_BRIDGE_RESUME_RISE=4;
const bridgeLegacyFloors=new WeakMap<EarthChunk,Map<number,number>>();
export function rememberRaisedBridgeFloor(chunk:EarthChunk,index:number,legacyY:number,nextY:number){
 if(nextY-legacyY<2||nextY-legacyY>MAX_BRIDGE_RESUME_RISE)return;
 let heights=bridgeLegacyFloors.get(chunk);
 if(!heights){heights=new Map();bridgeLegacyFloors.set(chunk,heights);}
 heights.set(index,legacyY);
}
export const legacyBridgeFloor=(chunk:EarthChunk,index:number)=>bridgeLegacyFloors.get(chunk)?.get(index);

// Heights for the mapped longer bridges which cannot use a single short-span
// profile. Keep the existing short-bridge path unchanged.
const CONTINUOUS_MAX_SPAN=180;
const CONTINUOUS_MAX_WIDTH=12;
const RUNOUT=14;
const boundContains=(line:Line,[left,front,right,back]:readonly number[])=>{
 const [l,f,r,b]=line.bounds;
 return l<=right&&r>=left&&f<=back&&b>=front;
};
const mappedDeck=(shape:VectorShape):shape is Line=>shape.type==='line'&&taggedBridge(shape)&&
  ['tunnel','embankment','cutting','ford','incline','covered','ramp'].every(key=>!enabled(shape.tags[key]))&&
  Number(shape.tags.layer??0)>=0&&Number(shape.tags.layer??0)<=1&&
  String(shape.tags['earth:vector-id']??'').startsWith('streets:')&&streets.has(String(shape.tags.highway));

export function earthBridgeProfileHalo(shapes:VectorShape[],bounds:readonly number[]){
 // A matching way ID can carry a polyline split by the vector tile, so the
 // opposite end need not be in the ordinary 32 m request.
 if(shapes.some(s=>mappedDeck(s)&&boundContains(s,bounds)&&(
   distance(s.a,s.b)>PROFILE_MAX_SPAN||Number(s.tags.layer??0)>0||
   shapes.some(t=>mappedDeck(t)&&t!==s&&t.tags['earth:vector-id']===s.tags['earth:vector-id']))))return 192;
 return earthBridgeNeedsHalo(shapes,bounds)?64:0;
}

type Section={line:Line;at:EarthPoint;dir:EarthPoint;length:number;start:number};
export type ContinuousEarthBridge={bridge:Line[];roads:Line[];sections:Section[];length:number};
const sectionEnd=(s:Section)=>add(s.at,s.dir,s.length);
function segmentAt(line:Line,at:EarthPoint,start:number):Section|undefined{
 const d=awayFrom(line,at);
 return d?{line,at,dir:{x:d.x,z:d.z},length:d.length,start}:undefined;
}

/** Only accept a non-branching deck of the same mapped way with a specific
 * road touching each endpoint. No inferred links across water. */
export function continuousEarthBridges(shapes:VectorShape[],width:(line:Line)=>number):ContinuousEarthBridge[]{
 const roads=shapes.filter((s):s is Line=>s.type==='line'&&ordinary(s));
 const groups=new Map<string,Line[]>();
 for(const s of shapes){
  if(!mappedDeck(s)||width(s)>CONTINUOUS_MAX_WIDTH)continue;
  const id=String(s.tags['earth:vector-id']);
  const group=groups.get(id)??[];
  group.push(s);groups.set(id,group);
 }
 const result:ContinuousEarthBridge[]=[];
 for(const bridge of groups.values()){
  const deckLength=bridge.reduce((sum,s)=>sum+distance(s.a,s.b),0);
  if(bridge.length>12||deckLength>CONTINUOUS_MAX_SPAN||deckLength<12||
     bridge.length===1&&deckLength<=PROFILE_MAX_SPAN&&width(bridge[0])<=7&&!Number(bridge[0].tags.layer??0))continue;
  const ends=bridge.flatMap(s=>[s.a,s.b].filter(p=>!bridge.some(t=>t!==s&&awayFrom(t,p))));
  if(ends.length!==2)continue;
  ends.sort((a,b)=>a.x-b.x||a.z-b.z);
  const sections:Section[]=[];
  const used=new Set<Line>();
  let [at,end]=ends,along=0;
  while(used.size<bridge.length){
   const forward=bridge.flatMap(line=>!used.has(line)?(segmentAt(line,at,along)??[]):[]);
   if(forward.length!==1)break;
   const [s]=forward,previous=sections.at(-1);
   if(previous&&s.dir.x*previous.dir.x+s.dir.z*previous.dir.z<.72)break;
   sections.push(s);used.add(s.line);along+=s.length;at=sectionEnd(s);
  }
  if(used.size!==bridge.length||distance(at,end)>JOINT_EPSILON)continue;
  const approaches=ends.map((joint,i)=>{
   const s=i===0?sections[0]:sections[sections.length-1];
   const inward=i===0?s.dir:{x:-s.dir.x,z:-s.dir.z};
   const choices=roads.filter(line=>{
    if(line.tags.highway!==s.line.tags.highway||!line.tags['earth:vector-id']||Math.abs(width(line)-width(s.line))>3)return false;
    const out=awayFrom(line,joint);
    return !!out&&out.length>=4&&out.x*inward.x+out.z*inward.z<-.65;
   });
   return choices.length===1?segmentAt(choices[0],joint,0):undefined;
  });
  const [before,after]=approaches;
  if(!before||!after||before.line===after.line)continue;
  const toward=(q:Section,start:number,reverse=false):Section=>{
   const length=Math.min(q.length-.1,RUNOUT);
   return reverse?{...q,start:start-length,length,at:add(q.at,q.dir,length),dir:{x:-q.dir.x,z:-q.dir.z}}:
     {...q,start,length};
  };
  result.push({bridge,roads:[before.line,after.line],length:along,sections:[toward(before,0,true),...sections,toward(after,along)]});
 }
 return result;
}

/** The station-wise bridge profile is based on DEM ground and mapped surface
 * water. Sample at bounded intervals, envelope at less than one voxel rise
 * per cardinal movement, and keep both dry anchors tied to real road levels. */
export async function sampleContinuousEarthBridge(candidate:ContinuousEarthBridge,width:(line:Line)=>number,
 rawAt:(p:EarthPoint)=>number|undefined|Promise<number|undefined>,waterAt:(p:EarthPoint)=>boolean,
 blocked:(p:EarthPoint)=>boolean){
 const sections=candidate.sections,first=sections[0],last=sections[sections.length-1];
 const low=first.start,high=last.start+last.length,grade=.56;
 if(waterAt(first.at)||waterAt(sectionEnd(last))||blocked(first.at)||blocked(sectionEnd(last)))return;
 type ProfilePoint={p:EarthPoint;t:number;offset:number};
 const points:ProfilePoint[]=[];
 for(const s of sections){
  const n=Math.ceil(s.length/3);
  for(let i=0;i<=n;i++){
   const metres=s.length*i/n,p=add(s.at,s.dir,metres);
   if(blocked(p))return;
   points.push({p,t:s.start+metres,offset:waterAt(p)?3:0});
  }
 }
 // Check every wet raster column across the actual roadway; a water strip
 // can curve between centerline sampling stations.
 for(const s of sections.slice(1,-1)){
  const half=width(s.line)/2,[l,f,r,b]=s.line.bounds;
  for(let z=Math.floor(f-half);z<Math.ceil(b+half);z++)for(let x=Math.floor(l-half);x<Math.ceil(r+half);x++){
   const p={x:x+.5,z:z+.5},t=(p.x-s.at.x)*s.dir.x+(p.z-s.at.z)*s.dir.z;
   if(t<0||t>s.length||distance(p,add(s.at,s.dir,t))>half||!waterAt(p))continue;
   if(blocked(p))return;
   points.push({p,t:s.start+t,offset:3});
  }
 }
 const heights=await Promise.all(points.map(({p})=>rawAt(p)));
 if(heights.some(h=>h===undefined||h===MISSING_HEIGHT||!Number.isSafeInteger(h)))return;
 const start=heights[0]!,end=heights[points.findIndex(({t})=>Math.abs(t-high)<1e-8)]!;
 const envelope=(t:number)=>Math.max(start+(end-start)*(t-low)/(high-low),
  ...points.map(({t:where,offset},i)=>heights[i]!+offset-grade*Math.abs(where-t)));
 if(Math.abs(end-start)>grade*(high-low)||envelope(low)>start+1||envelope(high)>end+1)return;
 return (p:EarthPoint)=>{
  let distanceTo=Infinity,station=low;
  for(const s of sections){
   const t=Math.max(0,Math.min(s.length,(p.x-s.at.x)*s.dir.x+(p.z-s.at.z)*s.dir.z));
   const d=distance(p,add(s.at,s.dir,t));
   if(d<distanceTo){distanceTo=d;station=s.start+t;}
  }
  return {height:Math.ceil(envelope(station)-1e-6),along:station,low,high};
 };
}
