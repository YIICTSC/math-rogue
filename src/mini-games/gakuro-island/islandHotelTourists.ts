import {canStepIslandSurface,getConditions,getIslandForState,getResidents,getTile,islandFacilityDoor,type IslandPoint,type IslandState} from './engine';
import {islandTerrainReservations} from './islandPondTopology';
import {getIslandSeasonalPickups} from './islandSeasonalPickups';
import {fossilSites} from './fossils';
import type {IslandVisitorId,IslandVisitorVisualPose} from './islandVisitorVisual';

export const HOTEL_WALKERS=['hotel-sora','hotel-kaede','hotel-hikaru'] as const;
export type HotelTouristId=(typeof HOTEL_WALKERS)[number];
export const hotelWalkerGuest=(id:IslandVisitorId)=>{const i=HOTEL_WALKERS.findIndex(v=>v===id);return i===0||i===1||i===2?i:undefined;};
export type HotelTouristRoute={id:HotelTouristId;points:readonly IslandPoint[]};
const key=({x,z}:IslandPoint)=>x+','+z;
const neighbors=({x,z}:IslandPoint)=>[{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}];
const safeFloor=new Set(['grass','sand','plaza','path']);

/** Use real terrain, access and occupancy rules. Tourists are scenery, not a blocking entity. */
export function planHotelTourists(s:IslandState):HotelTouristRoute[]{
 const h=s.hotel;if(!h?.stays.length||s.bambooExpedition.active)return [];
 const {day,hour}=getConditions(s);
 if(h.day!==day||hour<7||hour>=22)return [];
 const world=getIslandForState(s),door=islandFacilityDoor(world,'facility-resort'),rules=islandTerrainReservations(s);
 if(!door||!rules)return [];
 const blocked=new Set([key(door),...getResidents(s).map(key),...fossilSites(s).map(key),...getIslandSeasonalPickups(s).map(key)]);
 const walking=new Set<string>(),routes:HotelTouristRoute[]=[];
 const allowed=(p:IslandPoint)=>{
  const id=key(p),t=getTile(rules.walk,p.x,p.z);
  return t&&safeFloor.has(t.terrain)&&rules.reachable.has(id)&&!blocked.has(id);
 };
 const starts:IslandPoint[]=[],visited=new Set([key(door)]),queue=[{p:door,steps:0}];
 for(let i=0;i<queue.length;i++){
  const a=queue[i];if(a.steps>=4)continue;
  for(const p of neighbors(a.p)){
   if(visited.has(key(p))||!allowed(p)||!canStepIslandSurface(s,a.p,p))continue;
   visited.add(key(p));starts.push(p);queue.push({p,steps:a.steps+1});
  }
 }
 for(const stay of h.stays){
  const id=HOTEL_WALKERS[stay.guest];if(!id)continue;
  const search=(path:IslandPoint[]):IslandPoint[]=>{
   if(path.length===5)return path;
   let best=path;
   for(const p of neighbors(path[path.length-1])){
    if(!allowed(p)||walking.has(key(p))||path.some(q=>key(p)===key(q))||!canStepIslandSurface(s,path[path.length-1],p))continue;
    const attempt=search([...path,p]);if(attempt.length>best.length)best=attempt;if(best.length===5)break;
   }
   return best;
  };
  let best:IslandPoint[]=[];
  for(const p of starts){
   if(walking.has(key(p)))continue;
   const path=search([p]);if(path.length>best.length)best=path;
   if(best.length===5)break;
  }
  if(best.length>=2){routes.push({id,points:best});best.forEach(p=>walking.add(key(p)));}
 }
 return routes;
}
export function sampleHotelTourist(route:HotelTouristRoute,seconds:number,player:Readonly<IslandPoint>|undefined):IslandVisitorVisualPose|undefined{
 const n=route.points.length-1;if(n<1||!Number.isFinite(seconds)||seconds<0)return;
 const speed=.82,travel=n/speed,half=travel+.8;
 const phase=seconds%(2*half),back=phase>=half,pass=back?phase-half:phase;
 const progress=back?n-Math.min(n,pass*speed):Math.min(n,pass*speed);
 const i=Math.min(n-1,Math.floor(progress)),t=progress-i,a=route.points[i],b=route.points[i+1],dx=b.x-a.x,dz=b.z-a.z;
 const position={x:a.x+dx*t,z:a.z+dz*t};
 if(player&&Math.hypot(player.x-position.x,player.z-position.z)<.88)return;
 return {id:route.id,position,heading:Math.atan2(dx*(back?-1:1),dz*(back?-1:1)),moving:pass<travel};
}
