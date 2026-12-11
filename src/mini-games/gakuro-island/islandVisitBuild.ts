import {VISIT_MAX_MS,VISIT_MAX_PLAYERS,VISIT_MAX_SEAT_ID} from './islandVisitWire';

/** Tiny tabletop blueprints only. This rule never reads or writes island terrain, inventory or saves. */
export const VISIT_BUILD_MATERIALS=['wood','stone','glass'] as const;
export type IslandVisitBuildMaterial=typeof VISIT_BUILD_MATERIALS[number];
const plans={
 footbridge:['stone',null,'stone','wood','wood','wood',null,null,null],
 lookout:[null,'glass',null,'wood','wood','wood','stone',null,'stone'],
 pavilion:['wood','glass','wood',null,'stone',null,'wood',null,'wood'],
} as const satisfies Record<string,readonly (IslandVisitBuildMaterial|null)[]>;
export type IslandVisitBuildBlueprint=keyof typeof plans;
export const VISIT_BUILD_BLUEPRINTS=Object.freeze(Object.keys(plans) as IslandVisitBuildBlueprint[]);
type Material=IslandVisitBuildMaterial;
type Blueprint=IslandVisitBuildBlueprint;
type Phase='building'|'complete'|'expired'|'closed';
type Cell=Readonly<{material:Material;seat:number}>|null;
type Command=Readonly<{round:number;attempt:number;now:number;seat:number}>;
export type IslandVisitBuildEvent=
 |Readonly<{type:'tick'|'close';now:number}>
 |Readonly<{type:'approvals';now:number;seats:readonly number[]}>
 |(Command&Readonly<{type:'join'|'leave'}>)
 |(Command&Readonly<{type:'place';cell:number;material:Material}>);
export type IslandVisitBuild=Readonly<{
 phase:Phase;blueprint:Blueprint;round:number;attempt:number;now:number;expiresAt:number;
 approved:readonly number[];joined:readonly number[];board:readonly Cell[];
}>;
const EMPTY:readonly never[]=Object.freeze<never[]>([]);
const validNumber=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const validSeat=(n:number)=>validNumber(n)&&n>0&&n<=VISIT_MAX_SEAT_ID;
const validBlueprint=(input:unknown):input is Blueprint=>typeof input==='string'&&Object.hasOwn(plans,input);
const targetCount=(blueprint:Blueprint)=>plans[blueprint].filter(Boolean).length;
const quota=(blueprint:Blueprint)=>Math.ceil(targetCount(blueprint)/2);
const contribution=(state:IslandVisitBuild,seat:number)=>state.board.filter(c=>c?.seat===seat).length;
const completed=(blueprint:Blueprint,board:readonly Cell[])=>board.filter(Boolean).length===targetCount(blueprint)&&
 new Set(board.filter((c):c is Exclude<Cell,null>=>c!==null).map(c=>c.seat)).size>=2;

/** Host closes or starts one blueprint. Approval, player role, time, expiry, and round come from the room. */
export function createIslandVisitBuild(blueprint:unknown,now:number,expiresAt:number,round:number):IslandVisitBuild|null{
 if(!validBlueprint(blueprint)||!validNumber(now)||!validNumber(expiresAt)||expiresAt<=now||
  expiresAt-now>VISIT_MAX_MS||!validNumber(round)||round===0)return null;
 return Object.freeze({phase:'building',blueprint,now,expiresAt,round,attempt:1,approved:EMPTY,joined:EMPTY,
  board:Object.freeze(plans[blueprint].map(()=>null))});
}

function revise(state:IslandVisitBuild,now:number,approved:readonly number[],joined:readonly number[]):IslandVisitBuild{
 const retired=state.approved.some(s=>!approved.includes(s))||state.joined.some(s=>!joined.includes(s));
 const board=retired?Object.freeze(state.board.map(c=>c&&joined.includes(c.seat)?c:null)):state.board;
 return Object.freeze({...state,now,approved,joined,board,attempt:state.attempt+(retired?1:0),
  phase:completed(state.blueprint,board)?'complete':'building'});
}

export function stepIslandVisitBuild(state:IslandVisitBuild,event:IslandVisitBuildEvent):IslandVisitBuild{
 const now=event.now;
 if(state.phase==='expired'||state.phase==='closed'||!validNumber(now)||now<state.now)return state;
 if(now>=state.expiresAt||event.type==='close')return Object.freeze({...state,now,phase:now>=state.expiresAt?'expired':'closed',
  approved:EMPTY,joined:EMPTY,board:EMPTY});
 if(event.type==='tick')return now===state.now?state:Object.freeze({...state,now});
 if(event.type==='approvals'){
  if(!Array.isArray(event.seats)||event.seats.length>=VISIT_MAX_PLAYERS)return state;
  const seats=[...event.seats];
  if(!seats.every(validSeat)||new Set(seats).size!==seats.length)return state;
  const approved=Object.freeze(seats.sort((a,b)=>a-b));
  return revise(state,now,approved,Object.freeze(state.joined.filter(s=>approved.includes(s))));
 }
 if(!('seat' in event)||event.round!==state.round||event.attempt!==state.attempt||!state.approved.includes(event.seat))return state;
 const {seat}=event,joined=state.joined.includes(seat);
 if(event.type==='join')return joined?state:Object.freeze({...state,now,joined:Object.freeze([...state.joined,seat])});
 if(event.type==='leave')return joined?revise(state,now,state.approved,Object.freeze(state.joined.filter(s=>s!==seat))):state;
 if(event.type!=='place'||state.phase!=='building'||!joined||state.joined.length<2||contribution(state,seat)>=quota(state.blueprint)
  ||!Number.isInteger(event.cell)||event.cell<0||event.cell>=state.board.length||state.board[event.cell]||
  !plans[state.blueprint][event.cell]||event.material!==plans[state.blueprint][event.cell])return state;
 const board=Object.freeze(state.board.map((cell,i)=>i===event.cell?Object.freeze({material:event.material,seat}):cell));
 return Object.freeze({...state,now,board,phase:completed(state.blueprint,board)?'complete':'building'});
}

export function islandVisitBuildView(state:IslandVisitBuild,recipient:Readonly<{role:'host'}>|Readonly<{role:'guest';seat:number}>){
 if(state.phase==='closed'||state.phase==='expired')return Object.freeze({status:'off' as const});
 if(recipient.role==='guest'){
  if(!state.approved.includes(recipient.seat))return Object.freeze({status:'off' as const});
  if(!state.joined.includes(recipient.seat))return Object.freeze({status:'offered' as const,round:state.round,attempt:state.attempt});
 }
 const remaining=recipient.role==='guest'?quota(state.blueprint)-contribution(state,recipient.seat):0;
 return Object.freeze({status:state.phase,blueprint:state.blueprint,round:state.round,attempt:state.attempt,
  target:Object.freeze([...plans[state.blueprint]]),board:Object.freeze(state.board.map(c=>c?.material??null)),
  builders:state.joined.length,remaining,canPlace:remaining>0&&state.joined.length>=2&&state.phase==='building'});
}
