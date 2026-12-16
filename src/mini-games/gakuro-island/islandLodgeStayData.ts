import {LODGE_ROOM_THEMES,type LodgeRoomTheme} from './islandLodgeThemes';
import {DEFAULT_LODGE_GUEST,isLodgeGuestId,type LodgeGuestId} from './islandLodgeGuests';
export type IslandLodgeStay=Readonly<{day:number;theme:LodgeRoomTheme;guestId?:LodgeGuestId}>;
export const lodgeStayGuest=(record:IslandLodgeStay):LodgeGuestId=>
 isLodgeGuestId(record.guestId)?record.guestId:DEFAULT_LODGE_GUEST;
export function parseIslandLodgeStay(value:unknown):IslandLodgeStay|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value))return;
 const {day,theme,guestId}=value as Partial<IslandLodgeStay>;
 if(typeof day!=='number'||!Number.isSafeInteger(day)||day<1||day>70_000||
    !LODGE_ROOM_THEMES.some(candidate=>theme===candidate))return;
 // Missing/unknown IDs must not erase a valid historical stay or permit
 // a duplicate on that day. Absence is the canonical encoding of Haru.
 return {day,theme:theme!,...(isLodgeGuestId(guestId)&&guestId!==DEFAULT_LODGE_GUEST?{guestId}:{})};
}
export function sameIslandLodgeStay(a:IslandLodgeStay|undefined,b:IslandLodgeStay|undefined):boolean{
 return a===b||Boolean(a&&b&&a.day===b.day&&a.theme===b.theme&&lodgeStayGuest(a)===lodgeStayGuest(b));
}

/** A small visit ledger, bounded to seven island days at the latest real stay.
 * Latest is authoritative; equal-day or future supplemental rows cannot replace it. */
export const LODGE_STAY_HISTORY_DAYS=7;
export function islandLodgeStayHistory(latest:unknown,raw:unknown):IslandLodgeStay[]{
 const head=parseIslandLodgeStay(latest);
 if(!head)return [];
 const rows=new Map<number,IslandLodgeStay>([[head.day,head]]);
 if(Array.isArray(raw)&&raw.length<=28)for(const item of raw){
  const row=parseIslandLodgeStay(item);
  if(row&&row.day>=head.day-LODGE_STAY_HISTORY_DAYS+1&&row.day<head.day&&!rows.has(row.day)){
   rows.set(row.day,row);
  }
 }
 return [...rows.values()].sort((a,b)=>b.day-a.day);
}
export function sameIslandLodgeStayHistory(latest:IslandLodgeStay|undefined,a:unknown,b:unknown):boolean{
 const left=islandLodgeStayHistory(latest,a),right=islandLodgeStayHistory(latest,b);
 return left.length===right.length&&left.every((value,i)=>sameIslandLodgeStay(value,right[i]));
}
