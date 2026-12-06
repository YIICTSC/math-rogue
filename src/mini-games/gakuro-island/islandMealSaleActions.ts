import {canWalk,getIslandForState,MAX_COINS,sellItem,type IslandState} from './engine';
import {DISH_CATALOG,type DishId} from './farmCatalog';
import {ENERGY_PER_ACTION,spendIslandEnergy} from './islandEnergy';
import {isIslandDish} from './islandPreparedMeals';

export const MEAL_SALE_LIMIT=50;
export type MealSaleCode='sold'|'stale'|'unavailable'|'not-enough'|'coin-cap'|'need-energy'|'save-failed';
export type MealSaleTicket=Readonly<{
 dish:DishId;quantity:number;unitPrice:number;total:number;onHand:number;balance:number;energy:number;island:string;counter:string;
}>;
export function mealSaleQuote(s:IslandState,dish:string,quantity:number):
 {code:'ready';ticket:MealSaleTicket}|{code:'unavailable'|'not-enough'|'coin-cap'|'need-energy'}{
 if(s.bambooExpedition.active||!isIslandDish(dish))return {code:'unavailable'};
 const world=getIslandForState(s),shop=world.entities.find(e=>e.id==='shop'),p=s.position;
 if(!shop||!canWalk(world,p)||Math.abs(shop.x-p.x)+Math.abs(shop.z-p.z)!==1)return {code:'unavailable'};
 const onHand=s.inventory[dish],unitPrice=DISH_CATALOG[dish].price,total=unitPrice*quantity;
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>MEAL_SALE_LIMIT||!Number.isSafeInteger(onHand)||onHand<quantity)return {code:'not-enough'};
 if(!Number.isSafeInteger(s.coins)||s.coins<0||!Number.isSafeInteger(total)||total<1||s.coins+total>MAX_COINS)return {code:'coin-cap'};
 if(!Number.isSafeInteger(s.energy)||s.energy<ENERGY_PER_ACTION)return {code:'need-energy'};
 return {code:'ready',ticket:{dish,quantity,unitPrice,total,onHand,balance:s.coins,energy:s.energy,island:JSON.stringify([s.mode,s.seed,s.createdAt]),counter:p.x+','+p.z}};
}
export function sameMealSale(s:IslandState,t:MealSaleTicket){
 const q=mealSaleQuote(s,t.dish,t.quantity);
 return q.code==='ready'&&q.ticket.island===t.island&&q.ticket.counter===t.counter&&q.ticket.onHand===t.onHand&&
  q.ticket.balance===t.balance&&q.ticket.energy===t.energy&&q.ticket.unitPrice===t.unitPrice&&q.ticket.total===t.total;
}
export function prepareMealSale(s:IslandState,t:MealSaleTicket):{code:Exclude<MealSaleCode,'save-failed'>;state:IslandState}{
 const q=mealSaleQuote(s,t.dish,t.quantity);
 if(q.code!=='ready')return {code:q.code,state:s};
 if(!sameMealSale(s,t))return {code:'stale',state:s};
 const sale=sellItem(s,t.dish,t.quantity);
 if(sale.code!=='sold')return {code:'unavailable',state:s};
 const paid=spendIslandEnergy(sale.state);return paid?{code:'sold',state:paid}:{code:'need-energy',state:s};
}
