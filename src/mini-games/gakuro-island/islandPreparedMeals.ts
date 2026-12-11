import type {IslandState} from './engine';
import {DISH_CATALOG,type DishId} from './farmCatalog';

export const MEAL_ENERGY=2;
export const isIslandDish=(item:string):item is DishId=>Object.hasOwn(DISH_CATALOG,item);
/** Optional in-game meal, not a replacement for study or a real nutrition claim. */
export function eatIslandDish(state:IslandState,item:string){
 if(!isIslandDish(item))return {state,code:'not-a-meal' as const};
 if(state.bambooExpedition.active)return {state,code:'away' as const};
 const meals=state.inventory[item];
 if(!Number.isSafeInteger(meals)||meals<=0)return {state,code:'no-meal' as const};
 const energy=state.energy+MEAL_ENERGY;
 if(!Number.isSafeInteger(state.energy)||state.energy<0||!Number.isSafeInteger(energy))return {state,code:'energy-full' as const};
 return {code:'ate' as const,state:{...state,energy,inventory:{...state.inventory,[item]:meals-1}},item};
}
