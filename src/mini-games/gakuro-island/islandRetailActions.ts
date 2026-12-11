import {getConditions,INVENTORY_LIMIT,type IslandState,type IslandPoint,type Item} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';
import {CROP_CATALOG,DISH_CATALOG} from './farmCatalog';
import {PANTRY_STOCK,isPantryItem} from './islandKitchenFamilies';
import {BAKING_SUPPLIES} from './islandBakeryData';
import {FRUIT,isFruit} from './orchardData';
import {isHomeItem,type HomeItem} from './homeLayout';
import {FURNITURE_DISPLAY,GROCERY_DISHES,RETAIL_FURNITURE,RETAIL_QUANTITIES,type GroceryDish,type RetailFacility,type RetailQuantity} from './islandRetailData';
export const RETAIL_ENTRY={x:3,z:5};
export const RETAIL_STANDS=[{x:1,z:1},{x:3,z:1},{x:5,z:1}] as const;
export const retailWalkable=({x,z}:IslandPoint)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&x<7&&z>=0&&z<6&&
 !RETAIL_STANDS.some(p=>x===p.x&&z===p.z);
export function atRetailStand(p:IslandPoint,i:number){
 const c=movementCell(p),stand=RETAIL_STANDS[i];
 return !!stand&&freePositionAllowed(p,retailWalkable)&&Math.abs(stand.x-c.x)+Math.abs(stand.z-c.z)===1;
}
export const retailOpen=(s:IslandState,facility:RetailFacility)=>{
 const hour=getConditions(s).hour;return hour>=(facility==='facility-furniture'?9:7)&&hour<19;
};
export type RetailAction={kind:'furniture';item:HomeItem}|{kind:'groceries';dish:GroceryDish;servings:RetailQuantity};
export type RetailQuote=Readonly<{action:RetailAction;cost:number;coins:number;revision:number;lines:readonly Readonly<{item:Item;required:number;inBag:number;quantity:number;price:number}>[]}>;
export type RetailCode='bought'|'full'|'poor'|'enough'|'closed'|'far'|'invalid'|'stale'|'save-failed';
function retailPrice(id:Item):number|undefined{
 if(isPantryItem(id))return PANTRY_STOCK[id].price;
 if(id==='wheatFlour'||id==='islandMilk')return BAKING_SUPPLIES[id].price;
 if(isFruit(id))return Math.ceil(FRUIT[id].price*1.4);
 const crop=CROP_CATALOG[id as keyof typeof CROP_CATALOG];return crop?Math.ceil(crop.price*1.4):undefined;
}
export function retailQuote(s:IslandState,action:RetailAction):RetailQuote|undefined{
 const base={action,coins:s.coins,revision:s.retailRevision??0};
 if(action.kind==='furniture'){
  if(!isHomeItem(action.item)||!Object.hasOwn(RETAIL_FURNITURE,action.item))return;
  const cost=RETAIL_FURNITURE[action.item as keyof typeof RETAIL_FURNITURE].coin;
  return {...base,cost,lines:[{item:action.item,required:1,inBag:s.inventory[action.item],quantity:1,price:cost}]};
 }
 if(action.kind!=='groceries'||!GROCERY_DISHES.includes(action.dish)||!RETAIL_QUANTITIES.includes(action.servings))return;
 const lines=[];
 for(const [item,each] of DISH_CATALOG[action.dish].ingredients){
  const price=retailPrice(item);if(price===undefined)return;
  const required=each*action.servings,inBag=s.inventory[item],quantity=Math.max(0,required-inBag);
  lines.push({item,required,inBag,quantity,price});
 }
 return {...base,cost:lines.reduce((sum,x)=>sum+x.quantity*x.price,0),lines};
}
export const sameRetailQuote=(a:RetailQuote|undefined,b:RetailQuote)=>!!a&&a.coins===b.coins&&a.revision===b.revision&&a.cost===b.cost&&
 a.lines.length===b.lines.length&&a.lines.every((x,i)=>Object.keys(x).every(key=>x[key as keyof typeof x]===b.lines[i][key as keyof typeof x]));
export function purchaseRetail(s:IslandState,p:IslandPoint,ticket:RetailQuote):{code:RetailCode;next?:IslandState}{
 const req=ticket.action,quote=retailQuote(s,req);if(!quote||(s.retailRevision??0)>=1_000_000)return {code:'invalid'};
 const facility=req.kind==='furniture'?'facility-furniture':'facility-grocery';
 if(!atIslandFacility(s,facility))return {code:'invalid'};
 if(!retailOpen(s,facility))return {code:'closed'};
 const index=req.kind==='groceries'?GROCERY_DISHES.indexOf(req.dish):
  (FURNITURE_DISPLAY as readonly (readonly HomeItem[])[]).findIndex(row=>row.includes(req.item));
 if(!atRetailStand(p,index))return {code:'far'};
 if(!sameRetailQuote(quote,ticket))return {code:'stale'};
 if(!quote.cost)return {code:'enough'};
 if(quote.lines.some(x=>!Number.isSafeInteger(x.inBag)||x.inBag<0||x.inBag+x.quantity>INVENTORY_LIMIT))return {code:'full'};
 if(s.coins<quote.cost)return {code:'poor'};
 const inventory={...s.inventory};
 for(const x of quote.lines)inventory[x.item]+=x.quantity;
 return {code:'bought',next:{...s,coins:s.coins-quote.cost,inventory,retailRevision:quote.revision+1}};
}
