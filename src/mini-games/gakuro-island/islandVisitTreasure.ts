import {planIslandVisitObservation} from './islandVisitCooperativeWalk';
import {islandVisitWalkStart} from './islandVisitPreview';
import {readIslandVisitWire,VISIT_MAX_MS,VISIT_MAX_PLAYERS,VISIT_MAX_SEAT_ID} from './islandVisitWire';

type Tile=Readonly<{x:number;z:number}>;
type Candidate=Readonly<Tile&{id:number}>;
type Phase='search'|'confirm'|'complete'|'expired'|'closed';
type Clue=Readonly<{origin:Tile;east:number;south:number}>;
type Command=Readonly<{round:number;attempt:number;now:number;seat:number}>;
export type IslandVisitTreasureEvent=
 |Readonly<{type:'tick'|'close';now:number}>
 |Readonly<{type:'approvals';now:number;seats:readonly number[]}>
 |(Command&Readonly<{type:'join'|'leave'}>)
 |(Command&Readonly<{type:'guess'|'confirm';candidate:number}>);
export type IslandVisitTreasure=Readonly<{
 phase:Phase;now:number;expiresAt:number;round:number;attempt:number;
 approved:readonly number[];joined:readonly number[];candidates:readonly Candidate[];
 clue:Clue|null;answer:number|null;finder:number|null;confirmer:number|null;
}>;

const EMPTY:readonly never[]=Object.freeze<never[]>([]);
const isTime=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const isSeat=(n:number)=>Number.isSafeInteger(n)&&n>=1&&n<=VISIT_MAX_SEAT_ID;
const isPositive=(n:number)=>Number.isSafeInteger(n)&&n>0;

/**
 * A volatile local exercise created only after an explicit host choice. The dispatcher owns round
 * sequence, clock, random draw and seat identities. Do not trust these from visitors.
 * Direction and candidates are relative to the approved terrain-only projection, not the real map.
 */
export function createIslandVisitTreasure(input:unknown,now:number,expiresAt:number,round:number,draw:number):IslandVisitTreasure|null{
 const map=readIslandVisitWire(input);
 if(!map||!isTime(now)||!isTime(expiresAt)||expiresAt<=now||expiresAt-now>VISIT_MAX_MS||
  !isPositive(round)||!Number.isFinite(draw)||draw<0||draw>=1)return null;
 const origin=islandVisitWalkStart(map);
 if(!origin)return null;
 const route=planIslandVisitObservation(map,origin);
 if(route.length<3)return null;
 const candidates=Object.freeze([...route].sort((a,b)=>a.z-b.z||a.x-b.x)
  .map((tile,index)=>Object.freeze({id:index+1,x:tile.x,z:tile.z})));
 const hidden=candidates[Math.floor(draw*candidates.length)];
 return Object.freeze({phase:'search',now,expiresAt,round,attempt:1,approved:EMPTY,joined:EMPTY,
  candidates,clue:Object.freeze({origin:Object.freeze({x:origin.x,z:origin.z}),east:hidden.x-origin.x,south:hidden.z-origin.z}),
  answer:hidden.id,finder:null,confirmer:null});
}

function prune(state:IslandVisitTreasure,now:number,approved:readonly number[],joined:readonly number[]):IslandVisitTreasure{
 const reset=(state.finder!==null&&!joined.includes(state.finder))||(state.confirmer!==null&&!joined.includes(state.confirmer));
 // Withdrawal or lost approval invalidates queued actions even when that guest was not the finder.
 const retired=state.approved.some(seat=>!approved.includes(seat))||state.joined.some(seat=>!joined.includes(seat));
 return Object.freeze({...state,now,approved,joined,attempt:state.attempt+(retired?1:0),
  ...(reset?{phase:'search' as const,finder:null,confirmer:null}:{})});
}

export function stepIslandVisitTreasure(state:IslandVisitTreasure,event:IslandVisitTreasureEvent):IslandVisitTreasure{
 const now=event.now;
 if(state.phase==='expired'||state.phase==='closed'||!isTime(now)||now<state.now)return state;
 if(now>=state.expiresAt||event.type==='close')return Object.freeze({...state,now,phase:now>=state.expiresAt?'expired':'closed',
  approved:EMPTY,joined:EMPTY,candidates:EMPTY,clue:null,answer:null,finder:null,confirmer:null});
 if(event.type==='tick')return now===state.now?state:Object.freeze({...state,now});
 if(event.type==='approvals'){
  if(!Array.isArray(event.seats)||event.seats.length>=VISIT_MAX_PLAYERS)return state;
  const seats=[...event.seats];
  if(!seats.every(isSeat)||new Set(seats).size!==seats.length)return state;
  const approved=Object.freeze(seats.sort((a,b)=>a-b));
  return prune(state,now,approved,Object.freeze(state.joined.filter(seat=>approved.includes(seat))));
 }
 if(!('seat' in event)||event.round!==state.round||event.attempt!==state.attempt||!state.approved.includes(event.seat))return state;
 const seat=event.seat,joined=state.joined.includes(seat);
 if(event.type==='join')return joined?state:Object.freeze({...state,now,joined:Object.freeze([...state.joined,seat])});
 if(event.type==='leave')return joined?prune(state,now,state.approved,Object.freeze(state.joined.filter(s=>s!==seat))):state;
 if(!joined||!('candidate' in event)||event.candidate!==state.answer)return state;
 if(event.type==='guess'&&state.phase==='search')return Object.freeze({...state,now,phase:'confirm',finder:seat});
 if(event.type==='confirm'&&state.phase==='confirm'&&state.finder!==seat)
  return Object.freeze({...state,now,phase:'complete',confirmer:seat});
 return state;
}

/** Nothing about the activity is listed to a not-yet-approved visitor. Individual opt-in then unlocks the board. */
export function islandVisitTreasureView(state:IslandVisitTreasure,recipient:Readonly<{role:'host'}>|Readonly<{role:'guest';seat:number}>){
 if(state.phase==='expired'||state.phase==='closed')return Object.freeze({status:'off' as const});
 if(recipient.role==='guest'){
  if(!state.approved.includes(recipient.seat))return Object.freeze({status:'off' as const});
  if(!state.joined.includes(recipient.seat))return Object.freeze({status:'offered' as const,round:state.round,attempt:state.attempt});
 }
 return Object.freeze({status:state.phase,round:state.round,attempt:state.attempt,candidates:state.candidates,clue:state.clue,
  action:recipient.role==='host'||state.phase==='complete'?'none':state.phase==='search'?'guess':
   recipient.seat===state.finder?'wait':'confirm'});
}
