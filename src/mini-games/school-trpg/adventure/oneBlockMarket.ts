import type { OneBlock,Material,ResidentId } from './oneBlockState';
import { islandDay,nearFixture,stockLimit,residentRoutine,near } from './oneBlockState';
import {islandNear} from './oneBlockArchitecture';
import {TRAVEL_REGIONS,TICKET_LIMIT,type TravelRegion,type ExpeditionReceipt} from './oneBlockExpedition';

export type MarketOffer={give:Material;cost:number;get:Material;amount:number};
export type ResidentRequest={region:TravelRegion;give:Material;cost:number;tickets:number};
export type MarketAction={type:'market-trade';region:TravelRegion;slot:0|1}|{type:'market-request';id:ResidentId};
export type MarketKey=`${TravelRegion}:${0|1}`|`resident:${ResidentId}`;
export type MarketReceipt={serial:number;day:number;key:MarketKey;region:TravelRegion;give:Material;cost:number;get?:Material;amount?:number;tickets?:number};
export type IslandMarket={known:TravelRegion[];uses:Partial<Record<MarketKey,number>>;serial:number;trades:number;requests:number;receipts:MarketReceipt[]};
const RECENT=8;
const REGION_OFFERS:Record<TravelRegion,readonly [readonly [MarketOffer,MarketOffer],readonly [MarketOffer,MarketOffer]]>={
 grove:[[{give:'grain',cost:2,get:'wood',amount:4},{give:'stone',cost:3,get:'wood',amount:5}],[{give:'soil',cost:4,get:'seed',amount:3},{give:'grain',cost:2,get:'seed',amount:3}]],
 coast:[[{give:'plank',cost:2,get:'soil',amount:6},{give:'wood',cost:3,get:'soil',amount:6}],[{give:'stone',cost:3,get:'grain',amount:4},{give:'seed',cost:3,get:'grain',amount:5}]],
 alpine:[[{give:'plank',cost:2,get:'stone',amount:5},{give:'grain',cost:3,get:'stone',amount:6}],[{give:'wood',cost:3,get:'stone',amount:4},{give:'soil',cost:4,get:'stone',amount:3}]],
};
const REQUESTS:Record<ResidentId,Record<TravelRegion,Omit<ResidentRequest,'region'>>>={
 koharu:{grove:{give:'seed',cost:2,tickets:1},coast:{give:'grain',cost:3,tickets:2},alpine:{give:'stone',cost:3,tickets:2}},
 sora:{grove:{give:'wood',cost:3,tickets:2},coast:{give:'soil',cost:5,tickets:2},alpine:{give:'stone',cost:4,tickets:2}},
};
const IDS=['koharu','sora'] as const;
export const marketKey=(region:TravelRegion,slot:0|1):MarketKey=>`${region}:${slot}`;
export const requestKey=(id:ResidentId):MarketKey=>`resident:${id}`;
export function freshMarket(receipts:readonly ExpeditionReceipt[]=[]):IslandMarket{
 return {known:TRAVEL_REGIONS.filter(region=>receipts.some(r=>r.region===region&&r.collected.length>0)),uses:{},serial:0,trades:0,requests:0,receipts:[]};
}
export const regionalOffer=(region:TravelRegion,slot:0|1,day:number):MarketOffer=>REGION_OFFERS[region][slot][day%2];
export function residentRequest(s:OneBlock,id:ResidentId):ResidentRequest|null{
 const choices=TRAVEL_REGIONS.filter(r=>s.market.known.includes(r));
 if(!choices.length||s.residents[id]?.joinedAt===undefined)return null;
 const region=choices[(islandDay(s)+(id==='sora'?1:0))%choices.length];
 return {region,...REQUESTS[id][region]};
}
export function marketTransition(s:OneBlock,a:MarketAction):OneBlock{
 if(s.activeTrip||s.activeDefense||!s.successfulTrips)return s;
 const day=islandDay(s);
 let receipt:Omit<MarketReceipt,'serial'|'day'>;
 if(a.type==='market-trade'){
  if(!TRAVEL_REGIONS.includes(a.region)||!(a.slot===0||a.slot===1)||!s.market.known.includes(a.region)||!nearFixture(s,'dock'))return s;
  const offer=regionalOffer(a.region,a.slot,day),key=marketKey(a.region,a.slot);
  if(s.market.uses[key]===day||s.stock[offer.give]<offer.cost||s.stock[offer.get]+offer.amount>stockLimit(s))return s;
  receipt={key,region:a.region,...offer};
 }else{
  if(!IDS.includes(a.id))return s;
  const resident=s.residents[a.id],routine=residentRoutine(s,a.id),request=residentRequest(s,a.id),key=requestKey(a.id);
  if(!resident||resident.joinedAt===undefined||resident.trust<2||!routine?.present||!islandNear(s,s.player,routine.position)||!request||
     s.market.uses[key]===day||s.stock[request.give]<request.cost||s.tickets+request.tickets>TICKET_LIMIT)return s;
  receipt={key,...request};
 }
 const n=structuredClone(s);n.revision++;
 n.stock[receipt.give]-=receipt.cost;n.market.uses[receipt.key]=day;
 if(a.type==='market-trade'){
  n.stock[receipt.get!]+=receipt.amount!;n.market.trades++;
  n.log=['地上の商人と資材を交換した。今日のこの品は売り切れ。','Exchanged supplies with a ground merchant. This offer is sold out today.','ちじょうの しょうにんと こうかんした。きょうは うりきれ。'];
 }else{
  n.tickets+=receipt.tickets!;n.residents[a.id]!.trust=Math.min(5,n.residents[a.id]!.trust+1);n.market.requests++;
  n.log=['住人の依頼を届けた。お礼に航路券を受け取った。','Delivered a resident request and earned travel tickets.','じゅうにんに とどけた。おれいに こうろけんを もらった。'];
 }
 n.market.receipts=[...n.market.receipts,{serial:++n.market.serial,day,...receipt}].slice(-RECENT);
 return n;
}
const int=(v:unknown,min=0,max=1e9)=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const keys:MarketKey[]=[...TRAVEL_REGIONS.flatMap(r=>[marketKey(r,0),marketKey(r,1)]),...IDS.map(requestKey)];
export function validMarket(s:OneBlock):boolean{
 const m=s.market,day=islandDay(s);
 if(!m||typeof m!=='object'||!Array.isArray(m.known)||new Set(m.known).size!==m.known.length||
   !m.known.every(r=>TRAVEL_REGIONS.includes(r))||m.known.length>s.successfulTrips||!s.receipts.every(r=>!r.collected.length||m.known.includes(r.region))||
   !m.uses||typeof m.uses!=='object'||Array.isArray(m.uses)||!Object.entries(m.uses).every(([k,v])=>keys.includes(k as MarketKey)&&int(v,1,day))||
   !int(m.serial)||!int(m.trades)||!int(m.requests)||m.trades+m.requests!==m.serial||!Array.isArray(m.receipts)||m.receipts.length!==Math.min(m.serial,RECENT))return false;
 if(m.serial===0&&Object.keys(m.uses).length)return false;
 const seen=new Set<string>();
 const latest=new Map<MarketKey,number>();
 for(const r of m.receipts)if(r&&typeof r==='object')latest.set(r.key,r.day);
 if([...latest].some(([key,value])=>m.uses[key]!==value)||m.trades<m.receipts.filter(r=>typeof r?.key==='string'&&!r.key.startsWith('resident:')).length||
   m.requests<m.receipts.filter(r=>typeof r?.key==='string'&&r.key.startsWith('resident:')).length)return false;
 return m.receipts.every((r,i)=>{
  if(!r||r.serial!==m.serial-m.receipts.length+i+1||!int(r.day,1,day)||i>0&&r.day<m.receipts[i-1].day||!keys.includes(r.key)||!m.known.includes(r.region)||
    (m.uses[r.key]??0)<r.day||seen.has(r.key+'@'+r.day))return false;
  seen.add(r.key+'@'+r.day);
  const [kind,value]=r.key.split(':');
  if(kind==='resident'){
   const request=REQUESTS[value as ResidentId]?.[r.region];
   return !!request&&s.residents[value as ResidentId]?.joinedAt!==undefined&&r.give===request.give&&r.cost===request.cost&&r.tickets===request.tickets&&r.get===undefined&&r.amount===undefined;
  }
  const offer=regionalOffer(r.region,Number(value) as 0|1,r.day);
  return kind===r.region&&r.give===offer.give&&r.cost===offer.cost&&r.get===offer.get&&r.amount===offer.amount&&r.tickets===undefined;
 });
}
