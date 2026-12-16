import type {IslandState} from './engine';
import {CROP_CATALOG,type CropId,type FarmPlant} from './farmCatalog';
export type FarmStage='empty'|'planted'|'sprout'|'ripe';
export type BedLedger=Readonly<{day:number;plants:Record<string,FarmPlant>;watered:Record<string,number>}>;
export type BedAction={kind:'sow';crop:string}|{kind:'water'}|{kind:'harvest'};
export const farmStage=(plant:FarmPlant):Exclude<FarmStage,'empty'>=>
 plant.waterings>=CROP_CATALOG[plant.crop].wateringDays?'ripe':plant.waterings?'sprout':'planted';
type BedError='unknown-crop'|'clock-rollback'|'occupied'|'no-seed'|'empty'|'need-watering-can'|'ripe'|'already-watered'|'not-ripe'|'full';
type Inventory=IslandState['inventory'];
type BedResult={code:BedError;crop?:CropId}|{code:'sown'|'watered'|'harvested';crop:CropId;ledger:BedLedger;inventory:Inventory};
export function changeFarmBed(ledger:BedLedger,inventory:Inventory,id:string,day:number,minimumDay:number,action:BedAction):BedResult{
 const plant=Object.hasOwn(ledger.plants,id)?ledger.plants[id]:undefined;
 if(action.kind==='sow'){
  if(!Object.hasOwn(CROP_CATALOG,action.crop))return {code:'unknown-crop'};
  const crop=action.crop as CropId,seed=CROP_CATALOG[crop].seedItem;
  if(day<minimumDay)return {code:'clock-rollback',crop};
  if(plant)return {code:'occupied',crop};
  if(!inventory[seed])return {code:'no-seed',crop};
  return {code:'sown',crop,ledger:{...ledger,day,plants:{...ledger.plants,[id]:{crop,plantedDay:day,waterings:0,lastWaterDay:0}}},
   inventory:{...inventory,[seed]:inventory[seed]-1}};
 }
 if(!plant)return {code:'empty'};
 const {crop}=plant;
 if(day<minimumDay||day<plant.lastWaterDay)return {code:'clock-rollback',crop};
 if(action.kind==='water'){
  if(!inventory.wateringCan)return {code:'need-watering-can',crop};
  if(farmStage(plant)==='ripe')return {code:'ripe',crop};
  if(ledger.watered[id]===day)return {code:'already-watered',crop};
  return {code:'watered',crop,ledger:{day,watered:{...ledger.watered,[id]:day},
   plants:{...ledger.plants,[id]:{...plant,lastWaterDay:day,waterings:plant.waterings+1}}},inventory};
 }
 if(farmStage(plant)!=='ripe')return {code:'not-ripe',crop};
 if(inventory[crop]>=999)return {code:'full',crop};
 const plants={...ledger.plants};delete plants[id];
 return {code:'harvested',crop,ledger:{...ledger,day,plants},inventory:{...inventory,[crop]:inventory[crop]+1}};
}
