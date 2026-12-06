import {canWalk,getIslandForState,getTile,type IslandPoint,type IslandWorld,type IslandState} from './engine';

export type IslandBridgeSpan={start:IslandPoint;end:IslandPoint;water:readonly IslandPoint[]};
const key=(p:IslandPoint)=>`${p.x},${p.z}`;
const around=(p:IslandPoint)=>[{x:p.x+1,z:p.z},{x:p.x-1,z:p.z},{x:p.x,z:p.z+1},{x:p.x,z:p.z-1}];

export function bridgeId(start:IslandPoint,end:IslandPoint) {
  return [key(start),key(end)].sort().join(':');
}
/** Read-only projection; keep rivers and all other base map objects intact. */
export function projectIslandBridges(base:IslandWorld,spans:readonly IslandBridgeSpan[]):IslandWorld {
  const water=new Set(spans.flatMap(span=>span.water.map(key)));
  if(!water.size)return base;
  return Object.freeze({...base,tiles:Object.freeze(base.tiles.map(tile=>tile.terrain==='river'&&water.has(key(tile))
    ? Object.freeze({...tile,terrain:'bridge' as const}) : tile))});
}

export function bridgeReachable(world:IslandWorld,start:IslandPoint):ReadonlySet<string> {
  if(!canWalk(world,start))return new Set<string>();
  const queue=[start],seen=new Set([key(start)]);
  for(let i=0;i<queue.length;i++){
    for(const p of around(queue[i]))if(!seen.has(key(p))&&canWalk(world,p)){
      seen.add(key(p));queue.push(p);
    }
  }
  return seen;
}
export function bridgeWorldServes(world:IslandWorld,player:IslandPoint,anchors:readonly IslandPoint[]) {
  const reach=bridgeReachable(world,world.spawn);
  if(!reach.has(key(player)))return false;
  return anchors.every(p=>reach.has(key(p))||around(p).some(q=>reach.has(key(q))));
}
/** Confirm the new route really crosses the proposed span without modifying the original map. */
export function bridgeConnectsBanks(base:IslandWorld,span:IslandBridgeSpan):boolean {
  if(span.water.length<1||span.water.length>4||!canWalk(base,span.start)||!canWalk(base,span.end))return false;
  const tiles=[span.start,...span.water,span.end],dx=Math.sign(span.end.x-span.start.x),dz=Math.sign(span.end.z-span.start.z);
  if(Math.abs(dx)+Math.abs(dz)!==1||!tiles.every((p,i)=>p.x===span.start.x+i*dx&&p.z===span.start.z+i*dz))return false;
  if(!span.water.every(p=>getTile(base,p.x,p.z)?.terrain==='river'))return false;
  const world=projectIslandBridges(base,[span]);
  return tiles.every(p=>canWalk(world,p));
}

/** Only the bank endpoints are stored. Interior cells always come from the span. */
export interface IslandBridgePlacement {start:IslandPoint;end:IslandPoint}
export type IslandPlacedBridge=IslandBridgeSpan&{id:string};
export const MAX_ISLAND_BRIDGES=12;
export function spanFromEndpoints(start:IslandPoint,end:IslandPoint):IslandPlacedBridge|null {
  if(!start||!end||![start.x,start.z,end.x,end.z].every(Number.isSafeInteger))return null;
  const dx=end.x-start.x,dz=end.z-start.z,steps=Math.abs(dx)+Math.abs(dz);
  if((dx!==0&&dz!==0)||steps<2||steps>5)return null;
  const a={x:start.x,z:start.z},b={x:end.x,z:end.z};
  if(key(a)>key(b))return spanFromEndpoints(b,a);
  return {id:bridgeId(a,b),start:a,end:b,water:Array.from({length:steps-1},(_,i)=>({
    x:a.x+(i+1)*Math.sign(dx),z:a.z+(i+1)*Math.sign(dz),
  }))};
}

export function islandBridges(state:Pick<IslandState,'customBridges'>):IslandPlacedBridge[] {
  return state.customBridges.flatMap(({start,end})=>{const span=spanFromEndpoints(start,end);return span?[span]:[];});
}
const traversalCache=new WeakMap<readonly IslandBridgePlacement[],{base:IslandWorld;world:IslandWorld}>();
/** Use this for walking and bridge-aware visuals. Use getIslandForState for natural resources and layouts. */
export function getIslandTraversal(state:Pick<IslandState,'seed'|'customBridges'|'shopLayout'|'districtLayout'|'campusSite'|'parkSite'|'windHallSite'|'retailSite'|'tailorSite'|'cinemaSite'|'weatherLabSite'|'facilityConstruction'>):IslandWorld {
  const base=getIslandForState(state);
  if(!state.customBridges.length)return base;
  const prior=traversalCache.get(state.customBridges);
  if(prior?.base===base)return prior.world;
  const world=projectIslandBridges(base,islandBridges(state));
  traversalCache.set(state.customBridges,{base,world});
  return world;
}
