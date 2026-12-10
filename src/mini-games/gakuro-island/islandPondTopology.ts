import {isNearIslandChannel} from './islandChannel';
import {isIslandHighlandRampAccess} from './islandHighlandRamp';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {canWalk,getConditions,getIslandForState,getResidents,getTile,islandFarmSoil,islandHomeReservedCells,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {fossilSites} from './fossils';
import {bridgeReachable,getIslandTraversal,islandBridges} from './islandBridgeTopology';

/** Independent single-tile basins; never remodel existing water or join two basins. */
export const MAX_ISLAND_PONDS=6;
export type IslandPondFailure='invalid-tile'|'occupied'|'near-water'|'too-far'|'limit'|'already-dug'|'not-found'|'would-block'|'invalid-overlay'|'away';
export type IslandPondResult={code:IslandPondFailure;ponds:readonly IslandPoint[]}|{code:'dug'|'filled';ponds:readonly IslandPoint[];world:IslandWorld};
const EMPTY:readonly IslandPoint[]=Object.freeze([]);
const key=({x,z}:IslandPoint)=>x+','+z;
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const adjacent=({x,z}:IslandPoint)=>[{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}];
const valid=(p:unknown):p is IslandPoint=>typeof p==='object'&&p!==null&&
  Number.isSafeInteger((p as IslandPoint).x)&&Number.isSafeInteger((p as IslandPoint).z);
const around=(a:IslandPoint,b:IslandPoint)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))<=1;
const canonical=(arr:readonly IslandPoint[])=>Object.freeze([...arr].sort((a,b)=>a.z-b.z||a.x-b.x)
  .map(({x,z})=>Object.freeze({x,z})));
const routesByWorld=new WeakMap<IslandWorld,ReadonlySet<string>>();
function scheduledTiles(state:IslandState,world:IslandWorld):ReadonlySet<string>|null {
  const cached=routesByWorld.get(world);if(cached)return cached;
  const routes=new Set<string>();
  // Ask the ordinary NPC scheduler, rather than duplicate its route calculation.
  // Weather is fixed within four-hour blocks. Find a non-storm day per block
  // so storm home poses cannot hide any outdoor positions. Fail closed if none.
  for(let start=0;start<1440;start+=240){
    let day=0;
    for(;day<64;day++){
      const weather=getConditions({...state,mode:'play',clockMinutes:day*1440+start}).weather;
      if(weather==='clear'||weather==='cloudy')break;
    }
    if(day===64)return null;
    for(let minute=start;minute<start+240;minute++){
      for(const resident of getResidents({...state,mode:'play',clockMinutes:day*1440+minute},'all-routes'))routes.add(key(resident));
    }
  }
  routesByWorld.set(world,routes);return routes;
}

export function islandTerrainReservations(state:IslandState,extraReserved:readonly IslandPoint[]=EMPTY,
 ignoreSoftRoutesAt:readonly IslandPoint[]=EMPTY){
  const base=getIslandForState(state),walk=getIslandTraversal(state);
  const routes=scheduledTiles(state,base);if(!routes)return null;
  const occupied=new Set(routes);
  // Only the resident route layer is optional. Hard occupancy is appended below.
  for(const p of ignoreSoftRoutesAt)occupied.delete(key(p));
  for(const path of Object.keys(state.customPaths))occupied.add(path);
  for(const p of [base.spawn,...islandHomeReservedCells(base),...islandFarmSoil(base),...extraReserved])occupied.add(key(p));
  // Protect all existing access sides, including approaches to solid resources.
  for(const entity of base.entities)for(const p of [entity,...adjacent(entity)])occupied.add(key(p));
  for(const b of islandBridges(state))for(const p of [b.start,b.end,...b.water])occupied.add(key(p));
  return {base,walk,occupied,reachable:bridgeReachable(walk,walk.spawn)};
}
type Context=NonNullable<ReturnType<typeof islandTerrainReservations>>;

/** Generic wet collision proxy only: retain the coordinate list as pond identity.
 * Never hand this view to natural river/sea resource or bridge surveying code.
 */
function project(world:IslandWorld,ponds:readonly IslandPoint[]):IslandWorld {
  if(!ponds.length)return world;
  const wet=new Set(ponds.map(key));
  return Object.freeze({...world,tiles:Object.freeze(world.tiles.map(tile=>wet.has(key(tile))
    ?Object.freeze({...tile,terrain:'river' as const}):tile))});
}
function survey(ctx:Context,ponds:readonly IslandPoint[],point:IslandPoint):IslandPondFailure|null {
  const {base,walk,occupied,reachable}=ctx;
  if(!valid(point)||getTile(base,point.x,point.z)?.terrain!=='grass'||!canWalk(walk,point))return 'invalid-tile';
  if(occupied.has(key(point)))return 'occupied';
  if(ponds.some(t=>same(t,point)))return 'already-dug';
  if(ponds.length>=MAX_ISLAND_PONDS)return 'limit';
  if(ponds.some(t=>around(t,point)))return 'near-water';
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
    const t=getTile(base,point.x+dx,point.z+dz);
    if(!t||t.terrain==='river'||t.terrain==='sea'||t.terrain==='bridge')return 'near-water';
  }
  const next=[...ponds,point],removed=new Set(next.map(key));
  const after=bridgeReachable(project(walk,next),walk.spawn);
  if(!reachable.has(key(point))||[...reachable].some(k=>!removed.has(k)&&!after.has(k)))return 'would-block';
  return null;
}

/** v1 optional field decoder; callers provide an already validated base state.
 * Omit malformed/conflicting entries, never move the player; absent means empty.
 */
export function normalizeIslandPonds(state:IslandState,raw:unknown,extraReserved:readonly IslandPoint[]=EMPTY):readonly IslandPoint[] {
  if(!Array.isArray(raw)||!raw.length)return EMPTY;
  const ctx=islandTerrainReservations(state,extraReserved);if(!ctx)return EMPTY;
  const ponds:IslandPoint[]=[];
  for(const p of canonical(raw.slice(0,64).filter(valid))){
    if(!same(state.position,p)&&!survey(ctx,ponds,p))ponds.push(p);
  }
  return canonical(ponds);
}
/** For a future validated loader: uses the exact same canonical terrain projection as editing. */
export function getIslandPondTraversal(state:IslandState,raw:unknown,extraReserved:readonly IslandPoint[]=EMPTY):IslandWorld {
  return project(getIslandTraversal(state),normalizeIslandPonds(state,raw,extraReserved));
}
export function editIslandPond(state:IslandState,ponds:readonly IslandPoint[],point:IslandPoint,action:'dig'|'fill',
  extraReserved:readonly IslandPoint[]=EMPTY):IslandPondResult {
  const fail=(code:IslandPondFailure):IslandPondResult=>({code,ponds});
  if(state.bambooExpedition.active)return fail('away');
  if(!valid(point)||(action!=='dig'&&action!=='fill'))return fail('invalid-tile');
  const ctx=islandTerrainReservations(state,extraReserved);if(!ctx)return fail('invalid-overlay');
  const safe=normalizeIslandPonds(state,ponds,extraReserved);
  if(safe.length!==ponds.length)return fail('invalid-overlay');
  const before=project(ctx.walk,safe);
  if(!canWalk(before,state.position)||!bridgeReachable(before,before.spawn).has(key(state.position)))return fail('would-block');
  if(distance(state.position,point)!==1)return fail('too-far');
  if(action==='dig'){
    if(isNearIslandChannel(state,point))return fail('near-water');
    const issue=survey(ctx,safe,point);
    if(issue)return fail(issue);
    if(isIslandHighlandRampAccess(state,point)||isIslandHighlandTile(state,point)||state.outdoorFixtures?.some(site=>same(site,point))||fossilSites(state).some(site=>same(site,point)))return fail('occupied');
    const next=canonical([...safe,point]);
    return {code:'dug',ponds:next,world:project(ctx.walk,next)};
  }
  if(!safe.some(p=>same(p,point)))return fail('not-found');
  const next=canonical(safe.filter(p=>!same(p,point)));
  return {code:'filled',ponds:next,world:project(ctx.walk,next)};
}

/** Cheap occupancy lookup for walking, placement and resource queries. */
export function isIslandPondTile(state:Pick<IslandState,'customPonds'>,point:IslandPoint):boolean {
  return state.customPonds?.some(p=>same(p,point))??false;
}

/** Use before committing a path/bridge candidate. Never silently delete pre-existing ponds. */
export function wouldPreserveIslandPonds(candidate:IslandState):boolean {
  const ponds=candidate.customPonds;
  return !ponds?.length||normalizeIslandPonds(candidate,ponds).length===ponds.length;
}

/** Filter before daily site selection, not after the daily quota was assigned. */
export function availableIslandPondTerrain<T extends IslandPoint>(state:Pick<IslandState,'customPonds'>,candidates:readonly T[]):T[] {
  return candidates.filter(point=>!isIslandPondTile(state,point));
}
