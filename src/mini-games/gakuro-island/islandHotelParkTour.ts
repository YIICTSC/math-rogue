import {canStepIslandSurface,getConditions,getIslandForState,islandFacilityDoor,type IslandPoint,type IslandState,type IslandTraversalBlock,type IslandFacilityId} from './engine';
import {PARK_FACILITY} from './islandParkData';
import {nearParkSite,parkPlan} from './islandParkActions';
import {HOTEL_WALKERS} from './islandHotelTourists';
import {movementCell} from './freeMovement';
import type {IslandVisitorVisualPose} from './islandVisitorVisual';

export type ParkTourGuest=0|1|2;
export type HotelParkLedger=Readonly<{version:1;day:number;guest:ParkTourGuest;visits:number;bonus:number;lastBonus?:0|1}>;
export const HOTEL_PARK_MEETING={x:5,z:3} as const;
const key=({x,z}:IslandPoint)=>x+','+z;
const adjacent=({x,z}:IslandPoint)=>[{x,z:z-1},{x:x-1,z},{x:x+1,z},{x,z:z+1}];
export function readHotelParkLedger(raw:unknown):HotelParkLedger|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||(Object.keys(raw).length!==5&&Object.keys(raw).length!==6))return;
 const {version,day,guest,visits,bonus,lastBonus}=raw as HotelParkLedger;
 if(version!==1||!Number.isSafeInteger(day)||day<1||day>1e7||(guest!==0&&guest!==1&&guest!==2)||
  !Number.isSafeInteger(visits)||visits<1||visits>day||!Number.isSafeInteger(bonus)||bonus<0||bonus>visits||Object.keys(raw).length!==5+Number(lastBonus!==undefined)||
  lastBonus!==undefined&&(lastBonus!==0&&lastBonus!==1||lastBonus>bonus||bonus-lastBonus>visits-1))return;
 return {version,day,guest,visits,bonus,...(lastBonus!==undefined?{lastBonus}:{})};
}
export type HotelParkEscort={
 guest:ParkTourGuest;day:number;seed:string;createdAt:number;mode:IslandState['mode'];door:IslandPoint;route:readonly IslandPoint[];
 progress:number;lead:number;last?:number;inside:boolean;blocked:boolean;
};
export type HotelParkResult='done'|'unavailable'|'incomplete'|'duplicate'|'stale'|'save-failed';

export function hotelParkBooking(s:IslandState,guest:ParkTourGuest){
 const day=getConditions(s).day,h=s.hotel;
 if(!h||h.day!==day||h.park&&h.park.day>=day||h.care?.day!==day)return;
 const care=h.care.guests.find(c=>c.guest===guest&&c.state==='completed');
 const stay=h.stays.find(b=>b.guest===guest);
 return care&&stay?{day,h,care,stay}:undefined;
}
function parkAvailable(s:IslandState){
 const v=parkPlan(s);
 return !s.bambooExpedition.active&&!s.voyages?.active&&v.open&&!v.blocked;
}
export function findHotelFacilityPath(s:IslandState,start:Readonly<IslandPoint>,facility:IslandFacilityId,blocks?:IslandTraversalBlock){
 const world=getIslandForState(s),door=islandFacilityDoor(world,facility);
 if(!door)return;
 const entry=movementCell(start),head=key(entry),tail=key(door),q=[entry];
 const previous=new Map<string,IslandPoint|null>([[head,null]]);
 for(let i=0;i<q.length&&i<world.width*world.height;i++){
  const p=q[i],id=key(p);if(id===tail)break;
  for(const n of adjacent(p)){
   const keyN=key(n);if(previous.has(keyN)||!canStepIslandSurface(s,p,n,blocks))continue;
   previous.set(keyN,p);q.push(n);
  }
 }
 if(!previous.has(tail)||head===tail)return;
 const route=[door];for(let p=previous.get(tail);p;p=previous.get(key(p)))route.unshift(p);
 if(route.length>160)return;
 return {door,route};
}
export function findHotelParkPath(s:IslandState,start:Readonly<IslandPoint>,blocks?:IslandTraversalBlock){
 return parkAvailable(s)?findHotelFacilityPath(s,start,PARK_FACILITY,blocks):undefined;
}
export function planHotelParkEscort(s:IslandState,guest:ParkTourGuest,start:Readonly<IslandPoint>,blocks?:IslandTraversalBlock):HotelParkEscort|undefined{
 const booking=hotelParkBooking(s,guest);if(!booking)return;
 const path=findHotelParkPath(s,start,blocks);if(!path)return;
 return {guest,day:booking.day,seed:s.seed,createdAt:s.createdAt,mode:s.mode,...path,progress:0,lead:0,inside:false,blocked:false};
}
function sameEscortIsland(s:IslandState,e:HotelParkEscort){
 return s.seed===e.seed&&s.createdAt===e.createdAt&&s.mode===e.mode&&getConditions(s).day===e.day;
}
export function sampleHotelParkEscort(s:IslandState,e:HotelParkEscort,player:Readonly<IslandPoint>,now:number,blocks?:IslandTraversalBlock):IslandVisitorVisualPose|undefined{
 if(!sameEscortIsland(s,e)||e.inside||!parkAvailable(s)||!Number.isFinite(now))return;
 const n=e.route.length-1,i=Math.min(n-1,Math.floor(e.progress)),a=e.route[i],b=e.route[i+1];
 if(!canStepIslandSurface(s,a,b,blocks)){e.blocked=true;return;}
 e.blocked=false;
 const cell=key(movementCell(player)),found=e.route.findIndex(p=>key(p)===cell);
 if(found>=0&&found<=e.lead+1)e.lead=Math.max(e.lead,found);
 const dt=e.last===undefined?0:Math.max(0,Math.min(.08,(now-e.last)/1000));e.last=now;
 const next=Math.min(n,Math.max(e.progress,e.lead-.72),e.progress+dt*2.25);
 const before=e.progress;e.progress=next;
 const t=Math.min(1,e.progress-i);
 return {id:HOTEL_WALKERS[e.guest],position:{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},heading:Math.atan2(b.x-a.x,b.z-a.z),moving:e.progress>before};
}
export function enterHotelParkEscort(s:IslandState,e:HotelParkEscort){
 if(e.inside||e.blocked||!sameEscortIsland(s,e)||!parkAvailable(s)||key(s.position)!==key(e.door))return false;
 const live=islandFacilityDoor(getIslandForState(s),PARK_FACILITY),n=e.route.length-1;
 return !!live&&key(live)===key(e.door)&&e.lead===n&&e.progress>=n-1.06;
}
export function finishHotelParkEscort(s:IslandState,e:HotelParkEscort,p:IslandPoint):{code:HotelParkResult;next?:IslandState}{
 if(!sameEscortIsland(s,e))return {code:'stale'};
 if(s.hotel?.park?.day===e.day)return {code:'duplicate'};
 const booking=hotelParkBooking(s,e.guest);
 if(!booking||!e.inside||!parkAvailable(s)||key(s.position)!==key(e.door))return {code:'unavailable'};
 if(!nearParkSite(p,HOTEL_PARK_MEETING))return {code:'incomplete'};
 const prior=booking.h.park,tasting=booking.h.tasting;
 const tastedBonus=tasting?.day===e.day&&tasting.guest===e.guest?tasting.lastBonus:0;
 const bonus=booking.stay.stars+booking.care.bonus+tastedBonus<5?1:0;
 return {code:'done',next:{...s,hotel:{...booking.h,park:{version:1,day:e.day,guest:e.guest,visits:(prior?.visits??0)+1,bonus:(prior?.bonus??0)+bonus,lastBonus:bonus}}}};
}
