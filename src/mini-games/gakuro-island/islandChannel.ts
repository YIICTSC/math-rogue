import {canWalk,getTile,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {ENERGY_PER_ACTION} from './islandEnergy';
import {normalizeIslandWaterfall,sameWaterfallPoint} from './islandWaterfall';
import {fossilSites} from './fossils';
import {getIslandSeasonalPickups} from './islandSeasonalPickups';
import {canStepOnIslandSurface,rampLandings} from './islandHighlandRamp';
import {getIslandPondTraversal,islandTerrainReservations} from './islandPondTopology';
import {recheckInstalledLodgePlacement} from './islandLodgePlacement';

export const MAX_CHANNEL_LENGTH=5;
const key=(p:IslandPoint)=>p.x+','+p.z;
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const around=(p:IslandPoint)=>[{x:p.x,z:p.z-1},{x:p.x+1,z:p.z},{x:p.x,z:p.z+1},{x:p.x-1,z:p.z}];
const point=(p:unknown):p is IslandPoint=>!!p&&typeof p==='object'&&Number.isSafeInteger((p as IslandPoint).x)&&Number.isSafeInteger((p as IslandPoint).z);
export const isIslandChannelTile=(s:Pick<IslandState,'customChannel'>,p:IslandPoint)=>s.customChannel?.some(c=>same(c,p))??false;
export const isNearIslandChannel=(s:Pick<IslandState,'customChannel'>,p:IslandPoint)=>s.customChannel?.some(c=>
 Math.max(Math.abs(c.x-p.x),Math.abs(c.z-p.z))<=1)??false;
type ChannelError='invalid'|'occupied'|'near-water'|'would-block'|'too-far'|'need-energy'|'energy-full'|'away'|'history-conflict'|'empty'|'remove-fall-first';
export type ChannelResult={state:IslandState;code:ChannelError|'dug'|'filled'|'undone'|'redone'|'fall-built'|'fall-removed'};
type ChannelAction='dig'|'fill';
export type WaterfallAction='fall-build'|'fall-remove';
export const WATERFALL_ENERGY=2*ENERGY_PER_ACTION;
const canonical=(cells:readonly IslandPoint[])=>{
 const arr=cells.map(({x,z})=>Object.freeze({x,z}));
 if(arr[0].z>arr.at(-1)!.z||arr[0].z===arr.at(-1)!.z&&arr[0].x>arr.at(-1)!.x)arr.reverse();
 return Object.freeze(arr);
};
function parseChannel(raw:unknown):readonly IslandPoint[]|undefined {
 if(!Array.isArray(raw)||raw.length<2||raw.length>MAX_CHANNEL_LENGTH||!Array.from(raw).every(point)||new Set(raw.map(key)).size!==raw.length)return;
 if(raw.some((p,i)=>i>0&&distance(p,raw[i-1])!==1||raw.some((q,j)=>Math.abs(j-i)>1&&distance(p,q)===1)))return;
 return canonical(raw);
}

/** Evaluate with the actual elevation edge rules and fixture collision. */
function reachable(state:IslandState,world:IslandWorld,fixtures:ReadonlySet<string>,cuts:ReadonlySet<string>){
 const start=world.spawn,walk=(p:IslandPoint)=>!fixtures.has(key(p))&&!cuts.has(key(p))&&canWalk(world,p);
 const seen=new Set<string>();if(!walk(start))return seen;
 const queue=[start];seen.add(key(start));
 for(let i=0;i<queue.length;i++)for(const p of around(queue[i])){
  const id=key(p);if(!seen.has(id)&&canStepOnIslandSurface(state,queue[i],p,walk)){seen.add(id);queue.push(p);}
 }
 return seen;
}

function survey(state:IslandState,cells:readonly IslandPoint[]):ChannelError|undefined{
 const reserved:IslandPoint[]=[...(state.outdoorFixtures??[])];
 const highEdges=[...(state.raisedTerrain??[])];
 if(state.highlandRamp){
  const {low,high}=rampLandings(state.highlandRamp);reserved.push(low,high);highEdges.push(state.highlandRamp);
 }
 // Match the existing no-water frontage for elevated ground. A green preview
 // must never cause the writer to silently reject or hide the existing cliff.
 for(const high of highEdges)for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)reserved.push({x:high.x+dx,z:high.z+dz});
 // Block the permanent lodge footprint and its approaches, without running the
 // dependent lodge route planner as part of save decoding.
 const lodge=state.lodgeConstruction?.origin;
 if(lodge)for(let dz=-1;dz<=2;dz++)for(let dx=-1;dx<=3;dx++)reserved.push({x:lodge.x+dx,z:lodge.z+dz});
 const ctx=islandTerrainReservations(state,reserved);
 if(!ctx)return 'invalid';
 const world=getIslandPondTraversal(state,state.customPonds);
 const cuts=new Set(cells.map(key)),fixtures=new Set((state.outdoorFixtures??[]).map(key));
 for(const p of cells){
  if(getTile(ctx.base,p.x,p.z)?.terrain!=='grass')return 'invalid';
  if(ctx.occupied.has(key(p))||same(p,state.position))return 'occupied';
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   const neighbor=getTile(world,p.x+dx,p.z+dz);
   if(!neighbor||neighbor.terrain==='river'||neighbor.terrain==='sea'||neighbor.terrain==='bridge')return 'near-water';
  }
 }
 const before=reachable(state,world,fixtures,new Set()),after=reachable(state,world,fixtures,cuts);
 if(!after.has(key(state.position))||cells.some(p=>!before.has(key(p)))||[...before].some(id=>!cuts.has(id)&&!after.has(id)))return 'would-block';
 if(lodge&&!state.bambooExpedition.active){
  // General land connectivity does not imply a valid low-bank lodge route.
  // Preserve an installed site even for a hostile/out-of-date saved channel.
  const without={...state,customChannel:undefined};
  if(recheckInstalledLodgePlacement(without,lodge).code==='placeable'&&
    recheckInstalledLodgePlacement({...without,customChannel:cells},lodge).code!=='placeable')return 'would-block';
 }
}
export function normalizeIslandChannel(state:IslandState,raw:unknown){
 const cells=parseChannel(raw);
 if(cells&&!survey(state,cells))return cells;
}
export function wouldPreserveIslandChannel(state:IslandState){
 return state.customChannel===undefined||!!normalizeIslandChannel(state,state.customChannel);
}

/** Only the visual/physical overlay sees artificial river proxies. It is not a
 * source for bridge surveying, fish pools, spawn generation or natural records. */
export function projectIslandChannel(world:IslandWorld,cells:readonly IslandPoint[]|undefined):IslandWorld{
 if(!cells?.length)return world;
 const keys=new Set(cells.map(key));
 return Object.freeze({...world,tiles:Object.freeze(world.tiles.map(t=>keys.has(key(t))&&t.terrain==='grass'
  ?Object.freeze({...t,terrain:'river' as const}):t))});
}

function stage(state:IslandState,raw:unknown,action:ChannelAction):ChannelResult{
 const reject=(code:ChannelError):ChannelResult=>({state,code});
 if(state.bambooExpedition.active)return reject('away');
 const cells=parseChannel(raw);if(!cells)return reject('invalid');
 if(!cells.some(p=>distance(p,state.position)===1))return reject('too-far');
 if(action==='fill'){
  if(state.customWaterfall)return reject('remove-fall-first');
  if(!state.customChannel||state.customChannel.length!==cells.length||state.customChannel.some((p,i)=>!same(p,cells[i])))return reject('history-conflict');
  const {customChannel:_,...next}=state;return {code:'filled',state:next};
 }
 if(state.customChannel)return reject('history-conflict');
 const issue=survey(state,cells);if(issue)return reject(issue);
 if([...fossilSites(state),...getIslandSeasonalPickups(state)].some(site=>cells.some(cell=>same(cell,site))))return reject('occupied');
 return {code:'dug',state:{...state,customChannel:cells}};
}

type ChannelHistory=Readonly<{owner?:Pick<IslandState,'seed'|'mode'|'createdAt'>;past:readonly ChannelEntry[];future:readonly ChannelEntry[]}>;
type ChannelEntry=Readonly<{cells:readonly IslandPoint[];action:ChannelAction}>|
 Readonly<{cells:readonly IslandPoint[];action:WaterfallAction;end:IslandPoint}>;
const sameChannel=(actual:readonly IslandPoint[]|undefined,expected:readonly IslandPoint[])=>!!actual&&
 actual.length===expected.length&&actual.every((p,i)=>same(p,expected[i]));
function stageWaterfall(state:IslandState,end:IslandPoint,action:WaterfallAction):ChannelResult{
 const reject=(code:ChannelError):ChannelResult=>({state,code});
 if(state.bambooExpedition.active)return reject('away');
 const safe=normalizeIslandWaterfall(state.customChannel,end);
 if(!safe)return reject('invalid');
 if(distance(safe,state.position)!==1)return reject('too-far');
 if(action==='fall-remove'){
  if(!sameWaterfallPoint(state.customWaterfall,safe))return reject('history-conflict');
  const {customWaterfall:_,...next}=state;return {state:next,code:'fall-removed'};
 }
 if(state.customWaterfall)return reject('history-conflict');
 return {state:{...state,customWaterfall:safe},code:'fall-built'};
}
function paid(state:IslandState,candidate:ChannelResult,cost:number):ChannelResult{
 if(candidate.state===state)return candidate;
 const energy=state.energy-cost;
 if(!Number.isSafeInteger(state.energy)||!Number.isSafeInteger(energy)||energy<0)return {state,code:'need-energy'};
 return {...candidate,state:{...candidate.state,energy}};
}
export function waterfallPreview(state:IslandState,end:IslandPoint,action:WaterfallAction){
 return paid(state,stageWaterfall(state,end,action),WATERFALL_ENERGY);
}
export const createChannelHistory=():ChannelHistory=>({past:[],future:[]});
const owns=(s:IslandState,h:ChannelHistory)=>!h.owner||s.seed===h.owner.seed&&s.mode===h.owner.mode&&s.createdAt===h.owner.createdAt;
export function channelCost(length:number){return length*ENERGY_PER_ACTION;}
export function channelPreview(state:IslandState,cells:readonly IslandPoint[],action:ChannelAction):ChannelResult{
 return paid(state,stage(state,cells,action),channelCost(cells.length));
}
export function recordChannelEdit(state:IslandState,history:ChannelHistory,cells:readonly IslandPoint[],action:ChannelAction){
 if(!owns(state,history))return {state,history,code:'history-conflict' as const};
 const next=channelPreview(state,cells,action);
 if(next.state===state)return {...next,history};
 return pushChannelHistory(state,next,history,{cells:parseChannel(cells)!,action});
}
function pushChannelHistory(state:IslandState,next:ChannelResult,history:ChannelHistory,entry:ChannelEntry){
 const owner=history.owner??{seed:state.seed,mode:state.mode,createdAt:state.createdAt};
 return {...next,history:{owner,past:[...history.past,entry].slice(-20),future:[]}};
}
export function recordWaterfallEdit(state:IslandState,history:ChannelHistory,end:IslandPoint,action:WaterfallAction){
 if(!owns(state,history))return {state,history,code:'history-conflict' as const};
 const next=waterfallPreview(state,end,action);
 if(next.state===state)return {...next,history};
 return pushChannelHistory(state,next,history,{cells:state.customChannel!,end:{x:end.x,z:end.z},action});
}
export function replayChannelEdit(state:IslandState,history:ChannelHistory,direction:'undo'|'redo'){
 if(!owns(state,history))return {state,history,code:'history-conflict' as const};
 const undo=direction==='undo',entry=(undo?history.past:history.future).at(-1);
 if(!entry)return {state,history,code:'empty' as const};
 if('end' in entry&&!sameChannel(state.customChannel,entry.cells))return {state,history,code:'history-conflict' as const};
 const candidate='end' in entry?
  stageWaterfall(state,entry.end,undo?(entry.action==='fall-build'?'fall-remove':'fall-build'):entry.action):
  stage(state,entry.cells,undo?(entry.action==='dig'?'fill':'dig'):entry.action);
 if(candidate.state===state)return {...candidate,history};
 const energy=state.energy+(undo?1:-1)*('end' in entry?WATERFALL_ENERGY:channelCost(entry.cells.length));
 if(!Number.isSafeInteger(state.energy)||!Number.isSafeInteger(energy)||energy<0)return {state,history,code:energy<0?'need-energy' as const:'energy-full' as const};
 return {state:{...candidate.state,energy},code:undo?'undone' as const:'redone' as const,history:{owner:history.owner,
  past:undo?history.past.slice(0,-1):[...history.past,entry],future:undo?[...history.future,entry]:history.future.slice(0,-1)}};
}
