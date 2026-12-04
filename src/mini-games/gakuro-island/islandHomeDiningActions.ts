import {INVENTORY_LIMIT,type IslandPoint,type IslandState} from './engine';
import {movementCell} from './freeMovement';
import {homeFurnitureAt,validHomeSession,type HomeSession} from './home';
import {HOME_DINING_TABLE,HOME_MEAL_MAX,readTableMeal,type HomeFurniture} from './homeLayout';
import {isIslandDish,MEAL_ENERGY} from './islandPreparedMeals';

export type DiningAction={kind:'plate';dish:string;servings:number}|{kind:'take'|'eat'};
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export function adjacentDiningTables(state:IslandState,session:HomeSession){
 if(state.bambooExpedition.active||!validHomeSession(state,session))return [];
 const p=movementCell(session.position);
 return state.homeFurnishings.filter(f=>f.item===HOME_DINING_TABLE&&distance(f,p)===1);
}
export function useDiningTable(state:IslandState,session:HomeSession,point:IslandPoint,action:DiningAction){
 const table=homeFurnitureAt(state,point.x,point.z);
 if(!table||!adjacentDiningTables(state,session).includes(table))return {state,code:'table-too-far' as const};
 const meal=readTableMeal(table.meal);
 const finish=(nextTable:HomeFurniture,inventory=state.inventory,energy=state.energy)=>({
  ...state,inventory,energy,homeFurnishings:state.homeFurnishings.map(f=>f===table?nextTable:f),
 });
 if(action.kind==='plate'){
  const {dish,servings}=action;
  if(!isIslandDish(dish)||!Number.isInteger(servings)||servings<1||servings>HOME_MEAL_MAX)return {state,code:'invalid-serving' as const};
  if(meal&&(meal.dish!==dish||meal.servings+servings>HOME_MEAL_MAX))return {state,code:'table-full' as const};
  const stored=state.inventory[dish];
  if(!Number.isSafeInteger(stored)||stored<servings)return {state,code:'no-meal' as const};
  const next=finish({...table,meal:{dish,servings:(meal?.servings??0)+servings}},{...state.inventory,[dish]:stored-servings});
  return {state:next,code:'plated' as const};
 }
 if(!meal)return {state,code:'no-meal' as const};
 const {dish,servings}=meal,{meal:_,...bare}=table;
 if(action.kind==='take'){
  const stored=state.inventory[dish];
  if(!Number.isSafeInteger(stored)||stored<0||stored+servings>INVENTORY_LIMIT)return {state,code:'bag-full' as const};
  return {state:finish(bare,{...state.inventory,[dish]:stored+servings}),code:'returned' as const};
 }
 if(action.kind!=='eat')return {state,code:'invalid-serving' as const};
 const energy=state.energy+MEAL_ENERGY;
 if(!Number.isSafeInteger(energy)||!Number.isSafeInteger(state.energy)||state.energy<0)return {state,code:'energy-full' as const};
 return {state:finish(servings>1?{...table,meal:{dish,servings:servings-1}}:bare,state.inventory,energy),code:'served' as const};
}
