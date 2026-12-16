import {VISIT_MAX_MS,VISIT_MAX_PLAYERS,VISIT_MAX_SEAT_ID} from './islandVisitWire';

export type IslandVisitPondCue='idle'|'waiting'|'bite'|'missed'|'caught';
export type IslandVisitTimedActivity='fish'|'insects';
type Line=Readonly<{seat:number;turn:number;cue:IslandVisitPondCue;biteAt:number;until:number}>;
type Key=Readonly<{seat:number;round:number;attempt:number;now:number}>;
export type IslandVisitPondEvent=
 |Readonly<{type:'tick'|'close';now:number}>
 |Readonly<{type:'approvals';now:number;seats:readonly number[]}>
 |(Key&Readonly<{type:'join'|'leave'}>)
 |(Key&Readonly<{type:'cast'|'reel';turn:number}>);
export type IslandVisitPond=Readonly<{
 round:number;attempt:number;now:number;expiresAt:number;closed:boolean;
 activity:IslandVisitTimedActivity;approved:readonly number[];lines:readonly Line[];
}>;
const EMPTY:readonly never[]=Object.freeze<never[]>([]);
const safe=(value:number)=>Number.isSafeInteger(value)&&value>=0;
const seatOk=(seat:number)=>safe(seat)&&seat>0&&seat<=VISIT_MAX_SEAT_ID;
const COUNT_GOAL=2;
const BITE_MS=7_500;
const catchCount=(lines:readonly Line[])=>lines.filter(l=>l.cue==='caught').length;
const freshLine=(seat:number):Line=>Object.freeze({seat,turn:0,cue:'idle',biteAt:0,until:0});
const cueAt=(line:Line,now:number):Line=>{
 if(line.cue!=='waiting'&&line.cue!=='bite')return line;
 const cue=now>=line.until?'missed':now>=line.biteAt?'bite':'waiting';
 return cue===line.cue?line:Object.freeze({...line,cue});
};

/** Anonymous timed activity. No ordinary terrain, item, reward or save is involved. */
export function createIslandVisitPond(now:number,expiresAt:number,round:number,activity:IslandVisitTimedActivity='fish'):IslandVisitPond|null{
 if(!safe(now)||!safe(expiresAt)||expiresAt<=now||expiresAt-now>VISIT_MAX_MS||!safe(round)||round===0||(activity!=='fish'&&activity!=='insects'))return null;
 return Object.freeze({round,attempt:1,now,expiresAt,closed:false,activity,approved:EMPTY,lines:EMPTY});
}
export function stepIslandVisitPond(state:IslandVisitPond,event:IslandVisitPondEvent):IslandVisitPond{
 const now=event.now;
 if(state.closed||!safe(now)||now<state.now)return state;
 if(now>=state.expiresAt||event.type==='close')return Object.freeze({...state,now,closed:true,approved:EMPTY,lines:EMPTY});
 const progressed=state.lines.map(l=>cueAt(l,now));
 const active=progressed.some((l,i)=>l!==state.lines[i])?Object.freeze({...state,now,lines:Object.freeze(progressed)}):state;
 if(event.type==='tick')return active;
 if(event.type==='approvals'){
  if(!Array.isArray(event.seats)||event.seats.length>=VISIT_MAX_PLAYERS)return active;
  const seats=[...event.seats].sort((a,b)=>a-b);
  if(!seats.every(seatOk)||new Set(seats).size!==seats.length)return active;
  const retired=state.approved.some(s=>!seats.includes(s));
  return Object.freeze({...active,now,attempt:state.attempt+(retired?1:0),approved:Object.freeze(seats),
   lines:Object.freeze(active.lines.filter(l=>seats.includes(l.seat)))});
 }
 if(!('seat' in event)||event.round!==state.round||event.attempt!==state.attempt||!state.approved.includes(event.seat))return active;
 const line=active.lines.find(l=>l.seat===event.seat);
 if(event.type==='join')return line?active:Object.freeze({...active,now,lines:Object.freeze([...active.lines,freshLine(event.seat)])});
 if(event.type==='leave')return line?Object.freeze({...active,now,attempt:state.attempt+1,lines:Object.freeze(active.lines.filter(l=>l!==line))}):active;
 if(!line||active.lines.length<COUNT_GOAL||catchCount(active.lines)>=COUNT_GOAL||!('turn' in event)||event.turn!==line.turn)return active;
 let replacement:Line;
 if(event.type==='cast'&&(line.cue==='idle'||line.cue==='missed')){
  const pattern=(state.round%4+line.turn%4+line.seat%4)%4;
  const insect=state.activity==='insects';
  // Butterflies and dragonflies circle at different speeds before landing.
  const biteAt=now+(insect?1_800+pattern*530:2_300+pattern*310);
  const until=Math.min(biteAt+(insect?6_500:BITE_MS),state.expiresAt);
  if(!safe(biteAt)||until<=biteAt)return active;
  replacement=Object.freeze({...line,cue:'waiting',turn:line.turn+1,biteAt,until});
 }else if(event.type==='reel'&&(line.cue==='waiting'||line.cue==='bite')){
  replacement=Object.freeze({...line,cue:line.cue==='bite'?'caught':'missed'});
 }else return active;
 return Object.freeze({...active,now,lines:Object.freeze(active.lines.map(l=>l===line?replacement:l))});
}
export function islandVisitPondView(state:IslandVisitPond,recipient:Readonly<{role:'host'}>|Readonly<{role:'guest';seat:number}>){
 if(state.closed)return {type:'pond-status',status:'off'} as const;
 const mine=recipient.role==='guest'?state.lines.find(l=>l.seat===recipient.seat):undefined;
 if(recipient.role==='guest'){
  if(!state.approved.includes(recipient.seat))return {type:'pond-status',status:'off'} as const;
  if(!mine)return {type:'pond-offer',round:state.round,attempt:state.attempt,...(state.activity==='insects'?{activity:'insects' as const}:{})} as const;
 }
 const catches=catchCount(state.lines);
 return {type:'pond-board',round:state.round,attempt:state.attempt,anglers:state.lines.length,catches,
  cue:mine?.cue??null,turn:mine?.turn??0,...(state.activity==='insects'?{activity:'insects' as const}:{})} as const;
}
