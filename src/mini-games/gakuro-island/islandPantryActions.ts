import {INVENTORY_LIMIT,canWalk,getIslandForState,type IslandState} from './engine';
import {PANTRY_STOCK,isPantryItem,type PantryItem} from './islandKitchenFamilies';
export type PantryPurchase=Readonly<{item:PantryItem;quantity:1|3|5;coins:number;stock:number;revision:number}>;
export type PantryCode='bought'|'need-shop'|'no-money'|'full'|'invalid'|'stale'|'save-failed';
export const PANTRY_QUANTITIES=[1,3,5] as const;
export const pantryTicketMatches=(s:IslandState,t:PantryPurchase)=>s.coins===t.coins&&s.inventory[t.item]===t.stock&&(s.pantryRevision??0)===t.revision;
export function buyPantrySupply(s:IslandState,t:PantryPurchase):{code:PantryCode;next?:IslandState}{
 if(!isPantryItem(t.item)||!PANTRY_QUANTITIES.some(q=>q===t.quantity))return {code:'invalid'};
 const world=getIslandForState(s);
 if(s.bambooExpedition.active||!canWalk(world,s.position)||!world.entities.some(e=>e.id==='shop'&&Math.abs(e.x-s.position.x)+Math.abs(e.z-s.position.z)===1))return {code:'need-shop'};
 if(!pantryTicketMatches(s,t))return {code:'stale'};
 const cost=PANTRY_STOCK[t.item].price*t.quantity;
 if(!Number.isSafeInteger(t.stock)||t.stock<0||t.stock+t.quantity>INVENTORY_LIMIT)return {code:'full'};
 if(s.coins<cost)return {code:'no-money'};
 if(t.revision>=1_000_000)return {code:'invalid'};
 return {code:'bought',next:{...s,coins:s.coins-cost,inventory:{...s.inventory,[t.item]:t.stock+t.quantity},pantryRevision:t.revision+1}};
}
