import {canWalk,getConditions,getIslandForState,getTile,type IslandConditions,type IslandMode,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {SEA_CATALOG,SEA_IDS,isSeaWave9,isSeaWave10,isSeaWave11,type SeaId} from './seaCatalog';

const COAST_RANGE=5, SEARCH_MS=480;
export const DIVE_SURFACE_MS=3700;
const directions=[[0,-1],[1,0],[0,1],[-1,0]] as const;
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
const key=(a:IslandPoint)=>a.x+','+a.z;
export interface DiveSession {
  seed:string; mode:IslandMode; shore:IslandPoint; position:IslandPoint;
  submergedAt:number | null;
}
export interface SeaSpot extends IslandPoint {id:string; available:boolean; collection?:'wave11'}
export type DiveCode='lost'|'surface'|'searching'|'surfaced'|'empty'|'collected-today'|'full'|'collected';
export type DiveResult={state:IslandState;dive:DiveSession;code:DiveCode;catch?:SeaId};

function hash(text:string) {
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  h=Math.imul(h^(h>>>16),0x85ebca6b);
  return (h^(h>>>13))>>>0;
}
export function seaSpecies({hour,season}:IslandConditions):SeaId[] {
  const day=hour>=6&&hour<18,warm=season==='spring'||season==='summer';
  return SEA_IDS.filter(id=>{
    switch(SEA_CATALOG[id].rule){
      case 'always':return true;
      case 'warm':return season==='spring'||season==='summer';
      case 'cold':return season==='autumn'||season==='winter';
      case 'day':return hour>=6&&hour<18;
      case 'night':return !day;
      case 'warm-day':return warm&&day;
      case 'warm-night':return warm&&!day;
      case 'cold-day':return !warm&&day;
      case 'cold-night':return !warm&&!day;
    }
  });
}
const regions=new WeakMap<IslandWorld,Map<string,Map<string,IslandPoint>>>();
function waterRegion(world:IslandWorld,shore:IslandPoint) {
  let coasts=regions.get(world);
  if(!coasts)regions.set(world,coasts=new Map());
  const anchor=key(shore),cached=coasts.get(anchor);
  if(cached)return cached;
  const region=new Map<string,IslandPoint>();
  // Choose one actual entrance. Separate pools touching different sides of
  // a shore tile must not be connected through the land tile.
  const entry=directions.map(([dx,dz])=>getTile(world,shore.x+dx,shore.z+dz)).find(tile=>tile?.terrain==='sea');
  const queue=entry?[{x:entry.x,z:entry.z,step:1}]:[];
  if(entry)region.set(key(entry),{x:entry.x,z:entry.z});
  for(let i=0;i<queue.length;i++){
    const {x,z,step}=queue[i];
    if(step>=COAST_RANGE)continue;
    for(const [dx,dz] of directions){
      const tile=getTile(world,x+dx,z+dz);
      if(tile?.terrain!=='sea'||region.has(key(tile)))continue;
      const next={x:tile.x,z:tile.z};
      region.set(key(next),next);queue.push({...next,step:step+1});
    }
  }
  coasts.set(anchor,region);return region;
}
function checkedRegion(state:IslandState,dive:DiveSession) {
  if(state.seed!==dive.seed||state.mode!==dive.mode||!same(state.position,dive.shore))return;
  const world=getIslandForState(state);
  if(!canWalk(world,dive.shore))return;
  const region=waterRegion(world,dive.shore);
  return region.has(key(dive.position))?region:undefined;
}
export function beginDive(state:IslandState):DiveSession|null {
  const world=getIslandForState(state);
  if(!canWalk(world,state.position))return null;
  const shore={...state.position},first=waterRegion(world,shore).values().next().value;
  return first?{seed:state.seed,mode:state.mode,shore,position:{...first},submergedAt:null}:null;
}

function hasSeaSpot(seed:string,id:string) {
  return hash(seed+':seabed:'+id)%100<38;
}
export function seaSpots(state:IslandState,dive:DiveSession):SeaSpot[] {
  const region=checkedRegion(state,dive),{day}=getConditions(state);
  if(!region)return [];
  const spots:SeaSpot[]=[];
  for(const [id,point] of region)if(hasSeaSpot(state.seed,id)){
    spots.push({...point,id,available:(state.seaDays[id]??0)<day});
  }
  // Tiny estuaries can have only a cell or two inside the valid radius.
  if(!spots.length) {
    const first=region.values().next().value;
    if(first){const id=key(first);spots.push({...first,id,available:(state.seaDays[id]??0)<day});}
  }
  // Extend only formerly empty points. Legacy bubbles (including the tiny
  // estuary fallback), their order and deterministic catches are untouched.
  const existing=new Set(spots.map(p=>p.id));
  for(const [id,point] of region){
    if(!existing.has(id)&&hash(state.seed+':seabed:detail:'+id)%100<16){
      spots.push({...point,id,available:(state.seaDays[id]??0)<day,collection:'wave11'});
    }
  }
  return spots;
}

export function canSwimAt(state:IslandState,dive:DiveSession,tile:IslandPoint):boolean {
  return checkedRegion(state,dive)?.has(key(tile))??false;
}
export function moveDive(state:IslandState,dive:DiveSession,dx:number,dz:number):DiveSession {
  if(!Number.isFinite(dx)||!Number.isFinite(dz)||(!dx&&!dz)||dive.submergedAt!==null)return dive;
  const target={x:dive.position.x+(Math.abs(dx)>=Math.abs(dz)?Math.sign(dx):0),
    z:dive.position.z+(Math.abs(dz)>Math.abs(dx)?Math.sign(dz):0)};
  return checkedRegion(state,dive)?.has(key(target))?{...dive,position:target}:dive;
}
export function submergeDive(state:IslandState,dive:DiveSession,now:number):DiveSession {
  if(!Number.isFinite(now)||dive.submergedAt!==null||!checkedRegion(state,dive))return dive;
  return {...dive,submergedAt:now};
}
export function surfaceDive(dive:DiveSession):DiveSession {
  return dive.submergedAt===null?dive:{...dive,submergedAt:null};
}
export function tickDive(dive:DiveSession,now:number):DiveSession {
  return dive.submergedAt!==null&&Number.isFinite(now)&&now-dive.submergedAt>=DIVE_SURFACE_MS?surfaceDive(dive):dive;
}
export function finishDive(state:IslandState,_dive:DiveSession):IslandState {
  // Swimming coordinates never replace the persisted land position.
  return state;
}
export function collectDive(state:IslandState,dive:DiveSession,now:number):DiveResult {
  if(!Number.isFinite(now)||!checkedRegion(state,dive))return {state,dive:surfaceDive(dive),code:'lost'};
  if(dive.submergedAt===null)return {state,dive,code:'surface'};
  const elapsed=now-dive.submergedAt;
  if(elapsed>=DIVE_SURFACE_MS)return {state,dive:surfaceDive(dive),code:'surfaced'};
  if(elapsed<SEARCH_MS)return {state,dive,code:'searching'};
  const id=key(dive.position),spot=seaSpots(state,dive).find(p=>p.id===id);
  if(!spot)return {state,dive,code:'empty'};
  if(!spot.available)return {state,dive:surfaceDive(dive),code:'collected-today'};
  const conditions=getConditions(state),pool=seaSpecies(conditions);
  const roll=state.seed+':sea:'+id+':'+conditions.day+':'+Math.floor(conditions.hour/6);
  // Original tide, hit spots and both old rolls remain intact unless the
  // separate next-wave channel opens on this spot. Empty pools fall back.
  const next=pool.filter(isSeaWave10);
  const reef=next.length>0&&hash(roll+':reef-window')%100<11;
  const previous=pool.filter(id=>!isSeaWave9(id)&&!isSeaWave10(id)&&!isSeaWave11(id)),added=pool.filter(isSeaWave9);
  // Independent channel: keep the original order, eligibility and exact result
  // on the other 87% of legacy-channel spots instead of remapping all catches.
  const bonus=added.length>0&&hash(roll+':new-shoal')%100<13;
  const detail=spot.collection==='wave11'?pool.filter(isSeaWave11):[];
  const caught=detail.length?detail[hash(roll+':seabed-detail')%detail.length]:reef?next[hash(roll+':reef-specimen')%next.length]:bonus?added[hash(roll+':new-specimen')%added.length]:previous[hash(roll)%previous.length];
  if(state.inventory[caught]>=999)return {state,dive:surfaceDive(dive),code:'full'};
  const seaDays=Object.fromEntries(Object.entries(state.seaDays).filter(([,day])=>day>=conditions.day));
  return {state:{...state,inventory:{...state.inventory,[caught]:state.inventory[caught]+1},
    seaDays:{...seaDays,[id]:conditions.day},seaLog:{...state.seaLog,[caught]:Math.min(999999,(state.seaLog[caught]??0)+1)}},
    dive:surfaceDive(dive),code:'collected',catch:caught};
}
