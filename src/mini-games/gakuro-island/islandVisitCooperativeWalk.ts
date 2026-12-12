import {readIslandVisitWire,VISIT_COOP_MAX_CHECKPOINTS as MAX_CHECKPOINTS,VISIT_COOP_MIN_CHECKPOINTS as MIN_CHECKPOINTS,VISIT_COOP_REQUIRED_WALKERS as REQUIRED_WALKERS,VISIT_MAX_MS,VISIT_MAX_PLAYERS,VISIT_MAX_SEAT_ID} from './islandVisitWire';
import type {IslandVisitPreview,IslandVisitTerrain} from './islandVisitPreview';

/**
 * Isolated rules for the explicitly opted-in local exercise.
 * Uses only the host-approved terrain projection. No real island position, identity,
 * save, belongings, learning data, prizes, or network messages are part of this rule.
 */
const RADIUS=12;
type Tile=Readonly<{x:number;z:number}>;
export type IslandVisitObservationPoint=Readonly<Tile&{id:number;terrain:IslandVisitTerrain}>;
type Phase='open'|'closed'|'expired';
type Observation=Readonly<{point:IslandVisitObservationPoint;seats:readonly number[]}>;
export type IslandVisitCooperativeWalk=Readonly<{
 phase:Phase;now:number;expiresAt:number;approvedSeats:readonly number[];observations:readonly Observation[];
}>;
export type IslandVisitCooperativeWalkEvent=
 |Readonly<{type:'tick'|'close';now:number}>
 |Readonly<{type:'approvals';now:number;approvedSeats:readonly number[]}>
 |Readonly<{type:'observe';now:number;seat:number;checkpoint:number}>;

const isTime=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const isSeat=(n:number)=>Number.isSafeInteger(n)&&n>=1&&n<=VISIT_MAX_SEAT_ID;
const isWalkable=(t:IslandVisitTerrain|undefined)=>t!==undefined&&t!=='sea'&&t!=='river';

function terrainDistance(map:IslandVisitPreview,start:number,limit=map.terrain.length){
 const distance=new Int16Array(map.terrain.length).fill(-1),queue=[start];
 distance[start]=0;
 for(let i=0;i<queue.length;i++){
  const index=queue[i],step=distance[index]+1;
  if(step>limit)continue;
  const x=index%map.width,z=Math.floor(index/map.width);
  for(const next of [x>0?index-1:-1,x+1<map.width?index+1:-1,z>0?index-map.width:-1,z+1<map.height?index+map.width:-1]){
   if(next<0||distance[next]!==-1||!isWalkable(map.terrain[next]))continue;
   distance[next]=step;
   queue.push(next);
  }
 }
 return distance;
}

export function planIslandVisitObservation(input:unknown,start:Tile):readonly IslandVisitObservationPoint[]{
 const map=readIslandVisitWire(input);
 if(!map||!start||!Number.isSafeInteger(start.x)||!Number.isSafeInteger(start.z)||
  start.x<0||start.z<0||start.x>=map.width||start.z>=map.height)return Object.freeze([]);
 const origin=start.z*map.width+start.x;
 if(!isWalkable(map.terrain[origin]))return Object.freeze([]);
 const reachable=terrainDistance(map,origin,RADIUS);
 const pool=Array.from(reachable.keys()).filter(i=>reachable[i]>0);
 if(pool.length<MIN_CHECKPOINTS)return Object.freeze([]);
 const seen=new Set<number>(),terrain=new Set<IslandVisitTerrain>(),points:IslandVisitObservationPoint[]=[];
 const separation=Int16Array.from(reachable);
 // Every point stays within a short walk of the entrance. Prefer distinct terrain and
 // separation on the route, using row-major order as the stable tiebreaker.
 while(points.length<MAX_CHECKPOINTS&&points.length<pool.length){
  let best=-1,bestScore=-Infinity;
  for(const index of pool){
   if(seen.has(index))continue;
   const apart=separation[index],tag=map.terrain[index];
   const score=(apart>=2?32:0)+(terrain.has(tag)?0:16)+Math.min(apart,RADIUS);
   if(score>bestScore){best=index;bestScore=score;}
  }
  if(best<0)break;
  seen.add(best);
  const tag=map.terrain[best];
  terrain.add(tag);
  points.push(Object.freeze({id:points.length+1,x:best%map.width,z:Math.floor(best/map.width),terrain:tag}));
  const toPoint=terrainDistance(map,best,2*RADIUS);
  for(const index of pool)if(toPoint[index]>=0)separation[index]=Math.min(separation[index],toPoint[index]);
 }
 return Object.freeze(points);
}

const empty:readonly never[]=Object.freeze([] as never[]);
const stopped=(phase:'expired'|'closed',now:number,expiresAt:number):IslandVisitCooperativeWalk=>
 Object.freeze({phase,now,expiresAt,approvedSeats:empty,observations:empty});

export function createIslandVisitCooperativeWalk(input:unknown,start:Tile,now:number,expiresAt:number):IslandVisitCooperativeWalk|null{
 if(!isTime(now)||!isTime(expiresAt)||expiresAt<=now||expiresAt-now>VISIT_MAX_MS)return null;
 const checkpoints=planIslandVisitObservation(input,start);
 if(checkpoints.length<MIN_CHECKPOINTS)return null;
 return Object.freeze({phase:'open',now,expiresAt,approvedSeats:empty,
  observations:Object.freeze(checkpoints.map(point=>Object.freeze({point,seats:empty})))});
}

/** Only a future authoritative local session may supply approvals and seat identities; never pass client roster data. */
export function stepIslandVisitCooperativeWalk(state:IslandVisitCooperativeWalk,event:IslandVisitCooperativeWalkEvent):IslandVisitCooperativeWalk{
 const now=event.now;
 if(state.phase!=='open'||!isTime(now)||now<state.now)return state;
 if(now>=state.expiresAt)return stopped('expired',now,state.expiresAt);
 if(event.type==='close')return stopped('closed',now,state.expiresAt);
 if(event.type==='approvals'){
  const seats=event.approvedSeats;
  if(!Array.isArray(seats)||seats.length>=VISIT_MAX_PLAYERS)return state;
  const copy=[...seats];
  if(!copy.every(isSeat)||new Set(copy).size!==copy.length)return state;
  const approvedSeats=Object.freeze(copy.sort((a,b)=>a-b));
  const active=new Set(approvedSeats);
  return Object.freeze({...state,now,approvedSeats,
   observations:Object.freeze(state.observations.map(o=>Object.freeze({point:o.point,seats:Object.freeze(o.seats.filter(s=>active.has(s)))})))});
 }
 if(event.type==='observe'){
  if(!state.approvedSeats.includes(event.seat)||!Number.isSafeInteger(event.checkpoint))return state;
  const target=state.observations.find(o=>o.point.id===event.checkpoint);
  if(!target||target.seats.includes(event.seat))return state;
  return Object.freeze({...state,now,
   observations:Object.freeze(state.observations.map(o=>o===target
    ?Object.freeze({point:o.point,seats:Object.freeze([...o.seats,event.seat])}):o))});
 }
 return event.type==='tick'&&now!==state.now?Object.freeze({...state,now}):state;
}

/** Only copy aggregate progress and projection-relative checkpoints to a view; never expose seat membership. */
export function islandVisitCooperativeWalkSummary(state:IslandVisitCooperativeWalk){
 if(state.phase!=='open')return Object.freeze({phase:state.phase,checkpoints:empty,complete:false,requiredWalkers:REQUIRED_WALKERS});
 const checkpoints=Object.freeze(state.observations.map(o=>Object.freeze({...o.point,observedCount:o.seats.length,
  done:o.seats.length>=REQUIRED_WALKERS})));
 return Object.freeze({phase:state.phase,checkpoints,complete:checkpoints.every(o=>o.done),requiredWalkers:REQUIRED_WALKERS});
}
