import {canWalk,getTile,type IslandPoint,type IslandState} from './engine';
import {islandFieldStations,islandFieldStationWorld} from './islandFieldStations';
import {fossilSites} from './fossils';
import {canStepOnIslandSurface,isIslandHighlandRampAccess} from './islandHighlandRamp';
import {islandPaths} from './islandPaths';
import {createIslandLodgeTraversal,islandLodgeResourceReservation} from './islandLodgeRuntimeSafety';
import {getIslandSeasonalPickups} from './islandSeasonalPickups';
import {islandTerrainReservations} from './islandPondTopology';

const key=(x:number,z:number)=>x+','+z;
const closed=()=>false;

/** Host-side native survey for a single-cell cottage centered on the native grid.
 * Requires a full walkable, level ring: travelers can detour on all sides.
 * The host should reconstruct the predicate from the latest save at each write.
 * This is not an identity check and does not authorize touching the original save.
 */
export function islandVisitNativeHousingSite(state:IslandState,otherPlots:readonly IslandPoint[]=[]):(x:number,z:number)=>boolean {
 if(state.bambooExpedition.active||state.voyages?.active)return closed;
 const world=islandFieldStationWorld(state);
 const reserved=islandTerrainReservations(state,[
   state.position,...(state.customPonds??[]),...(state.customChannel??[]),...(state.raisedTerrain??[]),
   ...(state.outdoorFixtures??[]),...islandFieldStations(world),...islandPaths(state),...fossilSites(state),
   ...otherPlots,...getIslandSeasonalPickups(state),
 ]);
 if(!reserved)return closed;
 const overlay=new Set([...(state.customPonds??[]),...(state.customChannel??[]),...(state.outdoorFixtures??[]),...otherPlots].map(p=>key(p.x,p.z)));
 const lodge=state.lodgeConstruction?createIslandLodgeTraversal(state):undefined;
 const lodgeReserved=islandLodgeResourceReservation(state);
 const walk=(p:IslandPoint)=>!lodge?.blocks(p)&&!overlay.has(key(p.x,p.z))&&canWalk(world,p);
 const reached=new Set<string>(),queue:IslandPoint[]=[];
 if(walk(world.spawn)){reached.add(key(world.spawn.x,world.spawn.z));queue.push(world.spawn);}
 for(let i=0;i<queue.length;i++){
   const p=queue[i];
   for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
     const n={x:p.x+dx,z:p.z+dz},id=key(n.x,n.z);
     if(reached.has(id)||!canStepOnIslandSurface(state,p,n,walk))continue;
     reached.add(id);queue.push(n);
   }
 }
 const dry=(x:number,z:number)=>{
   const tile=getTile(world,x,z);
   return (tile?.terrain==='grass'||tile?.terrain==='sand')&&canWalk(world,{x,z})&&
     !lodgeReserved({x,z})&&!reserved.occupied.has(key(x,z))&&!isIslandHighlandRampAccess(state,{x,z});
 };
 const raised=new Set((state.raisedTerrain??[]).map(p=>key(p.x,p.z)));
 return (x,z)=>{
   if(!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||!reached.has(key(x,z)))return false;
   if(!dry(x,z))return false;
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
     if(!dx&&!dz)continue;
     const p={x:x+dx,z:z+dz},terrain=getTile(world,p.x,p.z)?.terrain;
     if(!walk(p)||terrain==='bridge'||raised.has(key(p.x,p.z))||isIslandHighlandRampAccess(state,p))return false;
   }
   return true;
 };
}
