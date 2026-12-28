import {GOODS,type Biome,type Good,type Text} from './content';
import {dailyCache} from './cacheTrail';
import {dailyEcology} from './ecology';
import {dailyShelter} from './shelter';
import {dailyTraveler} from './traveler';
import {landmarkCell} from './landmarks';
import {routeSurvey} from './routeSurvey';
import {rareSite} from './rareHarvest';
import {grid,landscape,neighbors,worldCell} from './landscape';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath,validTrailCell} from './outdoor';
import {changeStanding} from './factions';
import {advance,awardExperience,note,type Adventure} from './state';
import {addressKey,dayAt,hash,townAt,type Address} from './world';

type FreightSpec={title:Text;depot:Text;receiver:Text;good:Good;art:number;receiverArt:number};
export const FREIGHT_REGIONS={
 academy:{title:['温室の種便','Glasshouse seed delivery','おんしつの たねびん'],depot:['温室の荷積み場','Glasshouse loading dock','おんしつの にづみば'],receiver:['通学路の苗店','Roadside nursery','つうがくろの なえや'],good:'seed',art:40,receiverArt:10},
 grove:{title:['薬草の森便','Forest herb delivery','やくそうの もりびん'],depot:['森番の荷積み場','Ranger loading point','もりばんの にづみば'],receiver:['森の薬園','Woodland garden','もりの やくえん'],good:'herb',art:40,receiverArt:7},
 coast:{title:['鮮魚の浜便','Coastal fish delivery','せんぎょの はまびん'],depot:['朝市の集荷場','Morning market depot','あさいちの しゅうかじょう'],receiver:['浜辺の魚店','Shore fish stall','はまべの さかなや'],good:'fish',art:40,receiverArt:10},
 alpine:{title:['鉱石の峠便','Mountain ore delivery','こうせきの とうげびん'],depot:['峠の鉱石荷積み場','Pass ore depot','とうげの にづみば'],receiver:['山道の鍛冶店','Mountain smithy','やまみちの かじや'],good:'ore',art:40,receiverArt:30},
 ember:{title:['谷の魔糸便','Canyon moonthread delivery','たにの まいとびん'],depot:['谷の荷積み場','Canyon loading point','たにの にづみば'],receiver:['谷の織物店','Canyon textile stall','たにの おりものや'],good:'thread',art:40,receiverArt:23},
 sky:{title:['雲辺の穀物便','Cloudside grain delivery','くもべの こくもつびん'],depot:['雲辺の穀物集荷場','Cloudside grain depot','くもべの にづみば'],receiver:['空橋の茶店','Skybridge tea stall','そらばしの ちゃみせ'],good:'grain',art:40,receiverArt:10},
} satisfies Record<Biome,FreightSpec>;
export type FreightRecord={place:Address;day:number;through:number;startedAt:number;deadline:number;start:number;destination:number;cell:number;steps:number;status:'carrying'|'delivered'|'expired'};
export type FreightAction={type:'trail-freight';operation:'accept'|'deliver';day:number;cell:number}|{type:'trail-freight-step';cell:number;from:number};
export const freightRecord=(s:Adventure)=>s.fieldwork.freights?.[townAt(s.location).biome];
export function freightHere(s:Adventure){
 const r=freightRecord(s);return r?.status==='carrying'&&r.deadline>=s.time&&addressKey(r.place)===addressKey(s.location)?r:undefined;
}
export const freightPay=(spec:FreightSpec)=>GOODS[spec.good].price*2+7;
export const freightStepHours=4;
export const freightWindow=12;
const dist=(a:number,b:number)=>{const p=grid(a),q=grid(b);return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)};
export function freightOffer(s:Adventure){
 const biome=townAt(s.location).biome,day=dayAt(s.time),spec=FREIGHT_REGIONS[biome],r=freightRecord(s);
 if(r?.status==='carrying'||r&&r.through>=day)return null;
 const base={...s,surfaceClears:undefined,fieldwork:{...s.fieldwork,ecology:undefined,travelers:undefined,shelters:undefined,caches:undefined,routeSurveys:undefined}};
 const hunt=dailySurface(base),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
 const map=landscape(biome,s.location.x,s.location.y),reachable=new Set([12]);
 for(const i of reachable)for(const n of neighbors(i))if(map.available(n)&&!blocked.has(n))reachable.add(n);
 const cache=dailyCache(base),survey=routeSurvey(base),rare=rareSite(s),activeCache=dailyCache(s),activeSurvey=routeSurvey(s);
 const exclude=new Set([hunt?.cell,landmarkCell(s),dailyEcology(base)?.cell,dailyShelter(base)?.cell,dailyTraveler(base)?.cell,cache?.sign,cache?.cache,survey?.station,survey?.destination,rare?.cell,
  dailyEcology(s)?.cell,dailyShelter(s)?.cell,dailyTraveler(s)?.cell,activeCache?.sign,activeCache?.cache,activeSurvey?.cell,s.surfaceTrip?.cell,s.ecologyTrail?.cell,s.travelerTrail?.cell,s.shelterTrail?.cell,
  worldCell(2,-10),worldCell(-10,2),worldCell(14,2),worldCell(2,14)]);
 const key=addressKey(s.location)+'/freight/'+day;
 const candidates=[...reachable].filter(i=>i>=25&&!exclude.has(i)&&dist(i,12)>=4&&dist(i,12)<=9).sort((a,b)=>hash(key+'/'+a)-hash(key+'/'+b));
 for(const start of candidates){
  const destination=candidates.find(i=>dist(start,i)>=6&&dist(start,i)<=9&&surfaceTrailPath(map,start,i,blocked).length>=6&&surfaceTrailPath(map,start,i,blocked).length<=14);
  if(destination!==undefined)return {biome,day,start,destination,spec};
 }
 return null;
}
export function applyTrailFreight(s:Adventure,a:FreightAction){
 if(s.delve)return false;
 const r=freightHere(s),biome=townAt(s.location).biome,spec=FREIGHT_REGIONS[biome];
 if(a.type==='trail-freight-step'){
  if(!r||r.cell!==a.from||!neighbors(r.cell).includes(a.cell))return false;
  const map=landscape(biome,s.location.x,s.location.y),hunt=dailySurface(s);
  if(!map.available(a.cell)||hunt&&surfaceEncounterMembers(hunt).some(m=>m.cell===a.cell))return false;
  r.cell=a.cell;r.steps++;
  if(r.steps%freightStepHours===0)advance(s,1);
  return true;
 }
 if(a.operation==='accept'){
  const offer=freightOffer(s);if(!offer||offer.day!==a.day||offer.start!==a.cell||s.goods[spec.good]<2)return false;
  s.goods[spec.good]-=2;advance(s,1);
  (s.fieldwork.freights??={})[biome]={place:{...s.location},day:a.day,through:dayAt(s.time),startedAt:s.time,deadline:s.time+freightWindow,start:offer.start,destination:offer.destination,cell:offer.start,steps:0,status:'carrying'};
  note(s,[spec.title[0]+'の荷物を積み込んだ。指定の荷受け場へ届けよう。','Loaded '+spec.title[1]+'. Make your way to the receiving point.'],'good');
  return true;
 }
 if(a.operation!=='deliver'||!r||r.day!==a.day||a.cell!==r.destination||r.cell!==r.destination||r.steps<dist(r.start,r.destination)||s.time>r.deadline)return false;
 advance(s,1);s.gold+=freightPay(spec);changeStanding(s,biome,1);awardExperience(s,4);r.status='delivered';r.through=dayAt(s.time);
 note(s,[spec.title[0]+'を完納。+'+freightPay(spec)+' G','Delivered '+spec.title[1]+'. +'+freightPay(spec)+' G'],'good');
 return true;
}
export function expireFreights(s:Adventure,defeated:boolean){
 for(const r of Object.values(s.fieldwork.freights??{}))if(r?.status==='carrying'&&(s.time>r.deadline||defeated)){
  r.status='expired';r.through=dayAt(s.time);
  note(s,defeated?['運搬が中断された。運賃を受け取れない。','Freight was interrupted; no delivery fee was earned.']:['荷物の引き渡し期限を過ぎた。運賃は受け取れない。','Freight expired; no delivery fee was earned.'],'risk');
 }
}
export function validFreightRecord(r:FreightRecord,biome:Biome,time:number,validAddress:(p:Address)=>boolean){
 const integer=(n:number,min:number,max:number)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 if(!r||!validAddress(r.place)||townAt(r.place).biome!==biome||!integer(r.day,1,dayAt(time))||!integer(r.through,r.day,dayAt(time))||!integer(r.startedAt,1,time)||dayAt(r.startedAt)<r.day||dayAt(r.startedAt)>r.day+1||r.deadline!==r.startedAt+freightWindow||!['carrying','delivered','expired'].includes(r.status)||!integer(r.steps,0,freightWindow*freightStepHours+freightStepHours)||![r.start,r.destination,r.cell].every(validTrailCell)||r.start<25||r.destination<25||dist(r.start,r.destination)<6||dist(r.start,r.destination)>9||r.steps<dist(r.start,r.cell)||r.startedAt+Math.floor(r.steps/freightStepHours)>time)return false;
 if(r.status==='carrying'&&(time>r.deadline||r.through!==dayAt(r.startedAt))||r.status==='delivered'&&r.cell!==r.destination)return false;
 const map=landscape(biome,r.place.x,r.place.y);
 return [r.start,r.destination,r.cell].every(map.available)&&map.path(r.start,r.destination).length>0&&map.path(r.start,r.cell).length<=r.steps&&(r.steps-dist(r.start,r.cell))%2===0;
}
