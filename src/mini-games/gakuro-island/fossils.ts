import {isIslandChannelTile} from './islandChannel';
import {isIslandHighlandRampAccess} from './islandHighlandRamp';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {canWalk,getConditions,getIslandForState,islandHomeReservedCells,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {FOSSIL_IDS,FOSSIL_WAVE_TEN_IDS,FOSSIL_WAVE_ELEVEN_IDS,FOSSIL_WAVE_TWELVE_IDS,FOSSIL_WAVE_THIRTEEN_IDS,FOSSIL_WAVE_FOURTEEN_IDS,FOSSIL_WAVE_FIFTEEN_IDS,FOSSIL_WAVE_SIXTEEN_IDS,UNASSESSED_FOSSIL,type FossilId} from './fossilCatalog';
import {farmPlots} from './farm';
import {isIslandOutdoorOccupied} from './islandOutdoorTopology';
import {isIslandPondTile} from './islandPondTopology';
import {islandLodgeResourceReservation} from './islandLodgeRuntimeSafety';

export const FOSSILS_PER_DAY=3;
export interface FossilSite extends IslandPoint {id:string;available:boolean}
type DigResult={state:IslandState;code:'need-shovel'|'too-far'|'already-dug'|'full'|'dug';site?:FossilSite};
type IdentifyResult={state:IslandState;code:'need-hall'|'no-fossil'|'full'|'identified';fossil?:FossilId};

const legacyFossilIds=FOSSIL_IDS.filter(id=>![...FOSSIL_WAVE_TEN_IDS,...FOSSIL_WAVE_ELEVEN_IDS,...FOSSIL_WAVE_TWELVE_IDS,...FOSSIL_WAVE_THIRTEEN_IDS,...FOSSIL_WAVE_FOURTEEN_IDS,...FOSSIL_WAVE_FIFTEEN_IDS,...FOSSIL_WAVE_SIXTEEN_IDS].some(n=>id===n));
const directions=[[0,-1],[1,0],[0,1],[-1,0]] as const;
const key=(a:IslandPoint)=>a.x+','+a.z;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
function hash(text:string) {
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  h=Math.imul(h^(h>>>16),0x85ebca6b);
  return (h^(h>>>13))>>>0;
}
const candidatesByWorld=new WeakMap<IslandWorld,IslandPoint[]>();
function candidates(world:IslandWorld) {
  const cached=candidatesByWorld.get(world);
  if(cached)return cached;
  const reach=new Set([key(world.spawn)]),queue=[world.spawn];
  for(let i=0;i<queue.length;i++)for(const [dx,dz] of directions){
    const p={x:queue[i].x+dx,z:queue[i].z+dz};
    if(!reach.has(key(p))&&canWalk(world,p)){reach.add(key(p));queue.push(p);}
  }
  const occupied=new Set([...world.entities,...(world.homeSite?islandHomeReservedCells(world):[])].map(key));
  const result=world.tiles.filter(t=>(t.terrain==='grass'||t.terrain==='sand')&&reach.has(key(t))&&!occupied.has(key(t)));
  candidatesByWorld.set(world,result);return result;
}
const dailyDesign=new WeakMap<IslandWorld,{day:number;ponds:IslandState['customPonds'];channel:IslandState['customChannel'];outdoor:IslandState['outdoorFixtures'];highlands:IslandState['raisedTerrain'];ramp:IslandState['highlandRamp'];spots:readonly IslandPoint[]}>();
function dailySpots(state:IslandState,day:number) {
  const world=getIslandForState(state),cached=dailyDesign.get(world);
  if(cached?.day===day&&cached.ponds===state.customPonds&&cached.channel===state.customChannel&&cached.outdoor===state.outdoorFixtures&&cached.highlands===state.raisedTerrain&&cached.ramp===state.highlandRamp)return cached.spots;
  const farmland=new Set(farmPlots(state).map(key));
  const rank=candidates(world).filter(p=>!farmland.has(key(p))&&!isIslandPondTile(state,p)&&!isIslandChannelTile(state,p)&&!isIslandOutdoorOccupied(state,p)&&!isIslandHighlandTile(state,p)&&!isIslandHighlandRampAccess(state,p)).map(p=>({p,rank:hash(state.seed+':dig:'+day+':'+key(p))})).sort((a,b)=>a.rank-b.rank);
  const spots:IslandPoint[]=[];
  for(const {p} of rank){
    if(spots.every(other=>distance(other,p)>=4))spots.push(p);
    if(spots.length===FOSSILS_PER_DAY)break;
  }
  for(const {p} of rank){
    if(spots.length===FOSSILS_PER_DAY)break;
    if(!spots.includes(p))spots.push(p);
  }
  dailyDesign.set(world,{day,ponds:state.customPonds,channel:state.customChannel,outdoor:state.outdoorFixtures,highlands:state.raisedTerrain,ramp:state.highlandRamp,spots});return spots;
}
export function fossilSites(state:IslandState,cottages:readonly IslandPoint[]=[]):FossilSite[] {
  const {day}=getConditions(state);
  const dateMovedBack=Object.values(state.fossilDays).some(value=>value>day);
  let remaining=Math.max(0,FOSSILS_PER_DAY-Object.values(state.fossilDays).filter(value=>value===day).length);
  const reserved=islandLodgeResourceReservation(state);
  // Apply after allocation/spacing, without promoting a different tile into today's dig sites.
  return dailySpots(state,day).map(p=>{
    const id=key(p),available=!dateMovedBack&&remaining>0&&state.fossilDays[id]!==day;
    if(available)remaining--;
    return {x:p.x,z:p.z,id,available};
  }).filter(p=>!reserved(p)&&!cottages.some(c=>c.x===p.x&&c.z===p.z));
}
export function digFossil(state:IslandState,id?:string,cottages:readonly IslandPoint[]=[]):DigResult {
  if(!state.inventory.shovel)return {state,code:'need-shovel'};
  const nearby=fossilSites(state,cottages).filter(site=>distance(state.position,site)<=1);
  const site=id!==undefined?nearby.find(site=>site.id===id):nearby.find(site=>site.available)??nearby[0];
  if(!site)return {state,code:'too-far'};
  if(!site.available)return {state,code:'already-dug',site};
  if(state.inventory[UNASSESSED_FOSSIL]>=999)return {state,code:'full',site};
  const {day}=getConditions(state);
  const castKey=state.seed+':fossil:'+day+':'+site.id;
  // Preserve the legacy choice for most uncollected sites, without remapping saved queues.
  const pool=hash(castKey+':layer')%7===0?FOSSIL_WAVE_TEN_IDS:
    hash(castKey+':stratum-eleven')%8===0?FOSSIL_WAVE_ELEVEN_IDS:
    hash(castKey+':stratum-twelve')%9===0?FOSSIL_WAVE_TWELVE_IDS:
    hash(castKey+':stratum-thirteen')%9===0?FOSSIL_WAVE_THIRTEEN_IDS:
    hash(castKey+':stratum-fourteen')%10===0?FOSSIL_WAVE_FOURTEEN_IDS:
    hash(castKey+':stratum-fifteen')%10===0?FOSSIL_WAVE_FIFTEEN_IDS:
    hash(castKey+':stratum-sixteen')%8===0?FOSSIL_WAVE_SIXTEEN_IDS:legacyFossilIds;
  const fossil=pool[hash(castKey)%pool.length];
  const fossilDays=Object.fromEntries(Object.entries(state.fossilDays).filter(([,value])=>value===day));
  return {state:{...state,inventory:{...state.inventory,[UNASSESSED_FOSSIL]:state.inventory[UNASSESSED_FOSSIL]+1},
    fossilQueue:[...state.fossilQueue,fossil],fossilDays:{...fossilDays,[site.id]:day}},code:'dug',site};
}
export function identifyFossil(state:IslandState):IdentifyResult {
  const hall=getIslandForState(state).entities.find(entity=>entity.id==='hall');
  if(!hall||distance(state.position,hall)>1)return {state,code:'need-hall'};
  const [fossil,...fossilQueue]=state.fossilQueue;
  if(!fossil||!state.inventory[UNASSESSED_FOSSIL])return {state,code:'no-fossil'};
  if(state.inventory[fossil]>=999)return {state,code:'full'};
  return {state:{...state,inventory:{...state.inventory,[UNASSESSED_FOSSIL]:state.inventory[UNASSESSED_FOSSIL]-1,
    [fossil]:state.inventory[fossil]+1},fossilQueue,
    fossilLog:{...state.fossilLog,[fossil]:Math.min(999999,(state.fossilLog[fossil]??0)+1)}},code:'identified',fossil};
}
