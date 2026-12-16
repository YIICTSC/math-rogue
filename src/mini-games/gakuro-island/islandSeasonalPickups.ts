import {canStepIslandSurface,getConditions,getIslandForState,getResidents,INVENTORY_LIMIT,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {fossilSites} from './fossils';
import {spendIslandEnergy} from './islandEnergy';
import {isIslandHighlandRampAccess} from './islandHighlandRamp';
import {islandTerrainReservations} from './islandPondTopology';
import {islandLodgeResourceReservation} from './islandLodgeRuntimeSafety';
import {MAX_ISLAND_SEASONAL_PICKUPS,seasonalTileKey as key,type IslandSeasonalKind} from './islandSeasonalLedger';

export {MAX_ISLAND_SEASONAL_PICKUPS,SEASONAL_PICKUP_ITEMS,type IslandSeasonalKind} from './islandSeasonalLedger';
export interface IslandSeasonalPickup extends IslandPoint {readonly kind:IslandSeasonalKind}
export type IslandSeasonalPickupResult={state:IslandState;code:'collected';pickup:IslandSeasonalPickup}
  |{state:IslandState;code:'unavailable'|'too-far'|'need-energy'|'full'};

const directions=[[1,0],[-1,0],[0,1],[0,-1]] as const;
function hash(s:string) {
  let n=2166136261;
  for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);
  n=Math.imul(n^(n>>>16),0x85ebca6b);
  return (n^(n>>>13))>>>0;
}

type Slots={day:number;picks:readonly IslandSeasonalPickup[]};
const slotsByWorld=new WeakMap<IslandWorld,Slots>();
function dailySlots(state:IslandState,base:IslandWorld,day:number) {
  const cached=slotsByWorld.get(base);
  if(cached?.day===day)return cached.picks;
  // Rank on the natural island only. Current edits, movement and claims never
  // pull another tile into the daily allocation.
  const natural=islandTerrainReservations({...state,customPaths:{},customBridges:[],customPonds:[],customChannel:undefined,outdoorFixtures:[],raisedTerrain:[],highlandRamp:undefined});
  const picks=(natural?base.tiles.filter(p=>p.terrain==='grass'&&natural.reachable.has(key(p))&&!natural.occupied.has(key(p))):[])
    .map(p=>({p,rank:hash(state.seed+':seasonal-tile:'+day+':'+key(p))}))
    .sort((a,b)=>a.rank-b.rank||a.p.z-b.p.z||a.p.x-b.p.x)
    .slice(0,MAX_ISLAND_SEASONAL_PICKUPS)
    .map(({p:{x,z}},i)=>Object.freeze({x,z,kind:(i<3?'snowflake':'star-fragment') as IslandSeasonalKind}));
  Object.freeze(picks);
  slotsByWorld.set(base,{day,picks});
  return picks;
}

type TerrainStamp=Pick<IslandState,'customPaths'|'customBridges'|'customPonds'|'customChannel'|'outdoorFixtures'|'raisedTerrain'|'highlandRamp'>;
type Reach={stamp:TerrainStamp;coords:Set<string>;reserved:ReadonlySet<string>};
const reachByWorld=new WeakMap<IslandWorld,Reach>();
function liveGround(state:IslandState,base:IslandWorld) {
  const cached=reachByWorld.get(base);
  const {customPaths,customBridges,customPonds,customChannel,outdoorFixtures,raisedTerrain,highlandRamp}=state;
  const stamp={customPaths,customBridges,customPonds,customChannel,outdoorFixtures,raisedTerrain,highlandRamp};
  if(cached&&Object.keys(stamp).every(k=>stamp[k as keyof TerrainStamp]===cached.stamp[k as keyof TerrainStamp]))return cached;
  const ctx=islandTerrainReservations(state,[...(customPonds??[]),...(customChannel??[]),...(outdoorFixtures??[]),...(raisedTerrain??[])]);
  if(!ctx)return undefined;
  const coords=new Set([key(base.spawn)]),queue=[base.spawn];
  for(let i=0;i<queue.length;i++)for(const [dx,dz] of directions){
    const p={x:queue[i].x+dx,z:queue[i].z+dz},id=key(p);
    if(!coords.has(id)&&canStepIslandSurface(state,queue[i],p)){coords.add(id);queue.push(p);}
  }
  const reach={stamp,coords,reserved:ctx.occupied};
  reachByWorld.set(base,reach);
  return reach;
}

export function getIslandSeasonalPickups(state:IslandState):readonly IslandSeasonalPickup[] {
  const {day,hour,weather,season}=getConditions(state),ledger=state.seasonalPickups;
  if(state.bambooExpedition.active||(ledger?.day??0)>day
    ||(ledger?.day===day&&ledger.collected.length>=MAX_ISLAND_SEASONAL_PICKUPS))return [];
  if(state.mode==='real'&&state.clockMinutes<state.createdAt){
    // getConditions clamps negative relative days to day 1. Refuse a
    // calendar rollback before island creation rather than reusing that day.
    const current=new Date(state.clockMinutes*60_000),created=new Date(state.createdAt*60_000);
    if(current.getFullYear()!==created.getFullYear()||current.getMonth()!==created.getMonth()||current.getDate()!==created.getDate())return [];
  }
  const snow=season==='winter'&&weather==='snow';
  const stars=weather==='clear'&&(hour>=20||hour<6)&&hash(state.seed+':seasonal-sky:'+day)%3===0;
  if(!snow&&!stars)return [];
  const base=getIslandForState(state),reach=liveGround(state,base);
  if(!reach)return [];
  const unavailable=new Set([...getResidents(state).map(key),...fossilSites(state).map(key),...(ledger?.day===day?ledger.collected:[])]);
  const reserved=islandLodgeResourceReservation(state);
  return dailySlots(state,base,day).filter(p=>!reserved(p)&&(p.kind==='snowflake'?snow:stars)&&reach.coords.has(key(p))
    &&!reach.reserved.has(key(p))&&!unavailable.has(key(p))&&!isIslandHighlandRampAccess(state,p));
}
export function isIslandSeasonalPickupTile(state:IslandState,point:IslandPoint):boolean {
  return getIslandSeasonalPickups(state).some(p=>p.x===point.x&&p.z===point.z);
}
export function nearbyIslandSeasonalPickup(state:IslandState,pickups=getIslandSeasonalPickups(state)):IslandSeasonalPickup|undefined {
  const position={x:Math.round(state.position.x),z:Math.round(state.position.z)};
  const reserved=islandLodgeResourceReservation(state);
  return pickups.find(p=>!reserved(p)&&p.x===position.x&&p.z===position.z)
    ??pickups.find(p=>!reserved(p)&&canStepIslandSurface(state,position,p));
}
export function collectIslandSeasonalPickup(state:IslandState,point:IslandPoint):IslandSeasonalPickupResult {
  if(!point||!Number.isSafeInteger(point.x)||!Number.isSafeInteger(point.z))return {state,code:'unavailable'};
  const pickup=getIslandSeasonalPickups(state).find(p=>p.x===point.x&&p.z===point.z);
  if(!pickup)return {state,code:'unavailable'};
  const position={x:Math.round(state.position.x),z:Math.round(state.position.z)};
  if(!(position.x===point.x&&position.z===point.z)&&!canStepIslandSurface(state,position,point))return {state,code:'too-far'};
  const day=getConditions(state).day,prior=state.seasonalPickups?.day===day?state.seasonalPickups.collected:[];
  if(prior.length>=MAX_ISLAND_SEASONAL_PICKUPS)return {state,code:'unavailable'};
  if(state.inventory[pickup.kind]>=INVENTORY_LIMIT)return {state,code:'full'};
  const paid=spendIslandEnergy(state);
  if(!paid)return {state,code:'need-energy'};
  return {state:{...paid,inventory:{...paid.inventory,[pickup.kind]:paid.inventory[pickup.kind]+1},
    seasonalPickups:{day,collected:[...prior,key(pickup)].sort()}},code:'collected',pickup};
}
