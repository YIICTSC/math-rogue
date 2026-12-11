import {INVENTORY_LIMIT,type IslandPoint,type IslandState} from './engine';
import {movementCell} from './freeMovement';
import {homeFurnitureAt,validHomeSession,type HomeSession} from './home';
import {HOME_DINING_TABLE,HOME_MEAL_MAX,readTableMeal,combineTableMealParts,tableMealParts,type HomeFurniture} from './homeLayout';
import {isIslandDish,MEAL_ENERGY} from './islandPreparedMeals';

export type DiningAction={kind:'plate';dish:string;servings:number}|{kind:'take'|'eat';dish?:string};
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export function adjacentDiningTables(state:IslandState,session:HomeSession){
 if(state.bambooExpedition.active||!validHomeSession(state,session))return [];
 const p=movementCell(session.position);
 return state.homeFurnishings.filter(f=>f.item===HOME_DINING_TABLE&&distance(f,p)===1);
}
export function useDiningTable(state:IslandState,session:HomeSession,point:IslandPoint,action:DiningAction){
 const table=homeFurnitureAt(state,point.x,point.z);
 if(!table||!adjacentDiningTables(state,session).includes(table))return {state,code:'table-too-far' as const};
 const parts=tableMealParts(readTableMeal(table.meal));
 const total=parts.reduce((n,p)=>n+p.servings,0);
 const finish=(nextTable:HomeFurniture,inventory=state.inventory,energy=state.energy)=>({
  ...state,inventory,energy,homeFurnishings:state.homeFurnishings.map(f=>f===table?nextTable:f),
 });
 if(action.kind==='plate'){
  const {dish,servings}=action;
  if(!isIslandDish(dish)||!Number.isInteger(servings)||servings<1||servings>HOME_MEAL_MAX)return {state,code:'invalid-serving' as const};
  if(total+servings>HOME_MEAL_MAX)return {state,code:'table-full' as const};
  const stored=state.inventory[dish];
  if(!Number.isSafeInteger(stored)||stored<servings)return {state,code:'no-meal' as const};
  const match=parts.findIndex(p=>p.dish===dish);
  if(match<0)parts.push({dish,servings});else parts[match]={dish,servings:parts[match].servings+servings};
  const next=finish({...table,meal:combineTableMealParts(parts)},{...state.inventory,[dish]:stored-servings});
  return {state:next,code:'plated' as const};
 }
 const chosen=action.dish===undefined?parts[0]:parts.find(p=>p.dish===action.dish);
 if(!chosen)return {state,code:'no-meal' as const};
 const {meal:_,...bare}=table;
 const withParts=(remaining:typeof parts)=>{const meal=combineTableMealParts(remaining);return meal?{...bare,meal}:bare;};
 if(action.kind==='take'){
  const taking=action.dish===undefined?parts:[{...chosen,servings:1}];
  const inventory={...state.inventory};
  for(const {dish,servings} of taking){
   const stored=inventory[dish];
   if(!Number.isSafeInteger(stored)||stored<0||stored+servings>INVENTORY_LIMIT)return {state,code:'bag-full' as const};
   inventory[dish]=stored+servings;
  }
  return {state:finish(withParts(action.dish===undefined?[]:parts.map(p=>p===chosen?{...p,servings:p.servings-1}:p).filter(p=>p.servings>0)),inventory),code:'returned' as const};
 }
 if(action.kind!=='eat')return {state,code:'invalid-serving' as const};
 const energy=state.energy+MEAL_ENERGY;
 if(!Number.isSafeInteger(energy)||!Number.isSafeInteger(state.energy)||state.energy<0)return {state,code:'energy-full' as const};
 const remaining=parts.map(p=>p===chosen?{...p,servings:p.servings-1}:p).filter(p=>p.servings>0);
 return {state:finish(withParts(remaining),state.inventory,energy),code:'served' as const};
}
