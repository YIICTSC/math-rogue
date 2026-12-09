/** Optional hospitality history, separate from the original paid check-in receipts.
 * Visiting an actual terrace station never edits inventory or creates a second payment. */
export const HOTEL_CARE_STATIONS=['bay','lantern','reef'] as const;
export type HotelCareStation=(typeof HOTEL_CARE_STATIONS)[number];
export type HotelCareGuest=0|1|2;
export type HotelCareService='guide'|'porter';
type HotelCareVisit={guest:HotelCareGuest;station:HotelCareStation;staff:HotelCareService;state:'welcomed'|'prepared'|'completed';bonus:0|1};
export type HotelCare=Readonly<{version:1;day:number;guests:readonly Readonly<HotelCareVisit>[];visits:number;bonus:number}>;
export type HotelCareCommand=
 | {kind:'welcome';guest:HotelCareGuest;staff:HotelCareService}
 | {kind:'prepare';guest:HotelCareGuest;staff:HotelCareService}
 | {kind:'complete';guest:HotelCareGuest;station:HotelCareStation};
export type HotelCareResult='done'|'stale'|'unavailable'|'duplicate'|'not-ready'|'wrong-station';
type Booking={guest:number;stars:number};
type HotelCareAccess={
 day:number;open:boolean;bookings:readonly Booking[];
 /** Set only by the real renderer-validated conversation, never by the panel. */
 spokenWith?:HotelCareGuest;
 /** Set only in the hotel lobby with all usual interaction gates. */
 staffDesk?:boolean;
 /** Set only inside the real terrace and close enough to its proven existing stand. */
 nearStation?:HotelCareStation;
};
const isNumber=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
const isGuest=(g:unknown):g is HotelCareGuest=>g===0||g===1||g===2;
const isStaff=(s:unknown):s is HotelCareService=>s==='guide'||s==='porter';
const isStation=(s:unknown):s is HotelCareStation=>HOTEL_CARE_STATIONS.some(v=>v===s);
export function readHotelCare(raw:unknown):HotelCare|undefined {
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==5)return;
 const d=raw as HotelCare;
 if(d.version!==1||!isNumber(d.day,1,1e7)||!isNumber(d.visits,0,d.day*2)||
    !isNumber(d.bonus,0,d.visits)||!Array.isArray(d.guests)||d.guests.length>2)return;
 const seen=new Set<number>();let completed=0,todayBonus=0;
 for(const v of d.guests){
  if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==5||!isGuest(v.guest)||
     v.station!==HOTEL_CARE_STATIONS[v.guest]||!isStaff(v.staff)||seen.has(v.guest)||
     !['welcomed','prepared','completed'].includes(v.state)||!isNumber(v.bonus,0,1)||v.state!=='completed'&&v.bonus!==0)return;
  if(v.state==='completed'){completed++;todayBonus+=v.bonus;}
  seen.add(v.guest);
 }
 if(completed>d.visits||todayBonus>d.bonus||d.bonus-todayBonus>d.visits-completed)return;
 return {version:1,day:d.day,guests:d.guests.map(({guest,station,staff,state,bonus})=>({guest,station,staff,state,bonus})),visits:d.visits,bonus:d.bonus};
}
export function hotelCareRound(raw:HotelCare|undefined,day:number){
 const ledger=raw?.day===day?raw:{version:1 as const,day,guests:[],visits:raw?.visits??0,bonus:raw?.bonus??0};
 return {ledger,key:JSON.stringify([day,raw]),rollback:!!raw&&raw.day>day};
}
export function applyHotelCare(raw:HotelCare|undefined,key:string,command:HotelCareCommand,access:HotelCareAccess):{code:HotelCareResult;next?:HotelCare}{
 const round=hotelCareRound(raw,access.day);
 if(round.rollback||round.key!==key)return {code:'stale'};
 const {ledger}=round,booking=access.bookings.find(b=>b.guest===command.guest);
 if(!access.open||!booking||!isGuest(command.guest))return {code:'unavailable'};
 const existing=ledger.guests.find(v=>v.guest===command.guest);
 const commit=(next:HotelCareVisit,bonus:0|1=0)=>({code:'done' as const,next:{
  ...ledger,guests:[...ledger.guests.filter(v=>v.guest!==next.guest),next],
  visits:ledger.visits+Number(next.state==='completed'),bonus:ledger.bonus+bonus,
 }});
 if(command.kind==='welcome'){
  if(access.spokenWith!==command.guest||!isStaff(command.staff))return {code:'unavailable'};
  if(existing)return {code:'duplicate'};
  if(ledger.guests.length===2)return {code:'unavailable'};
  return commit({guest:command.guest,station:HOTEL_CARE_STATIONS[command.guest],staff:command.staff,state:'welcomed',bonus:0});
 }
 if(command.kind==='prepare'){
  if(!access.staffDesk||!isStaff(command.staff))return {code:'unavailable'};
  if(!existing)return {code:'not-ready'};
  if(existing.state!=='welcomed')return {code:'duplicate'};
  return commit({...existing,staff:command.staff,state:'prepared'});
 }
 if(!existing)return {code:'not-ready'};
 if(existing.state==='completed')return {code:'duplicate'};
 if(existing.state!=='prepared')return {code:'not-ready'};
 if(!access.nearStation)return {code:'unavailable'};
 if(access.nearStation!==existing.station||command.station!==existing.station)return {code:'wrong-station'};
 const bonus=booking.stars<5?1:0;
 return commit({...existing,state:'completed',bonus},bonus);
}
export const hotelCareRating=(earnedStars:number,guests:number,care?:HotelCare)=>
 guests>0?Math.min(5,(earnedStars+(care?.bonus??0))/guests):0;
