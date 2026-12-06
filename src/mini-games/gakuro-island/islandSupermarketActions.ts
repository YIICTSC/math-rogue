import {getConditions,INVENTORY_LIMIT,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {atRetailStand} from './islandRetailActions';
import {SUPER_ITEMS,SUPER_SITE,SUPER_HOURS,superPrice,validSuperQuantity,type SuperItem,type SuperReceipt,type SuperLine} from './islandSupermarketData';

export type SuperCart=Readonly<Partial<Record<SuperItem,number>>>;
type QuoteLine=SuperLine&Readonly<{inBag:number}>;
export type SuperQuote=Readonly<{cart:SuperCart;key:string;season:SuperReceipt['season'];day:number;revision:number;coins:number;total:number;lines:readonly QuoteLine[]}>;
export type SuperResult='bought'|'poor'|'full'|'too-far'|'closed'|'stale'|'unavailable'|'save-failed';
export function superRound(s:IslandState){
 const {season,hour,day}=getConditions(s);
 return {season,day,open:hour>=SUPER_HOURS[0]&&hour<SUPER_HOURS[1],key:JSON.stringify([s.mode,s.seed,s.createdAt,day,season])};
}
export function superQuote(s:IslandState,cart:SuperCart):SuperQuote|undefined{
 if(!cart||typeof cart!=='object'||Array.isArray(cart))return;
 const ids=Object.keys(cart);
 if(!ids.length||ids.length>SUPER_ITEMS.length||ids.some(id=>!SUPER_ITEMS.includes(id as SuperItem)))return;
 const {season,day,key}=superRound(s),lines:QuoteLine[]=[];let count=0,total=0;
 for(const id of SUPER_ITEMS){
  if(!Object.hasOwn(cart,id))continue;
  const quantity=cart[id];if(!validSuperQuantity(quantity))return;
  const unit=superPrice(id,season);
  lines.push({id,quantity,unit,inBag:s.inventory[id]});count+=quantity;total+=quantity*unit;
 }
 if(count>12)return;
 return {cart:{...cart},key,season,day,revision:s.retailRevision??0,coins:s.coins,total,lines};
}
export function sameSuperQuote(a:SuperQuote|undefined,b:SuperQuote){
 return !!a&&a.key===b.key&&a.revision===b.revision&&a.coins===b.coins&&a.total===b.total&&a.season===b.season&&a.day===b.day&&
 a.lines.length===b.lines.length&&a.lines.every((x,i)=>{const y=b.lines[i];return x.id===y.id&&x.quantity===y.quantity&&x.unit===y.unit&&x.inBag===y.inBag;});
}
export function purchaseSuper(s:IslandState,p:IslandPoint,ticket:SuperQuote):{code:SuperResult;next?:IslandState}{
 if(!atIslandFacility(s,SUPER_SITE))return {code:'unavailable'};
 if(!superRound(s).open)return {code:'closed'};
 if(!atRetailStand(p,2))return {code:'too-far'};
 const quote=superQuote(s,ticket.cart);
 if(!quote||!sameSuperQuote(quote,ticket)||quote.revision>=1_000_000)return {code:'stale'};
 if(quote.total>s.coins)return {code:'poor'};
 if(quote.lines.some(l=>!Number.isSafeInteger(l.inBag)||l.inBag<0||l.inBag+l.quantity>INVENTORY_LIMIT))return {code:'full'};
 const inventory={...s.inventory},retailRevision=quote.revision+1;
 for(const l of quote.lines)inventory[l.id]+=l.quantity;
 const superReceipt:SuperReceipt={version:1,revision:retailRevision,day:quote.day,season:quote.season,total:quote.total,lines:quote.lines.map(({inBag:_,...l})=>l)};
 return {code:'bought',next:{...s,inventory,coins:s.coins-quote.total,retailRevision,superReceipt}};
}
