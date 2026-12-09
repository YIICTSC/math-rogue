import {getConditions,getIslandForState,islandFacilityDoor,canStepIslandSurface,type IslandPoint,type IslandState,type IslandTraversalBlock} from './engine';
import {HOTEL_PARK_MEETING,findHotelFacilityPath,findHotelParkPath,type ParkTourGuest} from './islandHotelParkTour';
import {PARK_ENTRY,parkWalkable} from './islandParkActions';
import {CAFE_DOOR,cafeMenu,cafeWalkable} from './islandCafeActions';
import {HOTEL_WALKERS} from './islandHotelTourists';
import type {IslandVisitorVisualPose} from './islandVisitorVisual';

const PARK_DEPARTURE=11*60+30;
const CAFE_DEPARTURE=14*60+25;
export const HOTEL_CAFE_SEAT={x:4,z:3} as const;
const READY=5;
const STAY=28;
const OUT_STEP=.85;
const IN_STEP=1.7;
const PARK_PATH:readonly IslandPoint[]=[PARK_ENTRY,{x:4,z:4},{x:4,z:3},HOTEL_PARK_MEETING];
const CAFE_PATH:readonly IslandPoint[]=[CAFE_DOOR,{x:3,z:4},{x:4,z:4},HOTEL_CAFE_SEAT];
export type HotelSightseeingVenue='park'|'cafe';
export type HotelSightseeingPlan=Readonly<{guest:ParkTourGuest;day:number;outside:readonly IslandPoint[];duration:number;venue:HotelSightseeingVenue}>;
export type HotelSightseeingMoment=Readonly<{
 phase:'ready'|'outbound'|'arriving'|'visiting'|'leaving'|'returning';
 zone:'outside'|HotelSightseeingVenue; pose:IslandVisitorVisualPose; guest:ParkTourGuest;
}>;

// One deterministic guest from today's actual bookings. A physically missing
// or disconnected park is never visited, even when the date/clock says it should be.
export function planHotelSightseeing(s:IslandState,blocks?:IslandTraversalBlock,venue:HotelSightseeingVenue='park'):HotelSightseeingPlan|undefined{
 const {day}=getConditions(s),h=s.hotel;
 if(!h||h.day!==day||!h.stays.length||s.bambooExpedition.active||s.voyages?.active)return;
 const guests=h.stays.map(stay=>stay.guest).filter((g):g is ParkTourGuest=>g===0||g===1||g===2).sort((a,b)=>a-b);
 if(!guests.length||(venue==='park'?!PARK_PATH.every(parkWalkable):!cafeMenu(s).open||!CAFE_PATH.every(cafeWalkable)))return;
 const guest=guests[(day-1+(venue==='cafe'?1:0))%guests.length],world=getIslandForState(s),hotel=islandFacilityDoor(world,'facility-resort');
 if(!hotel)return;
 const path=venue==='park'?findHotelParkPath(s,hotel,blocks):findHotelFacilityPath(s,hotel,'facility-cafe',blocks);
 // Keep the whole round trip comfortably inside park hours. Faraway or
 // impassable venues fall back to the existing short walks at the hotel.
 if(!path||path.route.length>55)return;
 return {guest,day,outside:path.route,duration:(path.route.length-1)*OUT_STEP,venue};
}

export function hotelSightseeingMinute(s:IslandState,now=Date.now()){
 const {hour,minute}=getConditions(s),base=hour*60+minute;
 // State owns the displayed time: the browser supplies only the fraction of
 // its current minute to turn the deterministic path into smooth movement.
 const fraction=s.mode==='play'?s.clockMinutes-Math.floor(s.clockMinutes):
  Number.isFinite(now)&&Math.floor(now/60000)===Math.floor(s.clockMinutes)?now/60000-Math.floor(now/60000):0;
 return base+Math.min(.99999,Math.max(0,fraction));
}
function pose(path:readonly IslandPoint[],guest:ParkTourGuest,units:number,back=false,moving=true):IslandVisitorVisualPose{
 const n=path.length-1,d=Math.min(n,Math.max(0,back?n-units:units));
 const i=Math.min(n-1,Math.floor(d)),f=d-i,a=path[i],b=path[i+1],dx=b.x-a.x,dz=b.z-a.z;
 return {id:HOTEL_WALKERS[guest],position:{x:a.x+dx*f,z:a.z+dz*f},heading:Math.atan2((back?-1:1)*dx,(back?-1:1)*dz),moving};
}
export function sampleHotelSightseeing(plan:HotelSightseeingPlan|undefined,minute:number):HotelSightseeingMoment|undefined{
 if(!plan||!Number.isFinite(minute)||plan.outside.length<2)return;
 const {guest,duration,outside,venue}=plan;
 const path=venue==='park'?PARK_PATH:CAFE_PATH;
 const t=minute-(venue==='park'?PARK_DEPARTURE:CAFE_DEPARTURE),inside=(path.length-1)*IN_STEP;
 if(t<-READY||t>=2*duration+2*inside+STAY)return;
 if(t<0)return {phase:'ready',zone:'outside',guest,pose:pose(outside,guest,0,false,false)};
 if(t<duration)return {phase:'outbound',zone:'outside',guest,pose:pose(outside,guest,t/OUT_STEP)};
 const visit=t-duration;
 if(visit<inside)return {phase:'arriving',zone:venue,guest,pose:pose(path,guest,visit/IN_STEP)};
 if(visit<inside+STAY)return {phase:'visiting',zone:venue,guest,pose:pose(path,guest,path.length-1,false,false)};
 if(visit<2*inside+STAY)return {phase:'leaving',zone:venue,guest,pose:pose(path,guest,(visit-inside-STAY)/IN_STEP,true)};
 return {phase:'returning',zone:'outside',guest,pose:pose(outside,guest,(visit-2*inside-STAY)/OUT_STEP,true)};
}

export function canPresentHotelSightseer(s:IslandState,plan:HotelSightseeingPlan,moment:HotelSightseeingMoment,blocks?:IslandTraversalBlock){
 if(moment.zone!=='outside')return true;
 const p=moment.pose.position,a={x:Math.floor(p.x),z:Math.floor(p.z)},b={x:Math.ceil(p.x),z:Math.ceil(p.z)};
 // Recheck the edge against currently authored terrain in case an edit landed
 // between memoized route planning and this render. Integer tile poses are
 // already guarded by the existing visitor draw surface.
 if(plan.day!==getConditions(s).day)return false;
 if(a.x!==b.x||a.z!==b.z)return canStepIslandSurface(s,a,b,blocks)||canStepIslandSurface(s,b,a,blocks);
 const index=plan.outside.findIndex(q=>q.x===a.x&&q.z===a.z);
 if(index<0)return false;
 // Even an exact waypoint may have become occupied since planning.
 return [plan.outside[index-1],plan.outside[index+1]].some(neighbor=>neighbor&&canStepIslandSurface(s,neighbor,a,blocks));
}
