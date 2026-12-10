import {canStepIslandSurface,getConditions,getResidents,isGathered,islandHomeEntrance,type IslandEntity,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {farmPlots} from './farm';
import {CROP_CATALOG} from './farmCatalog';
import {ENERGY_PER_ACTION,ENERGY_PER_ANSWER} from './islandEnergy';
import {islandSurfaceElevation,isIslandHighlandRampAccess} from './islandHighlandRamp';

export type FieldDestination='home'|'hall'|'shop';
export type FieldCardinal='N'|'E'|'S'|'W';
const moves=[['N',0,-1],['E',1,0],['S',0,1],['W',-1,0]] as const;
const taxi=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const key=(p:IslandPoint)=>p.z+':'+p.x;
const next=(p:IslandPoint,dx:number,dz:number)=>({x:p.x+dx,z:p.z+dz});
const near=<T extends IslandPoint>(p:IslandPoint,items:readonly T[],limit:number)=>items.map(value=>({value,steps:taxi(p,value)}))
 .filter(x=>x.steps<=limit).sort((a,b)=>a.steps-b.steps||a.value.z-b.value.z||a.value.x-b.value.x);

/** The same ramp, water and footprint rules as actual outdoor gameplay. No warp or save mutation. */
export function readFieldRoute(state:IslandState,world:IslandWorld,destination:FieldDestination){
 const start=state.position;
 const target=destination==='home'?islandHomeEntrance(world):world.entities.find(e=>e.id===destination);
 if(!target)return null;
 const goals=new Set((destination==='home'?[target]:moves.map(([,dx,dz])=>next(target,dx,dz))).map(key));
 const queue=[start], parents=new Map<string,{at:IslandPoint|null,dir?:FieldCardinal}>([[key(start),{at:null}]]);
 for(let i=0;i<queue.length;i++){
  const p=queue[i];
  if(goals.has(key(p))){
   const path=[p],steps:FieldCardinal[]=[];
   for(let q=parents.get(key(p));q?.at;q=parents.get(key(q.at))){
    path.push(q.at);steps.push(q.dir!);
   }
   path.reverse();steps.reverse();
   const legs:{dir:FieldCardinal;steps:number}[]=[];
   for(const dir of steps){const latest=legs.at(-1);if(latest?.dir===dir)latest.steps++;else legs.push({dir,steps:1});}
   return {path,legs,total:steps.length};
  }
  for(const [dir,dx,dz] of moves){
   const q=next(p,dx,dz),ticket=key(q);
   if(parents.has(ticket)||!canStepIslandSurface(state,p,q))continue;
   parents.set(ticket,{at:p,dir});queue.push(q);
  }
 }
 return null;
}

export function readFieldLevel(state:IslandState){
 const now=islandSurfaceElevation(state,state.position);
 return {now,edges:moves.map(([dir,dx,dz])=>{
  const p=next(state.position,dx,dz);
  return {dir,rise:islandSurfaceElevation(state,p)-now,walk:canStepIslandSurface(state,state.position,p),access:isIslandHighlandRampAccess(state,p)};
 })};
}

const gatherable=(e:IslandEntity):e is IslandEntity&{item:NonNullable<IslandEntity['item']>}=>Boolean(e.item);
export function readFieldLoupe(state:IslandState,world:IslandWorld){
 // Nearby natural sources only. No hint for buried fossils or unspawned future resources.
 return near(state.position,world.entities.filter(gatherable).filter(e=>!isGathered(state,e.id)),5).slice(0,5);
}

export function readFieldCropCalendar(state:IslandState){
 const {day}=getConditions(state);
 const accountingDay=Math.max(day,state.farmDay,state.greenhouse?.day??day);
 return farmPlots(state).filter(plot=>plot.crop).sort((a,b)=>taxi(state.position,a)-taxi(state.position,b)).slice(0,5).map(plot=>{
  const need=plot.crop?CROP_CATALOG[plot.crop].wateringDays:0;
  const remaining=Math.max(0,need-plot.waterings);
  // One watering per island day. An already-watered bed cannot receive another today.
  const first=accountingDay+(state.farmWatered[plot.id]===accountingDay?1:0);
  return {...plot,remaining,harvestIn:remaining?first+remaining-1-day:0};
 });
}

export function readFieldBinoculars(state:IslandState){
 // Read actual placed residents, never mark a distant player or mutate schedule.
 return near(state.position,getResidents(state),6).slice(0,4);
}

export function readFieldAbacus(energy:number,requested:number){
 const actions=Number.isFinite(requested)?Math.max(1,Math.min(50,Math.floor(requested))):1;
 const remaining=Math.max(0,actions*ENERGY_PER_ACTION-energy);
 return {actions,remaining,answers:Math.ceil(remaining/ENERGY_PER_ANSWER)};
}
