// Optional private market notebook, independent of inventory and existing rewards.
import {GOOD_IDS, type Good} from './content';
import type {Adventure} from './state';
import {addressKey} from './world';
type Prices=Record<Good,{buy:number;sell:number}>;
type Quote=(s:Adventure,g:Good,sell:boolean)=>number;
export type MarketJournal={quotes:{town:string;at:number;prices:Prices}[];receipts:{town:string;at:number;good:Good;sell:boolean;price:number}[]};
export type MarketJournalAction={type:'market-journal';town:string;revision:number};
export function observeMarket(s:Adventure,a:MarketJournalAction,quote:Quote){
 const town=addressKey(s.location);
 if(a.town!==town||!Object.hasOwn(s.knownTowns,town)||a.revision!==s.revision||s.delve||s.fallenAt!==null||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.riverTrail||s.outpostVisit||s.regionExpedition||s.journey.expedition)return false;
 const journal=s.marketJournal??{quotes:[],receipts:[]};
 const previous=journal.quotes.find(q=>q.town===town);
 const prices=Object.fromEntries(GOOD_IDS.map(g=>[g,{buy:quote(s,g,false),sell:quote(s,g,true)}])) as Prices;
 if(previous?.at===s.time&&JSON.stringify(previous.prices)===JSON.stringify(prices))return false;
 journal.quotes=[{town,at:s.time,prices},...journal.quotes.filter(q=>q.town!==town)].slice(0,8);
 s.marketJournal=journal;return true;
}
export function recordMarketTrade(s:Adventure,good:Good,sell:boolean,price:number){
 if(!s.marketJournal)return;
 s.marketJournal.receipts=[{town:addressKey(s.location),at:s.time,good,sell,price},...s.marketJournal.receipts].slice(0,24);
}
export function marketCashflow(receipts:MarketJournal['receipts']){
 return receipts.reduce((a,r)=>({spent:a.spent+(r.sell?0:r.price),received:a.received+(r.sell?r.price:0)}),{spent:0,received:0});
}
export function validMarketJournal(s:Adventure){
 const j=s.marketJournal;if(j===undefined)return true;
 const time=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=s.time;
 const money=(n:number)=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
 const town=(k:string)=>typeof k==='string'&&Object.hasOwn(s.knownTowns,k);
 if(!j||typeof j!=='object'||Array.isArray(j)||!Object.keys(j).every(k=>k==='quotes'||k==='receipts')||!s.knownTowns||!Array.isArray(j.quotes)||!Array.isArray(j.receipts)||!j.quotes.length||j.quotes.length>8||j.receipts.length>24)return false;
 if(new Set(j.quotes.map(q=>q?.town)).size!==j.quotes.length)return false;
 return j.quotes.every((q,i)=>q&&Object.keys(q).every(k=>['town','at','prices'].includes(k))&&town(q.town)&&time(q.at)&&(i===0||q.at<=j.quotes[i-1].at)&&q.prices&&typeof q.prices==='object'&&!Array.isArray(q.prices)&&Object.keys(q.prices).length===GOOD_IDS.length&&GOOD_IDS.every(g=>{const p=q.prices[g];return Object.hasOwn(q.prices,g)&&p&&Object.keys(p).every(k=>k==='buy'||k==='sell')&&money(p.buy)&&money(p.sell)&&p.buy>p.sell;}))&&j.receipts.every((r,i)=>r&&Object.keys(r).every(k=>['town','at','good','sell','price'].includes(k))&&town(r.town)&&time(r.at)&&(i===0||r.at<=j.receipts[i-1].at)&&GOOD_IDS.includes(r.good)&&typeof r.sell==='boolean'&&money(r.price));
}
