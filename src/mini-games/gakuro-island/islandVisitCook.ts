import {VISIT_MAX_MS,VISIT_MAX_PLAYERS,VISIT_MAX_SEAT_ID} from './islandVisitWire';
export const VISIT_COOK_PHASES=['prep','broth','stir','season','simmer','serve','done'] as const;
export type VisitCookPhase=typeof VISIT_COOK_PHASES[number];
export type VisitCookMove='chop'|'broth'|'stir'|'season'|'serve';
type Key=Readonly<{seat:number;round:number;attempt:number;now:number}>;
export type VisitCookEvent={type:'tick';now:number}|{type:'approvals';now:number;seats:readonly number[]}
 |(Key&{type:'join'|'leave'})|(Key&{type:'act';turn:number;move:VisitCookMove});
export type IslandVisitCook=Readonly<{round:number;attempt:number;turn:number;now:number;expiresAt:number;readyAt:number;
 phase:VisitCookPhase;approved:readonly number[];members:readonly number[];closed:boolean}>;
const safe=(x:number)=>Number.isSafeInteger(x)&&x>=0;
const validSeats=(xs:readonly number[])=>xs.length<VISIT_MAX_PLAYERS&&xs.every(x=>safe(x)&&x>0&&x<=VISIT_MAX_SEAT_ID)&&new Set(xs).size===xs.length;
export function visitCookMove(phase:VisitCookPhase):VisitCookMove|null{
 return phase==='prep'?'chop':phase==='broth'?'broth':phase==='stir'?'stir':phase==='season'?'season':phase==='serve'?'serve':null;
}
function whoActs(s:IslandVisitCook,seat:number){
 if(s.members.length!==2)return null;
 const position=s.phase==='prep'||s.phase==='stir'?0:1;
 return s.members[position]===seat?visitCookMove(s.phase):null;
}
function restart(s:IslandVisitCook,members:readonly number[],now:number):IslandVisitCook{
 return Object.freeze({...s,now,members:Object.freeze(members),attempt:s.attempt+1,phase:'prep',turn:0,readyAt:0});
}
export function createIslandVisitCook(now:number,expiresAt:number,round:number):IslandVisitCook|null{
 if(!safe(now)||!safe(expiresAt)||expiresAt<=now||expiresAt-now>VISIT_MAX_MS||!safe(round)||!round)return null;
 return Object.freeze({round,attempt:1,turn:0,now,expiresAt,readyAt:0,phase:'prep',approved:Object.freeze([]),members:Object.freeze([]),closed:false});
}
export function stepIslandVisitCook(s:IslandVisitCook,event:VisitCookEvent):IslandVisitCook{
 const now=event.now;
 if(s.closed||!safe(now)||now<s.now)return s;
 if(now>=s.expiresAt)return Object.freeze({...restart(s,[],now),approved:Object.freeze([]),closed:true});
 if(s.phase==='simmer'&&now>=s.readyAt)s=Object.freeze({...s,phase:'serve',turn:s.turn+1,now,readyAt:0});
 if(event.type==='tick')return s;
 if(event.type==='approvals'){
  if(!Array.isArray(event.seats)||!validSeats(event.seats))return s;
  const approved=[...event.seats].sort((a,b)=>a-b);
  if(approved.length===s.approved.length&&approved.every((x,i)=>x===s.approved[i]))return s;
  const active=s.members.filter(x=>approved.includes(x));
  const base=Object.freeze({...s,approved:Object.freeze(approved),now});
  return active.length===s.members.length?base:restart(base,active,now);
 }
 if(event.round!==s.round||event.attempt!==s.attempt||!s.approved.includes(event.seat))return s;
 if(event.type==='join')return s.members.includes(event.seat)||s.members.length>=2?s:Object.freeze({...s,now,members:Object.freeze([...s.members,event.seat])});
 if(event.type==='leave')return s.members.includes(event.seat)?restart(s,s.members.filter(x=>x!==event.seat),now):s;
 if(!('turn' in event)||event.turn!==s.turn||!event.move||whoActs(s,event.seat)!==event.move)return s;
 const nextTurn=s.turn+1,phase=VISIT_COOK_PHASES[nextTurn];
 if(!phase)return s;
 const readyAt=phase==='simmer'?now+1800:0;
 if(readyAt>=s.expiresAt)return s;
 return Object.freeze({...s,phase,turn:nextTurn,readyAt,now});
}
export function islandVisitCookView(s:IslandVisitCook,who:{role:'host'}|{role:'guest';seat:number}){
 if(s.closed||who.role==='guest'&&!s.approved.includes(who.seat))return {type:'cook-status',status:'off'} as const;
 if(who.role==='guest'&&!s.members.includes(who.seat))return {type:'cook-offer',round:s.round,attempt:s.attempt,full:s.members.length>=2} as const;
 const role=who.role==='host'?null:s.members.indexOf(who.seat)===0?'prep':'stove';
 const move=who.role==='host'?null:whoActs(s,who.seat);
 return {type:'cook-board',round:s.round,attempt:s.attempt,turn:s.turn,people:s.members.length,phase:s.phase,role,move} as const;
}
