// A roofed local shop with a stocked display, a real scheduled customer and
// attendance at the shop. This is not the instant stall/premium sale.
import {BIOMES,GOODS,type Good} from './content';
import {shopSpots,type ShopSpot} from './household';
import {roomKey,yardRooms} from './plot';
import {roomComfort} from './roomComfort';
import {advance,note,spendGoods,type Action,type Adventure,type Garden} from './state';
import {addressKey,dayAt,hourAt,hash,residentsAt,residentRoutine,townAt,type Address} from './world';

export const SHOP_TIERS=['value','standard','premium'] as const;
export type ShopTier=typeof SHOP_TIERS[number];
export type ShopDay={opened:number;good:Good;tier:ShopTier;quantity:number;room:string;counter:number;spot:number;customer:string;returnVisit?:true;close?:{at:number;kind:'sold'|'cancel';sold:number}};
export type ShopHistory=ShopDay[];
export type ShopAction={type:'home-shop';operation:'stock'|'serve'|'cancel';town:string;revision:number;opened:number;good:Good;tier:ShopTier;quantity:number;room:string;counter:number;spot:number;customer:string;invite?:true};
const LOCAL_OFFERS:Record<keyof typeof BIOMES,[Good,Good]>={academy:['ration','honey'],grove:['tonic','berry'],coast:['ration','egg'],alpine:['fieldKit','honey'],ember:['lantern','tonic'],sky:['seed','ration']};
export function shopOffer(address:Address,time:number,history?:ShopHistory){
 const day=dayAt(time),key=addressKey(address),kind=townAt(address).biome;
 const goods=[...new Set<Good>([BIOMES[kind].local,...LOCAL_OFFERS[kind]])];
 const featured=goods[(day+hash(key+'/shop-demand'))%goods.length];
 // The customer is chosen among actual residents at a free, non-meal hour.
 const start=(day-1)*24,options=[14,15,16,17,18].flatMap(h=>residentsAt(address).filter(r=>{const v=residentRoutine(r,start+h);return v.present&&!v.working}).map(buyer=>({buyer,at:start+h})));
 const visit=options[hash(key+'/shop-visitor/'+day)%options.length];
 // A satisfied ordinary customer may request a next-day visit. The
 // historical sale (not current inventory) determines the requested good.
 let invited:ShopDay|undefined;
 for(let i=(history?.length??0)-1;i>=0;i--){const d=history![i],nextDay=dayAt(d.opened)+1;if(nextDay<day)break;if(nextDay===day&&d.returnVisit===true&&d.close?.kind==='sold'){invited=d;break;}}
 const returning=invited&&residentsAt(address).find(r=>r.id===invited.customer);
 if(invited&&returning){
  const at=invited.close!.at+24,routine=residentRoutine(returning,at);
  if(routine.present&&!routine.working&&goods.includes(invited.good))return {goods,featured:invited.good,buyer:returning,at,returning:true as const};
 }
 return {goods,featured,...visit,returning:false as const};
}
export function shopPrice(address:Address,time:number,good:Good,tier:ShopTier,history?:ShopHistory){
 const offer=shopOffer(address,time,history);if(!offer.goods.includes(good)||!SHOP_TIERS.includes(tier))return undefined;
 const favored=good===offer.featured,base=GOODS[good].price;
 return {price:Math.max(1,Math.floor(base*({value:.65,standard:.9,premium:1.1}[tier]))),demand:tier==='value'?(favored?3:2):tier==='standard'?(favored?2:1):favored?1:0};
}
export const pendingShop=(home:Garden)=>{const r=home.shop?.at(-1);return r&&!r.close?r:undefined;};
function foundShop(home:Garden,time:number,r?:ShopDay):ShopSpot|undefined {
 return shopSpots(home).find(p=>(!r||p.room===r.room&&p.furniture===r.counter&&p.cell===r.spot)&&roomComfort(home,p,time).finished&&
  // A door is required even if it is open for business.
  Boolean(yardRooms(home).find(r=>roomKey(r)===p.room)?.boundary.some(id=>home.walls?.[id]?.kind==='door')));
}
const freeHere=(s:Adventure)=>s.hp>0&&s.fallenAt===null&&!s.delve&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&!s.riverTrail&&!s.regionExpedition&&!s.journey.expedition;
export function activeShopBuyer(s:Adventure,time:number){
 const home=s.workshop[addressKey(s.location)],r=home&&pendingShop(home);if(!home||!r)return undefined;
 const {at,buyer}=shopOffer(s.location,r.opened,home.shop);
 if(time!==at||s.followers.includes(buyer.id))return undefined;
 const spot=foundShop(home,time,r);return spot?{spot,buyer}:undefined;
}
export function shopAllowsEdit(before:Adventure,next:Adventure,a:Action){
 if(!(a.type.startsWith('yard-')||['plot','edge-wall','terrain','water'].includes(a.type)))return true;
 const key=addressKey(before.location),home=before.workshop[key],r=home&&pendingShop(home);
 return !r||!!next.workshop[key]&&!!foundShop(next.workshop[key],next.time,r);
}
export function shopView(s:Adventure,home:Garden){
 const r=pendingShop(home),last=home.shop?.at(-1),offer=shopOffer(s.location,r?.opened??s.time,home.shop),spot=foundShop(home,s.time,r);
 const price=r&&shopPrice(s.location,r.opened,r.good,r.tier,home.shop),customerPresent=!!r&&!!activeShopBuyer(s,s.time);
 const canStock=freeHere(s)&&hourAt(s.time)>=8&&hourAt(s.time)<=11&&!r&&!!spot&&(!last||dayAt(last.opened)<dayAt(s.time))&&!s.followers.includes(offer.buyer.id);
 const canServe=freeHere(s)&&customerPresent&&!!spot&&!!price&&price.demand>0;
 const canCancel=freeHere(s)&&!!r;
 const canInvite=!!r&&canServe&&!offer.returning&&r.tier!=='premium'&&!!price&&r.quantity>=price.demand;
 const booked=last?.returnVisit&&dayAt(s.time)<=dayAt(last.opened)+1?last:undefined;
 let sales=0, revenue=0, transactions=0;
 for(const d of home.shop??[])if(d.close?.kind==='sold'){sales+=d.close.sold;transactions++;revenue+=d.close.sold*shopPrice(s.location,d.opened,d.good,d.tier)!.price;}
 return {r,last,spot,offer,price,customerPresent,canStock,canServe,canCancel,canInvite,booked,sales,revenue,transactions};
}
export function shopAction(s:Adventure,home:Garden,operation:ShopAction['operation'],good?:Good,tier?:ShopTier,quantity?:number,invite?:true):ShopAction|undefined {
 const v=shopView(s,home),r=v.r;
 if(invite!==undefined&&(invite!==true||operation!=='serve'||!v.canInvite))return undefined;
 if(operation==='stock'){
  if(!v.canStock||!v.spot||!good||!tier||quantity===undefined||!Number.isInteger(quantity)||quantity<1||quantity>3||!shopPrice(s.location,s.time,good,tier,home.shop)||s.goods[good]<quantity)return undefined;
  return {type:'home-shop',operation,town:addressKey(s.location),revision:s.revision,opened:s.time,room:v.spot.room,counter:v.spot.furniture,spot:v.spot.cell,customer:v.offer.buyer.id,good,tier,quantity};
 }
 if(!r)return undefined;
 const {opened,room,counter,spot,customer}=r;return {type:'home-shop',operation,town:addressKey(s.location),revision:s.revision,opened,room,counter,spot,customer,good:r.good,tier:r.tier,quantity:r.quantity,...(invite?{invite}: {})};
}
export function applyHomeShop(s:Adventure,a:ShopAction){
 const home=s.workshop[addressKey(s.location)];
 if(!home||!['stock','serve','cancel'].includes(a.operation))return false;
 const e=shopAction(s,home,a.operation,a.good,a.tier,a.quantity,a.invite);
 if(!e||(['town','revision','opened','room','counter','spot','customer','good','tier','quantity','invite'] as const).some(k=>a[k]!==e[k]))return false;
 const v=shopView(s,home);
 if(a.operation==='stock'){
  if(!spendGoods(s,{[e.good]:e.quantity}))return false;
  (home.shop??=[]).push({opened:e.opened,good:e.good,tier:e.tier,quantity:e.quantity,room:e.room,counter:e.counter,spot:e.spot,customer:e.customer});
  advance(s,1);note(s,['商店に商品を並べた。お客さんは '+hourAt(v.offer.at)+'時に来店する。','Stocked the shop. The customer visits at '+hourAt(v.offer.at)+':00.','おみせに しなものを ならべた。おきゃくさんは '+hourAt(v.offer.at)+'じに くるよ。'],'good');return true;
 }
 if(!v.r)return false;
 if(a.operation==='serve'){
  if(!v.canServe||!v.price)return false;
  const sold=Math.min(v.r.quantity,v.price.demand),cash=sold*v.price.price,unsold=v.r.quantity-sold;
  v.r.close={at:s.time,kind:'sold',sold};if(e.invite)v.r.returnVisit=true;s.gold+=cash;s.goods[v.r.good]+=unsold;s.counters.trades++;
  advance(s,1);note(s,['自宅の店で '+sold+'個販売。+'+cash+' G、売れ残り '+unsold+'個返却。','Sold '+sold+' at your shop. +'+cash+' G; returned '+unsold+' unsold.','おみせで '+sold+'こ うれた。+'+cash+' G、のこり '+unsold+'こを もどしたよ。'],'good');if(e.invite)note(s,['お客さんは満足。明日も同じ商品を買いに来ます。','The satisfied customer will return tomorrow for the same goods.','おきゃくさんは まんぞく。あしたも おなじ しなものを かいに くるよ。'],'good');return true;
 }
 if(!v.canCancel)return false;
 v.r.close={at:s.time,kind:'cancel',sold:0};s.goods[v.r.good]+=v.r.quantity;
 note(s,['商店を閉じ、陳列した商品を戻した。','Closed the shop and recovered stock.','おみせを しめて、しなものを もどしたよ。'],'risk');return true;
}
export function validShop(value:unknown,address:Address,time:number,home:Garden){
 if(value===undefined)return true;
 if(!Array.isArray(value)||!value.length)return false;
 const int=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
 let prior:ShopDay|undefined;
 for(const item of value){
  const r=item as ShopDay;
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!['opened','good','tier','quantity','room','counter','spot','customer','close','returnVisit'].includes(k)))return false;
  if(!int(r.opened,0,time-1)||hourAt(r.opened)<8||hourAt(r.opened)>11||prior&&(!prior.close||dayAt(prior.opened)>=dayAt(r.opened)||prior.close.at>r.opened)||!Object.hasOwn(GOODS,r.good)||!SHOP_TIERS.includes(r.tier)||!int(r.quantity,1,3))return false;
  const history=prior?[prior]:undefined;
  const quote=shopPrice(address,r.opened,r.good,r.tier,history),offer=shopOffer(address,r.opened,history);
  if(!quote||r.customer!==offer.buyer.id||typeof r.room!=='string'||r.room.length>240||!/^\d+(?:-\d+)*$/.test(r.room))return false;
  const cells=r.room.split('-').map(Number);
  if(cells.some((n,i)=>!int(n,0,80)||i>0&&n<=cells[i-1])||!int(r.counter,0,80)||!int(r.spot,0,80)||r.counter===r.spot||!cells.includes(r.counter)||!cells.includes(r.spot))return false;
  if(r.close!==undefined){
   const c=r.close;if(!c||typeof c!=='object'||Array.isArray(c)||Object.keys(c).some(k=>!['at','kind','sold'].includes(k))||!int(c.at,r.opened+1,time)||!['sold','cancel'].includes(c.kind))return false;
   if(c.kind==='sold'?c.at!==offer.at||c.sold!==Math.min(quote.demand,r.quantity)||c.sold<=0||c.at>=time:c.sold!==0)return false;
  }
  if(r.returnVisit!==undefined&&(r.returnVisit!==true||r.close?.kind!=='sold'||offer.returning||r.tier==='premium'||r.close.sold!==quote.demand||r.quantity<quote.demand))return false;
  prior=r;
 }
 return !prior||!!prior.close||!!foundShop(home,time,prior);
}
