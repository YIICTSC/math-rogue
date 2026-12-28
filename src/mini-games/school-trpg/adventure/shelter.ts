import { type Biome, type Text } from './content';
import { dailyEcology } from './ecology';
import { fieldSkill } from './frontierState';
import { applyField } from './frontierActions';
import { seasonAt } from './journeyContent';
import { grid, landscape, neighbors, worldCell } from './landscape';
import { landmarkCell } from './landmarks';
import { canEat, useSupply } from './life';
import { dailySurface, surfaceEncounterMembers, validTrailCell } from './outdoor';
import { advance, maxFocus, maxHp, missedMeals, note, recover, spendGoods, type Adventure } from './state';
import { dailyTraveler } from './traveler';
import { addressKey, atOffset, dayAt, hash, isNight, townAt, weatherIndexAt, type Address } from './world';

export const SHELTERS={
 academy:{title:['鐘灯の休憩所','Belfry rest station','かねあかりの きゅうけいじょ'],hint:['鐘の道を見渡せる休憩所。街道を確かめてから出発できる。','A rest station overlooking the bell road, where travelers check directions.','かねの みちを みわたせる きゅうけいじょ。'],prop:9,size:100,anchor:.754},
 grove:{title:['木陰の休憩所','Woodland shelter','こかげの きゅうけいじょ'],hint:['林の木陰で雨風を避け、旅の支度を整えられる。','A shaded woodland stop for shelter and preparation.','きかげで あめかぜを よけ、したくを する。'],prop:15,size:82,anchor:.807},
 coast:{title:['浜風の休憩所','Shore shelter','はまかぜの きゅうけいじょ'],hint:['入り江の外れ。海風を避けて持参の水と食事を取れる。','A sheltered spot on the inlet for your carried food and water.','いりえで みずと しょくじを とれる。'],prop:62,size:82,anchor:.758},
 alpine:{title:['雪笛の避難所','Snowflute shelter','ゆきぶえの ひなんじょ'],hint:['峠の積み石に守られた場所。冷えた体を休める。','A refuge by the pass cairn to rest in the cold.','つみいしの そばで からだを やすめる。'],prop:71,size:82,anchor:.797},
 ember:{title:['火花の休憩所','Spark Valley shelter','ひばなの きゅうけいじょ'],hint:['冷えた岩陰でひと息入れ、荷物や進路を確かめられる。','A cool refuge behind the rocks to check supplies and the route.','いわかげで にもつや みちを かくにんする。'],prop:70,size:84,anchor:.781},
 sky:{title:['風待ちの休憩所','Windwatch rest station','かぜまちの きゅうけいじょ'],hint:['風除けの灯りが目印。次の道を記録してから出かけよう。','A sheltered lamp marks a place to prepare the next road.','あかりの そばで つぎの みちを きろくする。'],prop:1,size:94,anchor:.877},
} satisfies Record<Biome,{title:Text;hint:Text;prop:number;size:number;anchor:number}>;
export type ShelterChoice='rest'|'meal'|'scout';
export type ShelterRecord={place:Address;cell:number;day:number;through:number;choice:ShelterChoice;visits:number;route?:Address;discount?:1|2;readyUntil?:number;used?:true};
export type ShelterTrail={location:Address;cell:number;day:number;event:boolean};
export type ShelterAction={type:'shelter';cell:number;day:number;event:boolean;choice:ShelterChoice;direction?:number};
export const shelterRecord=(s:Adventure)=>s.fieldwork.shelters?.[townAt(s.location).biome];
export const shelterTrailHere=(s:Adventure)=>s.shelterTrail&&addressKey(s.shelterTrail.location)===addressKey(s.location)?s.shelterTrail:undefined;
export function shelterPlan(s:Adventure){
 const season=seasonAt(s.time),harsh=s.frontier.rules.weather&&(weatherIndexAt(s.location,s.time)===1||season.travel>0);
 return {harsh,restHours:3+Number(harsh),mealHours:1+Number(harsh),scoutHours:fieldSkill(s,'wayfinding')?1:2,
  canRest:s.goods.fieldKit>=1&&missedMeals(s)<2&&(s.hp<maxHp(s)||s.focus<maxFocus(s)||s.fatigue>0),
  canMeal:s.goods.ration>=1&&s.frontier.liquids.water>=1&&canEat(s),
  canScout:s.goods.lantern>=1};
}
export const shelterDiscount=(s:Adventure,to:Address):1|2=>s.frontier.rules.weather&&(weatherIndexAt(to,s.time)===1||isNight(s.time)||seasonAt(s.time).travel>0)?2:1;
export function preparedShelterRoute(s:Adventure,to:Address){
 const r=shelterRecord(s);
 return r?.choice==='scout'&&!r.used&&r.route&&addressKey(r.place)===addressKey(s.location)&&addressKey(r.route)===addressKey(to)&&
  r.through===dayAt(s.time)&&s.time<=r.readyUntil! ? r : undefined;
}
export function consumeShelterRoute(s:Adventure,from=s.location){
 const r=s.fieldwork.shelters?.[townAt(from).biome];
 if(r?.choice==='scout'&&!r.used&&addressKey(r.place)===addressKey(from))r.used=true;
}
export function dailyShelter(s:Adventure){
 const location=s.location,day=dayAt(s.time),biome=townAt(location).biome;
 if((shelterRecord(s)?.through??0)>=day)return null;
 const base={...s,followers:[],surfaceClears:undefined,fieldwork:{...s.fieldwork,ecology:undefined,travelers:undefined}};
 const map=landscape(biome,location.x,location.y),hunt=dailySurface(base),ecology=dailyEcology(base),traveler=dailyTraveler(base);
 const blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(r=>r.cell):[]),reach=new Set([12]);
 for(const i of reach)for(const n of neighbors(i))if(map.available(n)&&!blocked.has(n))reach.add(n);
 const exclude=new Set([landmarkCell(s),hunt?.cell,ecology?.cell,traveler?.cell,worldCell(2,-10),worldCell(-10,2),worldCell(14,2),worldCell(2,14)]);
 const seed=hash(addressKey(location)+'/shelter/'+day),trees=new Set(map.trees);
 const choices=[...reach].flatMap(cell=>{
  const p=grid(cell),distance=Math.abs(p.x-2)+Math.abs(p.y-2);
  if(cell<25||distance<4||distance>9||exclude.has(cell))return [];
  const open=neighbors(cell).filter(n=>reach.has(n)&&!exclude.has(n)).length;
  if(open<2)return [];
  return [{cell,score:neighbors(cell).some(n=>trees.has(n))?4:open,tie:hash(seed+'/'+cell)}];
 }).sort((a,b)=>b.score-a.score||a.tie-b.tie);
 return choices.length?{location,day,biome,cell:choices[0].cell,site:SHELTERS[biome]}:null;
}
export function applyShelter(s:Adventure,a:ShelterAction){
 if(s.delve||typeof a.event!=='boolean'||!['rest','meal','scout'].includes(a.choice))return false;
 const site=dailyShelter(s),plan=shelterPlan(s);
 if(!site||site.cell!==a.cell||site.day!==a.day)return false;
 const before=shelterRecord(s);
 let route:Address|undefined,discount:1|2|undefined,readyUntil:number|undefined;
 if(a.choice==='rest'){
  if(a.direction!==undefined||!plan.canRest||!spendGoods(s,{fieldKit:1}))return false;
  advance(s,plan.restHours);recover(s,9,4);s.fatigue=Math.max(0,s.fatigue-3);
  note(s,['野営道具を使い、風を避けて休んだ。','You use a camp kit and rest under shelter.'],'good');
 }else if(a.choice==='meal'){
  if(a.direction!==undefined||!plan.canMeal||!useSupply(s,'ration')||!applyField(s,{kind:'drink',id:'water'}))return false;
  advance(s,plan.mealHours);
  note(s,['持参の食事と水を取り、旅の支度を整えた。','You eat and drink your packed supplies at the shelter.'],'good');
 }else{
  if(!Number.isInteger(a.direction)||a.direction!<0||a.direction!>=4||!plan.canScout||!spendGoods(s,{lantern:1}))return false;
  route=atOffset(s.location,a.direction!);
  discount=shelterDiscount(s,route);advance(s,plan.scoutHours);readyUntil=s.time+12;
  note(s,[townAt(route).name[0]+'への道を記した。今日の次の出発に使える。','Marked the road to '+townAt(route).name[1]+'. Use it on your next departure today.'],'good');
 }
 (s.fieldwork.shelters??={})[site.biome]={place:{...site.location},cell:site.cell,day:site.day,through:dayAt(s.time),choice:a.choice,visits:(before?.visits??0)+1,...(route?{route,discount,readyUntil}: {})};
 s.shelterTrail={location:{...site.location},cell:site.cell,day:site.day,event:a.event};
 return true;
}
export function validShelterRecord(r:ShelterRecord,biome:Biome,day:number,time:number,validAddress:(p:Address)=>boolean){
 if(!r||!validAddress(r.place)||townAt(r.place).biome!==biome||!validTrailCell(r.cell)||r.cell<25||!Number.isSafeInteger(r.day)||r.day<1||r.day>day||
 !Number.isSafeInteger(r.through)||r.through<r.day||r.through>day||!Number.isSafeInteger(r.visits)||r.visits<1||r.visits>r.day||!landscape(biome,r.place.x,r.place.y).available(r.cell))return false;
 if(r.choice==='scout')return Boolean(r.route&&validAddress(r.route)&&[0,1,2,3].some(d=>addressKey(atOffset(r.place,d))===addressKey(r.route!))&&
 (r.discount===1||r.discount===2)&&Number.isSafeInteger(r.readyUntil)&&r.readyUntil!>=12&&r.readyUntil!<=time+12&&dayAt(r.readyUntil!-12)===r.through&&(r.used===undefined||r.used===true));
 return (r.choice==='rest'||r.choice==='meal')&&r.route===undefined&&r.discount===undefined&&r.readyUntil===undefined&&r.used===undefined;
}
