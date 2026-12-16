import {isIslandChannelTile} from './islandChannel';
import {canWalk,getTile,type IslandPoint,type IslandState} from './engine';
import {canStepOnIslandSurface,rampLandings} from './islandHighlandRamp';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {islandTerrainReservations,isIslandPondTile} from './islandPondTopology';
import {isIslandOutdoorOccupied} from './islandOutdoorTopology';
import {ISLAND_LODGE_WIDTH as WIDTH,ISLAND_LODGE_DEPTH as DEPTH,lodgeAreaAt} from './islandLodgeConstructionData';
export {lodgeAreaAt} from './islandLodgeConstructionData';

type Point=Readonly<IslandPoint>;
const key=(p:Point)=>p.x+','+p.z;
const distance=(a:Point,b:Point)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const adjacent=(p:Point):Point[]=>[{x:p.x-1,z:p.z},{x:p.x+1,z:p.z},{x:p.x,z:p.z-1},{x:p.x,z:p.z+1}];

export type IslandLodgePlacement=Readonly<{
 /** North-west occupied cell. +Z is the only supported frontage in this slice. */
 origin:Point;
 facing:'south';
 /** Render model origin (its walkway socket sits at local z=.994). */
 center:Readonly<{x:number;y:0;z:number}>;
 footprint:readonly Point[];
 front:Point;
 hallRoute:readonly Point[];
}>;
type Failure='away'|'invalid-island'|'invalid-origin'|'occupied'|'disconnected'|'would-block'|'no-site';
export type IslandLodgeSurvey=Readonly<{code:Failure}>|Readonly<{code:'placeable';plan:IslandLodgePlacement}>;

const readOrigin=(p:unknown):Point|null=>{
 if(p===null||typeof p!=='object'||Array.isArray(p))return null;
 const {x,z}=p as Partial<Point>;
 if(typeof x!=='number'||typeof z!=='number'||!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||
    x<0||z<0||x>100||z>100)return null;
 return {x,z};
};
function flood(starts:readonly Point[],walk:(p:Point)=>boolean,step:(a:Point,b:Point)=>boolean) {
 const visited=new Map<string,Point|null>();
 const queue:Point[]=[];
 for(const p of starts)if(walk(p)&&!visited.has(key(p))){queue.push(p);visited.set(key(p),null);}
 for(let i=0;i<queue.length;i++){
  const p=queue[i];
  for(const n of adjacent(p)){
   const id=key(n);
   if(visited.has(id)||!step(p,n))continue;
   queue.push(n);visited.set(id,p);
  }
 }
 return visited;
}
function makeContext(state:IslandState,installed?:ReturnType<typeof lodgeAreaAt>){
 const position=readOrigin(state.position);
 if(!position)return null;
 const r=state.highlandRamp;
 const reserved:Point[]=[...(installed&&key(installed.front)===key(position)?[]:[position]),...(state.customPonds??[]),...(state.customChannel??[]),...(state.raisedTerrain??[]),...(state.outdoorFixtures??[])];
 if(r){const {low,high}=rampLandings(r);reserved.push(r,low,high);}
 const terrain=islandTerrainReservations(state,reserved,installed?[...installed.footprint,installed.front]:undefined);
 if(!terrain)return null;
 const {base,walk:world,occupied}=terrain;
 const hall=base.entities.find(e=>e.id==='hall');
 if(!hall||!getTile(base,position.x,position.z))return null;
 // Match walking collision (ponds, outdoor fixtures, bridge projection and ramp).
 const can=(p:Point)=>canWalk(world,p)&&!isIslandPondTile(state,p)&&!isIslandChannelTile(state,p)&&!isIslandOutdoorOccupied(state,p);
 const before=flood([base.spawn],can,(p,n)=>canStepOnIslandSurface(state,p,n,can));
 if(!before.has(key(position)))return null;
 // The lodge's hall connection is deliberately on one low dry bank. We still
 // preserve every previously reachable walkable cell, across existing bridges too.
 const lowBank=(p:Point)=>can(p)&&getTile(world,p.x,p.z)?.terrain!=='bridge'&&
  !isIslandHighlandTile(state,p)&&!(r&&r.x===p.x&&r.z===p.z);
 const entrances=adjacent(hall).filter(p=>before.has(key(p))&&lowBank(p));
 if(!entrances.length)return null;
 const sameBank=flood(entrances,lowBank,(p,n)=>canStepOnIslandSurface(state,p,n,lowBank));
 return {state,base,occupied,can,before,lowBank,entrances,sameBank,hall};
}
type Context=NonNullable<ReturnType<typeof makeContext>>;
function assess(ctx:Context,origin:Point):IslandLodgeSurvey{
 const {state,base,can,occupied,before,lowBank,entrances,sameBank}=ctx;
 if(origin.x+WIDTH>base.width||origin.z+DEPTH>=base.height)return {code:'invalid-origin'};
 const {footprint,front}=lodgeAreaAt(origin);
 if(footprint.some(p=>getTile(base,p.x,p.z)?.terrain!=='grass'||!lowBank(p)||occupied.has(key(p)))||
    !lowBank(front)||occupied.has(key(front)))return {code:'occupied'};
 if(!sameBank.has(key(front))||footprint.some(p=>!before.has(key(p))))return {code:'disconnected'};
 const blocked=new Set(footprint.map(key));
 const walkAfter=(p:Point)=>!blocked.has(key(p))&&can(p);
 const reached=flood([base.spawn],walkAfter,(p,n)=>canStepOnIslandSurface(state,p,n,walkAfter));
 if(!reached.has(key(front))||[...before.keys()].some(id=>!blocked.has(id)&&!reached.has(id)))return {code:'would-block'};
 const lowAfter=(p:Point)=>!blocked.has(key(p))&&lowBank(p);
 const approach=flood(entrances,lowAfter,(p,n)=>canStepOnIslandSurface(state,p,n,lowAfter));
 if(!approach.has(key(front)))return {code:'would-block'};
 const hallRoute:Point[]=[];
 for(let p:Point|null=front;p;p=approach.get(key(p))??null)hallRoute.push(p);
 hallRoute.reverse();
 return {code:'placeable',plan:{origin,facing:'south',center:{x:origin.x+1,y:0,z:origin.z+.5},footprint,front,hallRoute}};
}

/** Caller supplies an already parsed island slot. Only the candidate origin is untrusted.
 * A future runtime must persist an explicit, immutable accepted origin, not recompute it
 * on resume. Missing/corrupt/conflicting legacy placements should keep the hall preview,
 * never move the player, delete edits or choose a new lot silently. Before integration,
 * reserve that origin/front in future edits, pickups and rendering/traversal, and recheck
 * this exact plan against the latest slot in the save transaction. */
export function assessIslandLodgePlacement(state:IslandState,rawOrigin:unknown):IslandLodgeSurvey{
 if(state.bambooExpedition.active)return {code:'away'};
 const origin=readOrigin(rawOrigin);if(!origin)return {code:'invalid-origin'};
 const ctx=makeContext(state);return ctx?assess(ctx,origin):{code:'invalid-island'};
}
/** Read-only deterministic survey: no world/save edits, no occupancy clearing or fallback teleport. */
export function planIslandLodgePlacement(state:IslandState):IslandLodgeSurvey{
 if(state.bambooExpedition.active)return {code:'away'};
 const ctx=makeContext(state);if(!ctx)return {code:'invalid-island'};
 const origins=ctx.base.tiles.filter(p=>p.terrain==='grass'&&p.x+WIDTH<=ctx.base.width&&p.z+DEPTH<ctx.base.height)
  .map(({x,z})=>({x,z})).sort((a,b)=>distance({x:a.x+1,z:a.z+DEPTH},ctx.hall)-
   distance({x:b.x+1,z:b.z+DEPTH},ctx.hall)||a.z-b.z||a.x-b.x);
 for(const p of origins){const out=assess(ctx,p);if(out.code==='placeable')return out;}
 return {code:'no-site'};
}

export function findIslandLodgeMoveSites(state:IslandState,prior:IslandLodgePlacement):IslandLodgePlacement[]{
 if(state.bambooExpedition.active)return [];
 const ctx=makeContext(state);if(!ctx)return [];
 const old=new Set([...prior.footprint,prior.front].map(key));
 const origins=ctx.base.tiles.filter(p=>p.terrain==='grass'&&p.x+WIDTH<=ctx.base.width&&p.z+DEPTH<ctx.base.height)
  .map(({x,z})=>({x,z})).sort((a,b)=>distance(a,prior.origin)-distance(b,prior.origin)||a.z-b.z||a.x-b.x);
 const choices:IslandLodgePlacement[]=[];
 for(const origin of origins){
  const front={x:origin.x+1,z:origin.z+DEPTH};
  if(old.has(key(front))||Array.from({length:WIDTH*DEPTH},(_,i)=>key({x:origin.x+i%WIDTH,z:origin.z+Math.floor(i/WIDTH)})).some(id=>old.has(id)))continue;
  if(choices.some(p=>distance(p.origin,origin)<4))continue;
  const found=assess(ctx,origin);
  if(found.code==='placeable')choices.push(found.plan);
  if(choices.length===3)break;
 }
 return choices;
}
/** Same survey as construction, except an existing lodge's approach remains
 * usable when the player stands on its exact front tile. Residents route around
 * an already installed lodge; only their soft route reservations are waived.
 * Terrain, other buildings, edits and players inside the footprint still block. */
export function recheckInstalledLodgePlacement(state:IslandState,rawOrigin:unknown):IslandLodgeSurvey{
 if(state.bambooExpedition.active)return {code:'away'};
 const origin=readOrigin(rawOrigin);if(!origin)return {code:'invalid-origin'};
 const ctx=makeContext(state,lodgeAreaAt(origin));
 return ctx?assess(ctx,origin):{code:'invalid-island'};
}
