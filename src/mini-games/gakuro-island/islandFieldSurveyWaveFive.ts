import {canStepIslandSurface,getResidents,getTile,INVENTORY_LIMIT,type IslandPoint,type IslandState} from './engine';
import {DISH_BATCHES,DISH_CATALOG,type DishId} from './farmCatalog';
import {getIslandTraversal,islandBridges,MAX_ISLAND_BRIDGES} from './islandBridgeTopology';
import {ENERGY_PER_ACTION,ENERGY_PER_ANSWER,readIslandEnergy,refillIslandEnergy} from './islandEnergy';
import {ISLAND_MISSIONS,ISLAND_MISSION_IDS,parseIslandMissionLedger} from './islandLearningMissionRules';
import {isIslandPondTile} from './islandPondTopology';
import {isIslandChannelTile} from './islandChannel';
import {isPathStyle} from './islandPathCatalog';

const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const adjacent=[['north',0,-1],['east',1,0],['south',0,1],['west',-1,0]] as const;
export function readStepSampler(state:IslandState){
 const world=getIslandTraversal(state);
 const read=(p:IslandPoint)=>{
  const tile=getTile(world,p.x,p.z),style=state.customPaths[p.x+','+p.z];
  return {terrain:!tile?'edge' as const:isIslandPondTile(state,p)?'pond' as const:isIslandChannelTile(state,p)?'channel' as const:tile.terrain,
   style:isPathStyle(style)?style:null};
 };
 return {here:read(state.position),neighbors:adjacent.map(([side,dx,dz])=>{
  const point={x:state.position.x+dx,z:state.position.z+dz};
  return {side,...read(point),canStep:canStepIslandSurface(state,state.position,point)};
 })};
}
export function readBridgeLedger(state:IslandState){
 const spans=islandBridges(state).map(span=>{
  const points=[span.start,...span.water,span.end];
  return {id:span.id,start:span.start,end:span.end,deckTiles:span.water.length,
   nearest:Math.min(...points.map(p=>distance(state.position,p))),
   open:points.slice(1).every((p,i)=>canStepIslandSurface(state,points[i],p)&&canStepIslandSurface(state,p,points[i]))};
 }).sort((a,b)=>a.nearest-b.nearest||a.id.localeCompare(b.id));
 return {spans,limit:MAX_ISLAND_BRIDGES};
}
export function readEnergyBeads(state:Pick<IslandState,'energy'>){
 const energy=readIslandEnergy(state.energy),afterAnswer=refillIslandEnergy({energy}).energy;
 return {energy,actions:Math.floor(energy/ENERGY_PER_ACTION),perAction:ENERGY_PER_ACTION,perAnswer:ENERGY_PER_ANSWER,
  nextGain:afterAnswer-energy};
}
export const FIELD_PORTION_DISHES=['tomatoSalad','carrotSoup','watermelonSorbet','tomatoCornSalad','crunchyGardenSalad','strawberryTomatoSalad'] as const satisfies readonly DishId[];
export type FieldPortionDish=typeof FIELD_PORTION_DISHES[number];
export function readPortionScale(state:IslandState,dish:unknown,quantity:unknown){
 const id=FIELD_PORTION_DISHES.find(x=>x===dish)??FIELD_PORTION_DISHES[0];
 const servings=DISH_BATCHES.find(n=>n===quantity)??DISH_BATCHES[0];
 const rows=DISH_CATALOG[id].ingredients.map(([ingredient,unit])=>{
  const needed=unit*servings,held=state.inventory[ingredient];
  return {ingredient,needed,held,missing:Math.max(0,needed-held)};
 });
 return {id,servings,rows,room:INVENTORY_LIMIT-state.inventory[id],made:state.recipeJournal?.made.includes(id)??false};
}
export function readResidentClicker(state:IslandState){
 const enrolled=getResidents(state);
 const nearby=enrolled.map(({id,name,x,z})=>({id,name,steps:distance(state.position,{x,z})}))
  .filter(row=>row.steps<=5).sort((a,b)=>a.steps-b.steps||a.id.localeCompare(b.id));
 return {total:enrolled.length,nearby};
}
const subjects=['math','language','science','social','english'] as const;
export function readMissionStamps(state:Pick<IslandState,'learningMissions'>){
 const ledger=parseIslandMissionLedger(state.learningMissions),completed=new Set(ledger?.completed??[]);
 return subjects.map(subject=>{
  const ids=ISLAND_MISSION_IDS.filter(id=>ISLAND_MISSIONS[id].subject===subject);
  return {subject,total:ids.length,completed:ids.filter(id=>completed.has(id)).length,next:ids.find(id=>!completed.has(id))??null};
 });
}
