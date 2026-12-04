import {canWalk,getConditions,getIslandForState,islandFarmSoil,type IslandPoint,type IslandState} from './engine';
import {CROP_CATALOG,CROP_IDS,DISH_CATALOG,type CropId,type DishId,type FarmPlant} from './farmCatalog';

export type FarmStage='empty'|'planted'|'sprout'|'ripe';
export interface FarmPlot extends IslandPoint {
  id:string; stage:FarmStage; crop?:CropId; waterings:number; wet:boolean; wateredToday:boolean;
}
export type FarmCode='starter'|'bought'|'sown'|'watered'|'harvested'|'cooked'|
  'need-hall'|'need-shop'|'already-starter'|'unknown-crop'|'not-enough-coins'|'full'|'too-far'|'occupied'|'no-seed'|
  'empty'|'need-watering-can'|'already-watered'|'clock-rollback'|'ripe'|'not-ripe'|'unknown-dish'|'no-produce';
type FarmResult={state:IslandState;code:FarmCode;crop?:CropId;dish?:DishId};

const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const cropId=(crop:string):crop is CropId=>Object.hasOwn(CROP_CATALOG,crop);
const dayOf=(state:IslandState)=>getConditions(state).day;
const response=(state:IslandState,code:FarmCode,crop?:CropId):FarmResult=>crop?{state,code,crop}:{state,code};
const stage=(plant:FarmPlant):FarmStage=>plant.waterings>=CROP_CATALOG[plant.crop].wateringDays?'ripe':plant.waterings?'sprout':'planted';

export function farmPlots(state:IslandState):FarmPlot[] {
  const day=dayOf(state);
  return islandFarmSoil(getIslandForState(state)).map(plot=>{
    const plant=state.farmPlants[plot.id],wet=state.farmWatered[plot.id]===day;
    return {...plot,crop:plant?.crop,stage:plant?stage(plant):'empty',waterings:plant?.waterings??0,wet,wateredToday:wet};
  });
}
function nearBuilding(state:IslandState,building:'hall'|'shop') {
  const world=getIslandForState(state);
  return canWalk(world,state.position)&&world.entities.some(entity=>entity.id===building&&distance(entity,state.position)<=1);
}
function nearPlot(state:IslandState,plotId:string) {
  const world=getIslandForState(state);
  return canWalk(world,state.position)&&islandFarmSoil(world).some(plot=>plot.id===plotId&&distance(plot,state.position)<=1);
}
export function claimFarmStarter(state:IslandState):FarmResult {
  if(!nearBuilding(state,'hall'))return response(state,'need-hall');
  if(state.farmStarterClaimed)return response(state,'already-starter');
  const day=dayOf(state);
  if(day<state.farmDay)return response(state,'clock-rollback');
  const inventory={...state.inventory};
  if(CROP_IDS.some(id=>inventory[CROP_CATALOG[id].seedItem]>=999))return response(state,'full');
  for(const id of CROP_IDS)inventory[CROP_CATALOG[id].seedItem]++;
  return response({...state,inventory,farmDay:day,farmStarterClaimed:true},'starter');
}
export function buyCropSeed(state:IslandState,crop:string):FarmResult {
  if(!nearBuilding(state,'shop'))return response(state,'need-shop');
  if(!cropId(crop))return response(state,'unknown-crop');
  const day=dayOf(state);
  if(day<state.farmDay)return response(state,'clock-rollback',crop);
  const {seedItem,seedPrice}=CROP_CATALOG[crop];
  if(state.inventory[seedItem]>=999)return response(state,'full',crop);
  if(state.coins<seedPrice)return response(state,'not-enough-coins',crop);
  return response({...state,farmDay:day,coins:state.coins-seedPrice,inventory:{...state.inventory,[seedItem]:state.inventory[seedItem]+1}},'bought',crop);
}
export function sowCrop(state:IslandState,plotId:string,crop:string):FarmResult {
  if(!nearPlot(state,plotId))return response(state,'too-far');
  if(!cropId(crop))return response(state,'unknown-crop');
  const day=dayOf(state);
  if(day<state.farmDay)return response(state,'clock-rollback',crop);
  if(state.farmPlants[plotId])return response(state,'occupied',crop);
  const {seedItem}=CROP_CATALOG[crop];
  if(!state.inventory[seedItem])return response(state,'no-seed',crop);
  return response({...state,farmDay:day,inventory:{...state.inventory,[seedItem]:state.inventory[seedItem]-1},
    farmPlants:{...state.farmPlants,[plotId]:{crop,plantedDay:day,waterings:0,lastWaterDay:0}}},'sown',crop);
}
export function waterCrop(state:IslandState,plotId:string):FarmResult {
  if(!nearPlot(state,plotId))return response(state,'too-far');
  const plant=state.farmPlants[plotId],day=dayOf(state);
  if(!plant)return response(state,'empty');
  if(day<state.farmDay||day<plant.lastWaterDay)return response(state,'clock-rollback',plant.crop);
  if(!state.inventory.wateringCan)return response(state,'need-watering-can',plant.crop);
  if(stage(plant)==='ripe')return response(state,'ripe',plant.crop);
  if(state.farmWatered[plotId]===day)return response(state,'already-watered',plant.crop);
  return response({...state,farmDay:day,farmWatered:{...state.farmWatered,[plotId]:day},
    farmPlants:{...state.farmPlants,[plotId]:{...plant,lastWaterDay:day,waterings:plant.waterings+1}}},'watered',plant.crop);
}
export function harvestCrop(state:IslandState,plotId:string):FarmResult {
  if(!nearPlot(state,plotId))return response(state,'too-far');
  const plant=state.farmPlants[plotId],day=dayOf(state);
  if(!plant)return response(state,'empty');
  const {crop}=plant;
  if(day<state.farmDay)return response(state,'clock-rollback',crop);
  if(stage(plant)!=='ripe')return response(state,'not-ripe',crop);
  if(state.inventory[crop]>=999)return response(state,'full',crop);
  const farmPlants={...state.farmPlants};delete farmPlants[plotId];
  return response({...state,farmDay:day,farmPlants,inventory:{...state.inventory,[crop]:state.inventory[crop]+1}},'harvested',crop);
}
export function cookIslandDish(state:IslandState,recipe:string):FarmResult {
  if(!nearBuilding(state,'hall'))return response(state,'need-hall');
  if(!Object.hasOwn(DISH_CATALOG,recipe))return response(state,'unknown-dish');
  const dish=recipe as DishId,{ingredient}=DISH_CATALOG[dish];
  if(!state.inventory[ingredient])return response(state,'no-produce');
  if(state.inventory[dish]>=999)return response(state,'full');
  return {state:{...state,inventory:{...state.inventory,[ingredient]:state.inventory[ingredient]-1,[dish]:state.inventory[dish]+1}},code:'cooked',dish};
}
