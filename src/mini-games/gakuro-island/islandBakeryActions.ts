import {atIslandFacility} from './islandFacilityApproach';
import {addMadeRecipe} from './islandRecipeJournal';
import {spendIslandEnergy} from './islandEnergy';
import {getConditions,INVENTORY_LIMIT,type IslandPoint,type IslandState} from './engine';
import {DISH_CATALOG,isBakeryDish,type DishId} from './farmCatalog';
import {freePositionAllowed,movementCell} from './freeMovement';
import {orchardEntrance} from './orchardActions';
import {BAKERY_HOURS,BAKERY_SHOP,BAKING_SUPPLIES,PROOF_MINUTES,PROOF_OUTPUT,parseBakery,type BakeryLedger} from './islandBakeryData';

export const BAKERY_DOOR={x:3,z:5};
export const BAKERY_STATIONS={pantry:{x:1,z:1},mixer:{x:3,z:1},oven:{x:5,z:1}} as const;
const positions=Object.values(BAKERY_STATIONS);
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const bakeryWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<7&&p.z>=0&&p.z<6&&!positions.some(s=>distance(s,p)===0);
export const atBakeryStation=(p:IslandPoint,station:keyof typeof BAKERY_STATIONS)=>freePositionAllowed(p,bakeryWalkable)&&distance(movementCell(p),BAKERY_STATIONS[station])===1;
export function bakeryView(s:IslandState){
 const c=getConditions(s),now=Math.floor(s.clockMinutes),remaining=s.bakery?.startedAt===undefined?undefined:Math.max(0,s.bakery.startedAt+PROOF_MINUTES-now);
 return {now,remaining,open:c.hour>=BAKERY_HOURS.open&&c.hour<BAKERY_HOURS.close};
}
export type BakeryAction=(
 {kind:'buy';item:(typeof BAKERY_SHOP)[number]}|{kind:'mix'|'collect'}|{kind:'bake';dish:DishId}
)&{serial:number};
export type BakeryCode='bought'|'mixed'|'collected'|'baked'|'unavailable'|'closed'|'far'|'space'|'money'|'stock'|'waiting'|'energy'|'stale'|'save-failed';
export function workBakery(s:IslandState,p:IslandPoint,a:BakeryAction):{code:BakeryCode;next?:IslandState}{
 if((!orchardEntrance(s)&&!atIslandFacility(s,'facility-bakery'))||s.bakery&&!parseBakery(s.bakery))return {code:'unavailable'};
 const v=bakeryView(s),serial=s.bakery?.serial??0;
 if(a.serial!==serial||v.now<(s.bakery?.lastAt??0))return {code:'stale'};
 if(!v.open)return {code:'closed'};
 if(serial>=1_000_000)return {code:'unavailable'};
 const station=a.kind==='buy'?'pantry':a.kind==='bake'?'oven':'mixer';
 if(!atBakeryStation(p,station))return {code:'far'};
 const inventory={...s.inventory};let energy=s.energy,coins=s.coins,startedAt=s.bakery?.startedAt,code:BakeryCode;
 if(a.kind==='buy'){
  if(!BAKERY_SHOP.includes(a.item))return {code:'unavailable'};
  const price=BAKING_SUPPLIES[a.item].price;
  if(coins<price)return {code:'money'};
  if(inventory[a.item]>=INVENTORY_LIMIT)return {code:'space'};
  inventory[a.item]++;coins-=price;code='bought';
 }else if(a.kind==='mix'){
  if(startedAt!==undefined)return {code:'waiting'};
  if(inventory.wheatFlour<2||inventory.islandMilk<1)return {code:'stock'};
  inventory.wheatFlour-=2;inventory.islandMilk--;startedAt=v.now;code='mixed';
 }else if(a.kind==='collect'){
  if(startedAt===undefined||v.remaining!==0)return {code:'waiting'};
  if(inventory.proofedDough+PROOF_OUTPUT>INVENTORY_LIMIT)return {code:'space'};
  inventory.proofedDough+=PROOF_OUTPUT;startedAt=undefined;code='collected';
 }else if(a.kind==='bake'){
  if(!Object.hasOwn(DISH_CATALOG,a.dish)||!isBakeryDish(a.dish))return {code:'unavailable'};
  const recipe=DISH_CATALOG[a.dish];
  if(recipe.ingredients.some(([ingredient,n])=>inventory[ingredient]<n))return {code:'stock'};
  if(inventory[a.dish]>=INVENTORY_LIMIT)return {code:'space'};
  const paid=spendIslandEnergy(s);if(!paid)return {code:'energy'};energy=paid.energy;
  for(const [ingredient,n]of recipe.ingredients)inventory[ingredient]-=n;
  inventory[a.dish]++;code='baked';
 }else return {code:'unavailable'};
 const bakery:BakeryLedger={version:1,serial:serial+1,lastAt:v.now,...(startedAt!==undefined?{startedAt}:{})};
 return {code,next:{...s,inventory,coins,energy,bakery,...(a.kind==='bake'?{recipeJournal:addMadeRecipe(s.recipeJournal,a.dish)}:{})}};
}
