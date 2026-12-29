// An overnight traveler uses a real, reachable furnished guest room. This is
// distinct from the one-time home attraction stamp and civic group tours.
import {marketGuest,marketGuestAt} from './marketGuests';
import {householdSpots,type HouseholdSpot} from './household';
import {roomComfort} from './roomComfort';
import {advance,note,spendGoods,type Action,type Adventure,type Garden} from './state';
import {addressKey,dayAt,hourAt,hash,residentsAt,residentRoutine,townAt,type Address} from './world';
import {changeStanding} from './factions';

export const LODGING_FEE=12, LODGING_LIT_FEE=14, LODGING_CHECKOUT=8;
export type LodgingStay={arrival:number;guest:string;room:string;roomName:string;spot:number;bed:number;lit:boolean;close?:{at:number;kind:'paid'|'cancel'}};
export type LodgingHistory=LodgingStay[];
export type LodgingAction={type:'home-lodging';operation:'reserve'|'collect'|'cancel';town:string;guest:string;arrival:number;room:string;bed:number;revision:number};
export const lodgingDue=(arrival:number)=>(dayAt(arrival))*24+LODGING_CHECKOUT;
export const lodgingFee=(r:LodgingStay)=>r.lit?LODGING_LIT_FEE:LODGING_FEE;
export const pendingLodging=(home:Garden)=>{const r=home.lodging?.at(-1);return r&&!r.close?r:undefined;};
export function lodgingSpot(home:Garden,time:number,record?:LodgingStay,requireQuiet=true):HouseholdSpot|undefined{
 return householdSpots(home).find(p=>p.service==='sleep'&&home.roomSettings?.[p.room]?.purpose==='guest'&&(!record||(p.room===record.room&&p.cell===record.spot&&p.furniture===record.bed))&&
  (()=>{const c=roomComfort(home,p,time);return (!requireQuiet||c.quiet)&&c.finished&&(!record?.lit||c.lamplight);})());
}
export function lodgingOccupied(home:Garden,time:number,bed:number){const r=pendingLodging(home);return !!r&&time<lodgingDue(r.arrival)&&r.bed===bed;}
export function lodgingVisitor(home:Garden,address:Address,time:number){const r=pendingLodging(home);if(!r||time>=lodgingDue(r.arrival))return undefined;const p=lodgingSpot(home,time,r,false);if(!p)return undefined;
 const slot=Number(r.guest.split('/').at(-1));return {spot:p,guest:marketGuestAt(address,slot)};}
export function lodgingAllowsEdit(before:Adventure,next:Adventure,a:Action){
 if(!(a.type.startsWith('yard-')||['plot','edge-wall','terrain','water'].includes(a.type)))return true;
 const key=addressKey(before.location),home=before.workshop[key],stay=home&&pendingLodging(home);
 return !stay||!!next.workshop[key]&&!!lodgingSpot(next.workshop[key],next.time,stay,false);
}
const inTown=(s:Adventure)=>s.hp>0&&s.fallenAt===null&&!s.delve&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&!s.riverTrail&&!s.regionExpedition&&!s.journey.expedition;
export function lodgingView(s:Adventure,home:Garden){
 const record=pendingLodging(home),guest=record?marketGuestAt(s.location,Number(record.guest.split('/').at(-1))):marketGuest(s);
 const spot=lodgingSpot(home,s.time,record),contact=guest&&s.guestContacts?.[guest.id],day=dayAt(s.time),last=home.lodging?.at(-1);
 const met=!!contact&&[contact.lastTalk,contact.lastTrade].some(at=>at!==undefined&&dayAt(at)===day);
 const lit=spot?roomComfort(home,spot,s.time).lamplight:false,due=record?lodgingDue(record.arrival):lodgingDue(s.time);
 const ready=!!record&&s.time>=due,canReserve=inTown(s)&&!record&&!!home.visits?.guest&&!!guest&&met&&!!spot&&s.goods.ration>=1&&(!last||dayAt(last.arrival)<day);
 const canCollect=inTown(s)&&ready&&!!spot,canCancel=inTown(s)&&!!record;
 return {record,guest,spot,met,lit,due,ready,canReserve,canCollect,canCancel,price:record?lodgingFee(record):lit?LODGING_LIT_FEE:LODGING_FEE,
  served:home.lodging?.filter(r=>r.close?.kind==='paid').length??0,revenue:home.lodging?.reduce((sum,r)=>sum+(r.close?.kind==='paid'?lodgingFee(r):0),0)??0};
}
export function lodgingAction(s:Adventure,home:Garden,operation:LodgingAction['operation']):LodgingAction|undefined{
 const v=lodgingView(s,home);if(operation==='reserve'){if(!v.canReserve||!v.guest||!v.spot)return undefined;return {type:'home-lodging',operation,town:addressKey(s.location),guest:v.guest.id,arrival:s.time,room:v.spot.room,bed:v.spot.furniture,revision:s.revision};}
 if(!v.record)return undefined;const r=v.record;return {type:'home-lodging',operation,town:addressKey(s.location),guest:r.guest,arrival:r.arrival,room:r.room,bed:r.bed,revision:s.revision};
}
export function applyHomeLodging(s:Adventure,a:LodgingAction){
 const home=s.workshop[addressKey(s.location)];if(!home||a.revision!==s.revision||!['reserve','collect','cancel'].includes(a.operation))return false;
 const v=lodgingView(s,home),expected=lodgingAction(s,home,a.operation);
 if(!expected||a.arrival!==expected.arrival||a.guest!==expected.guest||a.room!==expected.room||a.bed!==expected.bed||a.town!==expected.town)return false;
 if(a.operation==='reserve'){
  if(!v.canReserve||!v.spot||!v.guest||!spendGoods(s,{ration:1}))return false;
  (home.lodging??=[]).push({arrival:s.time,guest:v.guest.id,room:v.spot.room,roomName:v.spot.name,spot:v.spot.cell,bed:v.spot.furniture,lit:v.lit});
  advance(s,1);note(s,[v.guest.resident.name[0]+'を客室に迎えた。翌朝8時に会計できる。','Welcomed '+v.guest.resident.name[1]+' to the guest room. Checkout is tomorrow at 8.','たびびとを きゃくしつに むかえた。あしたの あさ8じに かいけい。'],'good');return true;
 }
 if(!v.record||!v.guest)return false;
 if(a.operation==='collect'){
  if(!v.canCollect)return false;v.record.close={at:s.time,kind:'paid'};s.gold+=lodgingFee(v.record);changeStanding(s,townAt(s.location).biome,1);
  note(s,['旅人が出発した。宿泊料 '+lodgingFee(v.record)+' G・地域の評判+1。','The traveler departed. Lodging '+lodgingFee(v.record)+' G; regional standing +1.','たびびとが しゅっぱつ。しゅくはくりょう '+lodgingFee(v.record)+' G・ひょうばん+1。'],'good');return true;
 }
 if(!v.canCancel)return false;v.record.close={at:s.time,kind:'cancel'};note(s,['宿泊を取り消した。用意した弁当は戻らない。','Cancelled the stay. The prepared meal is not returned.','しゅくはくを とりけした。べんとうは もどらない。'],'risk');return true;
}
export function validLodging(value:unknown,address:Address,time:number,home:Garden,contacts:Adventure['guestContacts']){
 if(value===undefined)return true;if(!Array.isArray(value)||!value.length||!home.visits?.guest)return false;
 const int=(n:unknown,lo:number,hi:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=lo&&n<=hi;
 let prior:LodgingStay|undefined;const key=addressKey(address),broker=residentsAt(address).find(r=>r.role==='broker')!;
 for(const x of value){
  const r=x as LodgingStay;if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!['arrival','guest','room','roomName','spot','bed','lit','close'].includes(k)))return false;
  if(!int(r.arrival,24,time-1)||r.arrival<=home.visits.guest.time||hourAt(r.arrival)<8||hourAt(r.arrival)>=16||!residentRoutine(broker,r.arrival).working||prior&&(!prior.close||dayAt(prior.arrival)>=dayAt(r.arrival)||prior.close.at>r.arrival))return false;
  const slot=(dayAt(r.arrival)-1+hash(key+'/visitor-cycle'))%3,guest=marketGuestAt(address,slot),contact=contacts?.[guest.id];
  if(r.guest!==guest.id||!contact||contact.first>r.arrival||![contact.lastTalk,contact.lastTrade].some(at=>at!==undefined&&at>=Math.max(contact.first,(dayAt(r.arrival)-1)*24)&&(at<=r.arrival||dayAt(at)>dayAt(r.arrival)))||typeof r.lit!=='boolean')return false;
  if(typeof r.room!=='string'||r.room.length>240||!/^\d+(?:-\d+)*$/.test(r.room)||typeof r.roomName!=='string'||r.roomName.length>24||r.roomName!==r.roomName.trim()||/[\u0000-\u001f\u007f]/.test(r.roomName))return false;
  const cells=r.room.split('-').map(Number);if(cells.some((n,i)=>!int(n,0,80)||(i>0&&n<=cells[i-1]))||!int(r.bed,0,80)||!int(r.spot,0,80)||r.bed===r.spot||!cells.includes(r.bed)||!cells.includes(r.spot))return false;
  if(r.close!==undefined&&(!r.close||Array.isArray(r.close)||typeof r.close!=='object'||Object.keys(r.close).some(k=>k!=='at'&&k!=='kind')||!['paid','cancel'].includes(r.close.kind)||!int(r.close.at,r.close.kind==='paid'?lodgingDue(r.arrival):r.arrival+1,time)))return false;
  prior=r;
 }
 return !prior||!!prior.close||!!lodgingSpot(home,time,prior,false);
}
