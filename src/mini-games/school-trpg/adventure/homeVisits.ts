// A visit is a one-time neighborhood milestone, not a repeatable stall sale.
// Attractions are derived from the confirmed furnishings and actual activity.
import {WORKSTATIONS,artisanRoom} from './artisanOrders';
import type {Good,Recipe,ResidentRole,Text} from './content';
import {householdSpots} from './household';
import {roomKey} from './plot';
import {roomComfort} from './roomComfort';
import type {Adventure,Garden} from './state';
import {addressKey,residentRoutine,residentsAt,type Address,type Resident} from './world';

export const VISIT_KINDS=['guest','living','workshop'] as const;
export type VisitKind=typeof VISIT_KINDS[number];
export type VisitReceipt={time:number;resident:string;room:string;roomName:string;good:Good};
export type VisitHistory=Partial<Record<VisitKind,VisitReceipt>>;
type Attraction={room:string;name:string;good:Good};
export type HomeVisit={kind:VisitKind;attraction?:Attraction;visitor:Resident;trust:number;free:boolean;receipt?:VisitReceipt;ready:boolean};
const RESIDENT:Record<VisitKind,ResidentRole>={guest:'host',living:'grower',workshop:'smith'};
export const VISIT_NAMES:Record<VisitKind,Text>={
 guest:['旅人の客室','Traveler’s guest room','たびびとの きゃくしつ'],
 living:['団らんの食卓','A welcoming table','だんらんの しょくたく'],
 workshop:['町の工房見学','Town workshop tour','まちの こうぼう けんがく'],
};
export const VISIT_REQS:Record<VisitKind,Text>={
 guest:['客室に使える寝台と快適さ2以上。','A usable bed in a guest room with comfort 2+.','きゃくしつに つかえる ベッドと かいてきさ2いじょう。'],
 living:['居間に使える食卓・椅子と快適さ2以上。','A usable table and seat in a living room with comfort 2+.','いまに つかえる しょくたく・いすと かいてきさ2いじょう。'],
 workshop:['作業台が使える工房と、この町の実際の工房加工記録。','An accessible workshop station and a real local workshop production record.','さぎょうだいが つかえる こうぼうと、この まちの こうぼう かこう きろく。'],
};
function attraction(s:Adventure,home:Garden,kind:VisitKind):Attraction|undefined{
 if(kind==='workshop'){
  if(!(s.facilityLedger?.[addressKey(s.location)]?.workshop?.units??0))return undefined;
  for(const recipe of Object.keys(WORKSTATIONS) as Recipe[]){
   const room=artisanRoom(home,recipe);
   if(room){const key=roomKey(room);return {room:key,name:home.roomSettings?.[key]?.name??'',good:recipe};}
  }
  return undefined;
 }
 const wanted=kind==='guest'?'sleep':'meal';
 const spot=householdSpots(home).find(p=>p.service===wanted&&home.roomSettings?.[p.room]?.purpose===kind&&roomComfort(home,p,s.time).score>=2);
 return spot?{room:spot.room,name:spot.name,good:kind==='guest'?'ration':'honey'}:undefined;
}
export function homeVisit(s:Adventure,home:Garden,kind:VisitKind):HomeVisit{
 const visitor=residentsAt(s.location).find(r=>r.role===RESIDENT[kind])!;
 const trust=s.friends[visitor.id]?.trust??0;
 const routine=residentRoutine(visitor,s.time),free=routine.present&&!routine.working;
 const receipt=home.visits?.[kind],place=attraction(s,home,kind);
 return {kind,attraction:place,visitor,trust,free,receipt,ready:!receipt&&!!place&&trust>=2&&free&&s.goods[place.good]>0};
}
export function validHomeVisits(value:unknown,address:Address,time:number,context:Pick<Adventure,'friends'|'facilityLedger'>):boolean{
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const entries=Object.entries(value),times=new Set<number>();
 return entries.length>0&&entries.every(([key,entry])=>{
  if(!VISIT_KINDS.includes(key as VisitKind)||!entry||typeof entry!=='object'||Array.isArray(entry))return false;
  const kind=key as VisitKind,r=entry as VisitReceipt;
  const visitor=residentsAt(address).find(r=>r.role===RESIDENT[kind])!;
  const friend=context.friends?.[visitor.id];
  if(!friend||friend.trust<3||!Number.isInteger(friend.trust)||friend.trust>8||friend.resident?.id!==visitor.id||friend.resident.role!==visitor.role||
     (kind==='workshop'&&!(context.facilityLedger?.[addressKey(address)]?.workshop?.units??0)))return false;
  if(!Number.isSafeInteger(r.time)||times.has(r.time)||r.time<0||r.time>time||
     !residentRoutine(visitor,r.time).present||residentRoutine(visitor,r.time).working||r.resident!==visitor.id||
     typeof r.room!=='string'||!r.room.length||r.room.length>240||
     !/^\d+(?:-\d+)*$/.test(r.room)||typeof r.roomName!=='string'||r.roomName.length>24||
     r.roomName!==r.roomName.trim()||/[\u0000-\u001f\u007f]/.test(r.roomName))return false;
  times.add(r.time);
  const cells=r.room.split('-').map(Number);
  if(cells.some((n,i)=>!Number.isSafeInteger(n)||n<0||n>=49||(i>0&&n<=cells[i-1])))return false;
  return kind==='guest'?r.good==='ration':kind==='living'?r.good==='honey':Object.hasOwn(WORKSTATIONS,r.good);
 });
}
