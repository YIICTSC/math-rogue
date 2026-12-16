import {isIslandChannelTile} from './islandChannel';
import {canStepIslandSurface,canWalk,getConditions,getIslandForState,getResidents,getTile,type IslandPoint,type IslandState} from './engine';
import {fossilSites} from './fossils';
import {isIslandHighlandRampAccess,rampLandings} from './islandHighlandRamp';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {sameIslandLodgeBookmark} from './islandLodgeBookmarkData';
import {lodgeConstructionZone,type LodgeConstructionPreview} from './islandLodgeConstruction';
import {dailyLodgeGuest,type LodgeGuestId} from './islandLodgeGuests';
import {isIslandOutdoorOccupied} from './islandOutdoorTopology';
import {islandTerrainReservations,isIslandPondTile} from './islandPondTopology';
import {getIslandSeasonalPickups} from './islandSeasonalPickups';

export type IslandLodgeVisitorRoute=Readonly<{guestId:LodgeGuestId;day:number;points:readonly Readonly<IslandPoint>[]}>;
export type IslandLodgeVisitorPose=Readonly<{id:LodgeGuestId;position:IslandPoint;heading:number;moving:boolean}>;

const key=(p:Readonly<IslandPoint>)=>p.x+','+p.z;
const distance=(a:Readonly<IslandPoint>,b:Readonly<IslandPoint>)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const neighbors=(p:Readonly<IslandPoint>):IslandPoint[]=>[{x:p.x,z:p.z-1},{x:p.x+1,z:p.z},{x:p.x,z:p.z+1},{x:p.x-1,z:p.z}];
const SIDE_PATH_MIN=2;
const SIDE_PATH_MAX=5;
const allowedFloor=new Set(['grass','sand','plaza','path']);

/** Supply the validated construction view from the same committed island snapshot.
 * A visitor is scenery only. Choose one short, fixed route and hide it rather
 * than rerouting around time-sensitive pickups or a resident. Never change the
 * graph, position, any resource allocation, or the entrance tile. */
export function planIslandLodgeVisitorRoute(state:IslandState,view:LodgeConstructionPreview|undefined):IslandLodgeVisitorRoute|null{
 if(!view||view.code!=='active'||state.bambooExpedition.active||!state.lodgeConstruction||
    !sameIslandLodgeBookmark(state.lodgeConstruction.origin,view.record.origin))return null;
 const {day}=getConditions(state);
 if(!Number.isSafeInteger(day)||day<1||(state.mode==='real'&&state.clockMinutes<state.createdAt))return null;
 const terrain=islandTerrainReservations(state);
 const hall=getIslandForState(state).entities.find(entity=>entity.id==='hall');
 if(!terrain||!hall)return null;
 const {front,hallRoute}=view.plan;
 const alongHall=new Set(hallRoute.map(key));
 const ramp=state.highlandRamp;
 const rampKeys=new Set(ramp?Object.values(rampLandings(ramp)).map(key):[]);
 const allowed=(p:Readonly<IslandPoint>)=>{
  const tile=getTile(terrain.walk,p.x,p.z),id=key(p);
  return tile&&allowedFloor.has(tile.terrain)&&terrain.reachable.has(id)&&!terrain.occupied.has(id)&&
   canWalk(terrain.walk,p)&&!isIslandPondTile(state,p)&&!isIslandChannelTile(state,p)&&!isIslandOutdoorOccupied(state,p)&&!isIslandHighlandTile(state,p)&&
   !rampKeys.has(id)&&!isIslandHighlandRampAccess(state,p)&&lodgeConstructionZone(view,p)===null;
 };
 const edges=(a:IslandPoint,b:IslandPoint)=>allowed(b)&&canStepIslandSurface(state,a,b);
 const origins=neighbors(front).filter(p=>allowed(p)&&canStepIslandSurface(state,front,p));
 type Choice={points:IslandPoint[];toward:number;onRoute:number};
 let selected:Choice|null=null;
 const extend=(points:IslandPoint[],onRoute:number)=>{
  const first=points[0],tip=points[points.length-1],toward=distance(first,hall)-distance(tip,hall);
  if(points.length>=SIDE_PATH_MIN&&toward>0){
   const next={points,toward,onRoute};
   // Prefer the established hall direction, then closer progress and fuller
   // short paths. Fixed cardinal traversal resolves exact ties deterministically.
   if(!selected||onRoute>selected.onRoute||(onRoute===selected.onRoute&&
      (toward>selected.toward||(toward===selected.toward&&points.length>selected.points.length))))selected=next;
  }
  if(points.length===SIDE_PATH_MAX)return;
  for(const point of neighbors(tip)){
   if(points.some(p=>key(p)===key(point))||!edges(tip,point))continue;
   extend([...points,point],onRoute+Number(alongHall.has(key(point))));
  }
 };
 for(const start of origins)extend([start],Number(alongHall.has(key(start))));
 const choice=selected as Choice|null;
 if(!choice)return null;
 const excluded=new Set([...getResidents(state),...fossilSites(state),...getIslandSeasonalPickups(state)].map(key));
 if(choice.points.some(p=>excluded.has(key(p))))return null;
 return {guestId:dailyLodgeGuest(state.seed,day),day,points:choice.points};
}

const SPEED=1.05,PAUSE=.7;
/** Sample integer-centered tile coordinates; +Z faces heading zero, +X π/2.
 * Solid-looking overlap is hidden, not a collision. Seconds are caller-owned;
 * sampling never advances the island calendar nor invents a new route. */
export function sampleIslandLodgeVisitorRoute(route:IslandLodgeVisitorRoute,elapsedSeconds:number,
 playerPosition?:Readonly<IslandPoint>):IslandLodgeVisitorPose|null{
 const {points,guestId}=route;
 if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<0||points.length<SIDE_PATH_MIN||points.length>SIDE_PATH_MAX)return null;
 const distanceToEnd=points.length-1, travel=distanceToEnd/SPEED, half=travel+PAUSE;
 const phase=elapsedSeconds%(2*half),back=phase>=half,pass=back?phase-half:phase;
 const traveled=Math.min(distanceToEnd,pass*SPEED),progress=back?distanceToEnd-traveled:traveled;
 const segment=Math.min(distanceToEnd-1,Math.floor(progress)),portion=progress-segment;
 const a=points[segment],b=points[segment+1],dx=b.x-a.x,dz=b.z-a.z;
 const position={x:a.x+dx*portion,z:a.z+dz*portion};
 if(playerPosition&&Math.hypot(playerPosition.x-position.x,playerPosition.z-position.z)<.9)return null;
 const direction=back?-1:1;
 return {id:guestId,position,heading:Math.atan2(dx*direction,dz*direction),moving:pass<travel};
}
