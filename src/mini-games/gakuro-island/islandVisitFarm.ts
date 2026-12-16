import {VISIT_MAX_MS,VISIT_MAX_PLAYERS,VISIT_MAX_SEAT_ID} from './islandVisitWire';

export type VisitFarmPhase='empty'|'seeded'|'growing'|'ready'|'picked';
export type VisitFarmMove='seed'|'water'|'pick';
export type VisitFarmBedIndex=0|1;
type Bed=Readonly<{stage:VisitFarmPhase;turn:number;ripeAt:number}>;
export type VisitFarmBed=Readonly<{stage:VisitFarmPhase;turn:number;move:VisitFarmMove|null}>;
type Key=Readonly<{seat:number;round:number;attempt:number;now:number}>;
export type VisitFarmEvent=Readonly<{type:'tick';now:number}>|Readonly<{type:'approvals';now:number;seats:readonly number[]}>
 |(Key&Readonly<{type:'join'|'leave'}>)|(Key&Readonly<{type:'tend';bed:VisitFarmBedIndex;turn:number;move:VisitFarmMove}>);
export type IslandVisitFarm=Readonly<{now:number;expiresAt:number;round:number;attempt:number;approved:readonly number[];members:readonly number[];beds:readonly [Bed,Bed];closed:boolean}>;
const safe=(x:number)=>Number.isSafeInteger(x)&&x>=0;
const seatOK=(x:number)=>safe(x)&&x>0&&x<=VISIT_MAX_SEAT_ID;
const emptyBed=():Bed=>Object.freeze({stage:'empty',turn:0,ripeAt:0});
const beds=():IslandVisitFarm['beds']=>Object.freeze([emptyBed(),emptyBed()]);
const equal=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const mature=(b:Bed,now:number):Bed=>b.stage==='growing'&&now>=b.ripeAt?Object.freeze({...b,stage:'ready',turn:b.turn+1}):b;
const allowed=(s:IslandVisitFarm,index:VisitFarmBedIndex,seat:number):VisitFarmMove|null=>{
 if(s.members.length!==2)return null;
 const mine=s.members.indexOf(seat),stage=s.beds[index].stage;
 if(mine<0)return null;
 return stage==='empty'&&mine===index?'seed':stage==='seeded'&&mine!==index?'water':stage==='ready'&&mine===index?'pick':null;
};
const reset=(s:IslandVisitFarm,members:readonly number[],now:number):IslandVisitFarm=>Object.freeze({...s,members:Object.freeze(members),beds:beds(),attempt:s.attempt+1,now});
/** A bounded two-bed visit activity. No link to ordinary farm state or rewards. */
export function createIslandVisitFarm(now:number,expiresAt:number,round:number):IslandVisitFarm|null{
 if(!safe(now)||!safe(expiresAt)||expiresAt<=now||expiresAt-now>VISIT_MAX_MS||!safe(round)||round<1)return null;
 return Object.freeze({now,expiresAt,round,attempt:1,approved:Object.freeze([]),members:Object.freeze([]),beds:beds(),closed:false});
}
export function stepIslandVisitFarm(input:IslandVisitFarm,event:VisitFarmEvent):IslandVisitFarm{
 const now=event.now;
 if(input.closed||!safe(now)||now<input.now)return input;
 if(now>=input.expiresAt)return Object.freeze({...reset(input,[],now),approved:Object.freeze([]),closed:true});
 const first=mature(input.beds[0],now),second=mature(input.beds[1],now);
 let s=input;
 if(first!==input.beds[0]||second!==input.beds[1])s=Object.freeze({...input,beds:Object.freeze<[Bed,Bed]>([first,second]),now});
 if(event.type==='tick')return s;
 if(event.type==='approvals'){
  if(!Array.isArray(event.seats)||event.seats.length>=VISIT_MAX_PLAYERS||!event.seats.every(seatOK)||new Set(event.seats).size!==event.seats.length)return s;
  const approved=[...event.seats].sort((x,y)=>x-y);
  if(equal(s.approved,approved))return s;
  const members=s.members.filter(m=>approved.includes(m));
  const base=Object.freeze({...s,approved:Object.freeze(approved),now});
  return members.length===s.members.length?base:reset(base,members,now);
 }
 if(event.round!==s.round||event.attempt!==s.attempt||!s.approved.includes(event.seat))return s;
 if(event.type==='join')return s.members.includes(event.seat)||s.members.length>=2?s:Object.freeze({...s,members:Object.freeze([...s.members,event.seat]),now});
 if(event.type==='leave')return s.members.includes(event.seat)?reset(s,s.members.filter(m=>m!==event.seat),now):s;
 if(!('bed' in event)||(event.bed!==0&&event.bed!==1))return s;
 const bed=s.beds[event.bed],move=allowed(s,event.bed,event.seat);
 if(!move||move!==event.move||event.turn!==bed.turn)return s;
 const ripeAt=move==='water'?now+1600:0;
 if(ripeAt>=s.expiresAt)return s;
 const changed=Object.freeze({stage:move==='seed'?'seeded':move==='water'?'growing':'picked',turn:bed.turn+1,ripeAt} as const);
 return Object.freeze({...s,now,beds:Object.freeze<[Bed,Bed]>(event.bed===0?[changed,s.beds[1]]:[s.beds[0],changed])});
}
export function islandVisitFarmView(s:IslandVisitFarm,who:{role:'host'}|{role:'guest';seat:number}){
 if(s.closed||who.role==='guest'&&!s.approved.includes(who.seat))return {type:'farm-status',status:'off'} as const;
 if(who.role==='guest'&&!s.members.includes(who.seat))return {type:'farm-offer',round:s.round,attempt:s.attempt,full:s.members.length>=2} as const;
 const bed=(i:VisitFarmBedIndex):VisitFarmBed=>({stage:s.beds[i].stage,turn:s.beds[i].turn,move:who.role==='guest'?allowed(s,i,who.seat):null});
 return {type:'farm-board',round:s.round,attempt:s.attempt,people:s.members.length,beds:[bed(0),bed(1)] as const} as const;
}
