import {outdoorHarvestYield} from './islandFarmSeasons';
import {addMadeRecipe} from './islandRecipeJournal';
import {changeFarmBed,farmStage,type BedAction,type FarmStage} from './farmBed';
export type {FarmStage} from './farmBed';
import {canWalk,getConditions,getIslandForState,islandFarmSoil,type IslandPoint,type IslandState} from './engine';
import {CROP_CATALOG,STARTER_CROP_IDS,DISH_BATCHES,DISH_CATALOG,isBakeryDish,type CropId,type DishId} from './farmCatalog';

export interface FarmPlot extends IslandPoint {
  id:string; stage:FarmStage; crop?:CropId; waterings:number; wet:boolean; wateredToday:boolean;
}
export type FarmCode='starter'|'bought'|'sown'|'watered'|'harvested'|'cooked'|
  'need-hall'|'need-shop'|'already-starter'|'unknown-crop'|'not-enough-coins'|'full'|'too-far'|'occupied'|'no-seed'|
  'empty'|'need-watering-can'|'already-watered'|'clock-rollback'|'ripe'|'not-ripe'|'unknown-dish'|'no-produce'|'invalid-quantity';
type FarmResult={state:IslandState;code:FarmCode;crop?:CropId;dish?:DishId;harvestCount?:number};

const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const cropId=(crop:string):crop is CropId=>Object.hasOwn(CROP_CATALOG,crop);
const dayOf=(state:IslandState)=>getConditions(state).day;
const response=(state:IslandState,code:FarmCode,crop?:CropId):FarmResult=>crop?{state,code,crop}:{state,code};

export function farmPlots(state:IslandState):FarmPlot[] {
  const day=dayOf(state);
  return islandFarmSoil(getIslandForState(state)).map(plot=>{
    const plant=state.farmPlants[plot.id],wet=state.farmWatered[plot.id]===day;
    return {...plot,crop:plant?.crop,stage:plant?farmStage(plant):'empty',waterings:plant?.waterings??0,wet,wateredToday:wet};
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
  if(day<Math.max(state.farmDay,state.greenhouse?.day??0))return response(state,'clock-rollback');
  const inventory={...state.inventory};
  if(STARTER_CROP_IDS.some(id=>inventory[CROP_CATALOG[id].seedItem]>=999))return response(state,'full');
  for(const id of STARTER_CROP_IDS)inventory[CROP_CATALOG[id].seedItem]++;
  return response({...state,inventory,farmDay:day,farmStarterClaimed:true},'starter');
}
export function buyCropSeed(state:IslandState,crop:string):FarmResult {
  if(!nearBuilding(state,'shop'))return response(state,'need-shop');
  if(!cropId(crop))return response(state,'unknown-crop');
  const day=dayOf(state);
  if(day<Math.max(state.farmDay,state.greenhouse?.day??0))return response(state,'clock-rollback',crop);
  const {seedItem,seedPrice}=CROP_CATALOG[crop];
  if(state.inventory[seedItem]>=999)return response(state,'full',crop);
  if(state.coins<seedPrice)return response(state,'not-enough-coins',crop);
  return response({...state,farmDay:day,coins:state.coins-seedPrice,inventory:{...state.inventory,[seedItem]:state.inventory[seedItem]+1}},'bought',crop);
}
function operateOutdoorBed(state:IslandState,plotId:string,action:BedAction):FarmResult {
  if(!nearPlot(state,plotId))return response(state,'too-far');
  const {day,season}=getConditions(state);
 const result=changeFarmBed({day:state.farmDay,plants:state.farmPlants,watered:state.farmWatered},state.inventory,
   plotId,day,Math.max(state.farmDay,state.greenhouse?.day??0),action);
  if(!('ledger' in result))return response(state,result.code,result.crop);
  const next={...state,inventory:result.inventory,farmDay:result.ledger.day,farmPlants:result.ledger.plants,farmWatered:result.ledger.watered};
  if(result.code==='harvested'){
  const {crop}=result;
  const harvestCount=Math.min(outdoorHarvestYield(crop,season),999-state.inventory[crop]);
  return {...response({...next,inventory:{...next.inventory,[crop]:state.inventory[crop]+harvestCount}},'harvested',crop),harvestCount};
 }
 return response(next,result.code,result.crop);
}
export function sowCrop(state:IslandState,plotId:string,crop:string){return operateOutdoorBed(state,plotId,{kind:'sow',crop});}
export function waterCrop(state:IslandState,plotId:string){return operateOutdoorBed(state,plotId,{kind:'water'});}
export function harvestCrop(state:IslandState,plotId:string){return operateOutdoorBed(state,plotId,{kind:'harvest'});}
export function cookIslandDish(state:IslandState,recipe:string,quantity=1):FarmResult {
  if(!nearBuilding(state,'hall'))return response(state,'need-hall');
  if(!Object.hasOwn(DISH_CATALOG,recipe)||isBakeryDish(recipe as DishId))return response(state,'unknown-dish');
  if(!DISH_BATCHES.some(amount=>amount===quantity))return response(state,'invalid-quantity');
  const dish=recipe as DishId,{ingredients}=DISH_CATALOG[dish];
  if(ingredients.some(([id,count])=>!Number.isSafeInteger(state.inventory[id])||state.inventory[id]<count*quantity))
   return response(state,'no-produce');
  if(!Number.isSafeInteger(state.inventory[dish])||state.inventory[dish]+quantity>999)return response(state,'full');
  const inventory={...state.inventory};
  for(const [id,count] of ingredients)inventory[id]-=count*quantity;
  inventory[dish]+=quantity;
  return {state:{...state,inventory,recipeJournal:addMadeRecipe(state.recipeJournal,dish)},code:'cooked',dish};
}
