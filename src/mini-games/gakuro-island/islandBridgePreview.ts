import {canWalk,getIslandForState,getTile,islandFarmSoil,islandHomeReservedCells,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {bridgeReachable,bridgeWorldServes,islandBridges,MAX_ISLAND_BRIDGES,projectIslandBridges,spanFromEndpoints,type IslandBridgePlacement,type IslandPlacedBridge} from './islandBridgeTopology';

export const ISLAND_BRIDGE_DRAFT_COST={wood:6,stone:3,energy:4} as const;
export const ISLAND_BRIDGE_REMOVAL_ENERGY=1;
const key=(p:IslandPoint)=>p.x+','+p.z;
const order=(a:string,b:string)=>a<b?-1:a>b?1:0;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
type BridgeFailure='invalid-span'|'no-safe-bank'|'needs-river'|'reserved'|'not-at-bank'|'not-enough'|'overlap'|'limit'|'not-found'|'on-bridge'|'would-block';
export type IslandBridgePreview={code:BridgeFailure}|(IslandPlacedBridge&{code:'preview';cost:typeof ISLAND_BRIDGE_DRAFT_COST});
export type IslandBridgeResult={state:IslandState;code:BridgeFailure}|{state:IslandState;code:'placed'|'removed';bridge:IslandPlacedBridge};
const anchors=(world:IslandWorld)=>[
  ...world.entities.filter(e=>!e.item),world.spawn,...islandHomeReservedCells(world),...islandFarmSoil(world),
];
function occupied(world:IslandWorld,paths:Record<string,unknown>){
  return new Set([key(world.spawn),...islandHomeReservedCells(world).map(key),...world.entities.map(key),...islandFarmSoil(world).map(key),...Object.keys(paths)]);
}
const points=(span:IslandPlacedBridge)=>[span.start,span.end,...span.water];
function siteIssue(world:IslandWorld,span:IslandPlacedBridge,reserved:ReadonlySet<string>):BridgeFailure|null {
  const bank=(p:IslandPoint)=>{
    const t=getTile(world,p.x,p.z);
    return !!t&&(t.terrain==='grass'||t.terrain==='path')&&canWalk(world,p);
  };
  if(!bank(span.start)||!bank(span.end))return 'no-safe-bank';
  if(!span.water.every(p=>getTile(world,p.x,p.z)?.terrain==='river'))return 'needs-river';
  if(points(span).some(p=>reserved.has(key(p))))return 'reserved';
  return null;
}
const baselineReach=new WeakMap<IslandWorld,ReadonlySet<string>>();
function reachFromSpawn(world:IslandWorld){
  let reach=baselineReach.get(world);
  if(!reach){reach=bridgeReachable(world,world.spawn);baselineReach.set(world,reach);}
  return reach;
}
const bothBanksReachable=(world:IslandWorld,span:IslandPlacedBridge)=>{
  const reach=reachFromSpawn(world);
  return reach.has(key(span.start))&&reach.has(key(span.end));
};
const overlaps=(span:IslandPlacedBridge,other:IslandPlacedBridge)=>points(span).some(p=>points(other).some(q=>key(p)===key(q)));

/** Survey the exact bank chosen by the player; result endpoints are canonical and may reverse. */
export function previewIslandBridge(state:IslandState,start:IslandPoint,end:IslandPoint):IslandBridgePreview {
  const span=spanFromEndpoints(start,end);
  if(!span)return {code:'invalid-span'};
  const base=getIslandForState(state);
  const issue=siteIssue(base,span,occupied(base,state.customPaths));
  if(issue)return {code:issue};
  const existing=islandBridges(state);
  if(existing.some(s=>overlaps(span,s)))return {code:'overlap'};
  if(existing.length>=MAX_ISLAND_BRIDGES)return {code:'limit'};
  if(!canWalk(base,state.position)||distance(state.position,start)>1)return {code:'not-at-bank'};
  // Preserve the prototype's rule: both banks already belong to the island,
  // so a new bridge is a shortcut, never a prerequisite for leaving an area.
  if(!bothBanksReachable(base,span))return {code:'would-block'};
  if(!reachFromSpawn(base).has(key(state.position)))return {code:'not-at-bank'};
  const cost=ISLAND_BRIDGE_DRAFT_COST;
  if(state.energy<cost.energy||state.inventory.wood<cost.wood||state.inventory.stone<cost.stone)return {code:'not-enough'};
  return {code:'preview',...span,cost};
}

export function placeIslandBridge(state:IslandState,start:IslandPoint,end:IslandPoint):IslandBridgeResult {
  const result=previewIslandBridge(state,start,end);
  if(result.code!=='preview')return {state,code:result.code};
  const {start:a,end:b,cost,id,water}=result;
  const customBridges=[...state.customBridges,{start:a,end:b}].sort((x,y)=>order(key(x.start)+':'+key(x.end),key(y.start)+':'+key(y.end)));
  return {code:'placed',bridge:{id,start:a,end:b,water},state:{...state,customBridges,
    energy:state.energy-cost.energy,inventory:{...state.inventory,wood:state.inventory.wood-cost.wood,stone:state.inventory.stone-cost.stone}}};
}
export function removeIslandBridge(state:IslandState,id:string):IslandBridgeResult {
  const base=getIslandForState(state),spans=islandBridges(state),bridge=spans.find(s=>s.id===id);
  if(!bridge)return {state,code:'not-found'};
  if(bridge.water.some(p=>key(p)===key(state.position)))return {state,code:'on-bridge'};
  if(!canWalk(base,state.position)||Math.min(distance(bridge.start,state.position),distance(bridge.end,state.position))>1)
    return {state,code:'not-at-bank'};
  const other=spans.filter(s=>s.id!==id);
  if(!bridgeWorldServes(projectIslandBridges(base,other),state.position,anchors(base)))return {state,code:'would-block'};
  if(state.energy<ISLAND_BRIDGE_REMOVAL_ENERGY)return {state,code:'not-enough'};
  return {code:'removed',bridge,state:{...state,energy:state.energy-ISLAND_BRIDGE_REMOVAL_ENERGY,
    customBridges:other.map(({start,end})=>({start,end}))}};
}

/** On old/hostile saves use only validated banks and rebuild every water tile. */
export function parseIslandBridges(world:IslandWorld,raw:unknown,paths:Record<string,unknown>):IslandBridgePlacement[] {
  if(!Array.isArray(raw))return [];
  const candidates=new Map<string,IslandPlacedBridge>(),reserved=occupied(world,paths);
  for(const entry of raw.slice(0,256)){
    if(!record(entry)||!record(entry.start)||!record(entry.end))continue;
    const span=spanFromEndpoints({x:entry.start.x as number,z:entry.start.z as number},{x:entry.end.x as number,z:entry.end.z as number});
    if(span&&!siteIssue(world,span,reserved))candidates.set(span.id,span);
  }
  const accepted:IslandPlacedBridge[]=[];
  for(const span of [...candidates.values()].sort((a,b)=>order(a.id,b.id))){
    if(accepted.length>=MAX_ISLAND_BRIDGES)break;
    if(!accepted.some(prior=>overlaps(span,prior))&&bothBanksReachable(world,span))accepted.push(span);
  }
  return accepted.map(({start,end})=>({start,end}));
}
