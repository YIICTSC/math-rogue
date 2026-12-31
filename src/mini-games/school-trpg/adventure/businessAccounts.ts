// Optional, prospective cash journal. The legacy cumulative facilities and
// market quote/receipt notebook remain authoritative and are never rewritten.
import {FACILITIES,FACILITY_NAMES} from './facilityEconomy';
import {tutorialActive} from './clearingTutorialModel';
import {tourismParty,TOURISM_GUIDE_WAGE} from './townTourism';
import {addressKey,dayAt} from './world';
import {marketPrice,innMealPrice,innRestPrice} from './life';
import {shopPrice} from './homeShop';
import {lodgingFee,pendingLodging} from './homeLodging';
import type {Adventure,Action} from './state';
import type {Text} from './content';

export const BUSINESS_DAYS=28;
export const BUSINESS_CATEGORIES=[...FACILITIES,'market','home-shop','home-lodging','estate','services','tourism','warehouse','outpost','work'] as const;
export type BusinessCategory=typeof BUSINESS_CATEGORIES[number];
export const BUSINESS_NAMES:Record<BusinessCategory,Text>={
 ...FACILITY_NAMES,
 market:['町の市場・行商','Market & peddlers','まちの いちば・ぎょうしょう'],
 'home-shop':['自宅の商店','Home shop','じたくの おみせ'],
 'home-lodging':['自宅の宿泊','Home lodging','じたくの やど'],
 estate:['土地・家・増築','Land, home & expansion','とち・いえ・ぞうちく'],
 services:['飲食・宿・補水','Meals, inns & water','しょくじ・やど・みず'],
 tourism:['観光案内','Visitor services','かんこう あんない'],
 warehouse:['共同資材庫','Civic warehouse','きょうどう しざいこ'],
 outpost:['街道の加工所','Roadside processing','かいどうの かこうじょ'],
 work:['仕事・住民の手伝い','Work & resident assistance','しごと・おてつだい'],
};
export type BusinessCash={received:number;spent:number;entries:number};
export type BusinessRow=BusinessCash&{day:number;town:string;category:BusinessCategory};
export type BusinessAccounts={startedAt:number;rows:BusinessRow[]};
export type BusinessAction={type:'business-start';revision:number};
const empty=():BusinessCash=>({received:0,spent:0,entries:0});
const sum=(a:BusinessCash,b:BusinessCash)=>({received:a.received+b.received,spent:a.spent+b.spent,entries:a.entries+b.entries});
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const validMoney=(cash:BusinessCash)=>integer(cash.received)&&integer(cash.spent)&&integer(cash.entries,1)&&(cash.received>0||cash.spent>0)&&cash.entries-cash.spent<=cash.received;
export function canStartBusiness(s:Adventure){
 return !s.businessAccounts&&s.hp>0&&s.fallenAt===null&&!tutorialActive(s)&&!s.delve&&!s.regionExpedition&&!s.outpostVisit&&!s.journey.expedition;
}
export function startBusiness(s:Adventure,action:BusinessAction){
 if(action.revision!==s.revision||!canStartBusiness(s))return false;
 s.businessAccounts={startedAt:s.time,rows:[]};return true;
}
const key=(r:Pick<BusinessRow,'day'|'town'|'category'>)=>JSON.stringify([r.day,r.town,r.category]);
function append(accounts:BusinessAccounts,row:BusinessRow){
 if(!validMoney(row))return;
 const grand=sum(accounts.rows.reduce(sum,empty()),row);
 if(![grand.received,grand.spent,grand.entries].every(Number.isSafeInteger))return;
 const i=accounts.rows.findIndex(e=>key(e)===key(row));
 if(i<0){accounts.rows.push(row);return;}
 const total=sum(accounts.rows[i],row);
 if(validMoney(total))accounts.rows[i]={...row,...total};
}
// Called only once after a genuinely accepted transition and before rescue
// fees / automatic relocation. The calendar day is the start of that action.
export function recordBusiness(before:Adventure,after:Adventure,action:Action){
 if(!before.businessAccounts||!after.businessAccounts)return;
 const town=addressKey(before.location),day=dayAt(before.time);
 if(!Object.hasOwn(before.knownTowns,town))return;
 const delta=after.gold-before.gold;
 if(!Number.isSafeInteger(delta))return;
 const flows:BusinessRow[]=[];
 const push=(category:BusinessCategory,received:number,spent:number)=>{if(received||spent)flows.push({day,town,category,received,spent,entries:1})};
 const net=(category:BusinessCategory)=>push(category,Math.max(0,delta),Math.max(0,-delta));
 const a=before.facilityLedger?.[town],b=after.facilityLedger?.[town];
 // Use actual gross and fees, including an equal paid commission and receipt.
 // No old cumulative balances and no double count of stall/delivery as market.
 let facilityChanged=false;
 for(const category of FACILITIES){
  const old=a?.[category],now=b?.[category];
  if((now?.jobs??0)>(old?.jobs??0)){
   facilityChanged=true;
   push(category,(now?.gross??0)-(old?.gross??0),(now?.fees??0)-(old?.fees??0));
  }
 }
 if(!facilityChanged&&!before.delve){
  switch(action.type){
   case 'trade':
    if(!action.supply&&!action.stallSale&&action.stallOrder===undefined&&action.stallWorker===undefined){const price=marketPrice(before,action.good,action.sell);push('market',action.sell?price:0,action.sell?0:price);}
    break;
   case 'market-guest':if(action.operation==='trade'&&action.quote!==undefined)push('market',0,action.quote);break;
   case 'home-shop':if(action.operation==='serve'){
    const old=before.workshop[town]?.shop,last=after.workshop[town]?.shop?.at(-1);const q=shopPrice(before.location,action.opened,action.good,action.tier,old);
    if(last?.close?.kind==='sold'&&q)push('home-shop',q.price*last.close.sold,0);
   }break;
   case 'home-lodging':if(action.operation==='collect'&&before.workshop[town]){const stay=pendingLodging(before.workshop[town]);if(stay)push('home-lodging',lodgingFee(stay),0);}break;
   case 'city-land-buy':push('estate',0,action.quote);break;
   case 'yard-expand':case 'yard-expand-large':case 'yard-expand-estate':net('estate');break;
   case 'homestead':if(action.operation==='tax'||action.operation==='expand'||action.operation==='sell-timber')net('estate');break;
   case 'build':if(action.mode==='buy'||action.mode==='upgrade')net('estate');break;
   case 'inn-meal':push('services',0,innMealPrice(before));break;
   case 'rest':if(action.rest==='inn')push('services',0,innRestPrice(before));break;
   case 'field':if(action.operation.kind==='fill')push('services',0,action.operation.id==='water'?2:4);break;
   case 'town-tourism':
    if(action.operation==='welcome'){
     const party=tourismParty(before.location,day);
     push('tourism',party.fee,TOURISM_GUIDE_WAGE);
    }else if(action.operation==='install'||action.operation==='souvenir')net('tourism');
    break;
   case 'town-warehouse':if(['install','process','purchase'].includes(action.operation))net('warehouse');break;
   case 'road-outpost':if(action.operation==='deposit')net('outpost');break;
   case 'life':if(action.activity==='work'||action.activity==='performance')net('work');break;
   case 'social':if(action.verb==='assist')net('work');break;
  }
 }
 // If a future game action combines an unclassified transfer, do not invent
 // attribution. Saving/hydration/other outcomes must not change to fit a ledger.
 if(flows.some(r=>!validMoney(r))||flows.reduce((n,r)=>n+r.received-r.spent,0)!==delta)return;
 for(const row of flows)append(after.businessAccounts,row);
}
export function pruneBusiness(s:Adventure){
 if(!s.businessAccounts)return;
 const cutoff=dayAt(s.time)-BUSINESS_DAYS+1;
 s.businessAccounts.rows=s.businessAccounts.rows.filter(r=>r.day>=cutoff);
}
export function validBusinessAccounts(s:Adventure){
 const a=s.businessAccounts;
 if(a===undefined)return true;
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>k!=='startedAt'&&k!=='rows')||!integer(a.startedAt,0,s.time)||!s.knownTowns||!Array.isArray(a.rows))return false;
 const today=dayAt(s.time),earliest=Math.max(dayAt(a.startedAt),today-BUSINESS_DAYS+1);
 if(a.rows.length>BUSINESS_DAYS*Object.keys(s.knownTowns).length*BUSINESS_CATEGORIES.length)return false;
 const seen=new Set<string>();
 let total=empty(),lastDay=0;
 for(const r of a.rows){
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!['day','town','category','received','spent','entries'].includes(k))||!integer(r.day,earliest,today)||r.day<lastDay||typeof r.town!=='string'||!Object.hasOwn(s.knownTowns,r.town)||!s.knownTowns[r.town]||addressKey(s.knownTowns[r.town])!==r.town||!BUSINESS_CATEGORIES.includes(r.category)||!validMoney(r)||seen.has(key(r)))return false;
  seen.add(key(r));lastDay=r.day;total=sum(total,r);
  if(!Number.isSafeInteger(total.received)||!Number.isSafeInteger(total.spent)||!Number.isSafeInteger(total.entries))return false;
 }
 return true;
}
export function businessPeriod(s:Adventure,span:1|7|28,town?:string){
 const today=dayAt(s.time),first=Math.max(today-span+1,s.businessAccounts?dayAt(s.businessAccounts.startedAt):today);
 const rows=(s.businessAccounts?.rows??[]).filter(r=>r.day>=first&&r.day<=today&&(!town||r.town===town));
 const grouping=(field:'day'|'town'|'category')=>{
  const data=new Map<string|number,BusinessCash>();
  for(const r of rows)data.set(r[field],sum(data.get(r[field])??empty(),r));
  return data;
 };
 const days=grouping('day'),categories=grouping('category'),towns=grouping('town');
 return {first,today,total:rows.reduce(sum,empty()),days:Array.from({length:today-first+1},(_,i)=>({day:today-i,...days.get(today-i)??empty()})),
  categories:BUSINESS_CATEGORIES.filter(c=>categories.has(c)).map(c=>({category:c,...categories.get(c)!})),
  towns:[...towns].map(([town,cash])=>({town:String(town),...cash}))};
}
