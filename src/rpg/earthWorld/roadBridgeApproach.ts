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
