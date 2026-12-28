import {GOODS,type Biome,type Good,type Text} from './content';
import {addressKey,dayAt,residentsAt,townAt,type Address} from './world';
import type {Adventure} from './state';

type FestivalSpec={name:Text;produce:Good;craft:Good};
export const FESTIVALS:Record<Biome,FestivalSpec>={
 academy:{name:['学園の朝市','Academy breakfast fair','がくえんの あさいち'],produce:'grain',craft:'ration'},
 grove:{name:['木漏れ日の収穫祭','Grove harvest fair','こもれびの しゅうかくさい'],produce:'berry',craft:'tonic'},
 coast:{name:['潮風の食卓祭','Seabreeze table fair','しおかぜの しょくたくさい'],produce:'fish',craft:'ration'},
 alpine:{name:['峠の灯り祭','Pass lantern fair','とうげの あかりさい'],produce:'vegetable',craft:'lantern'},
 ember:{name:['炉辺の養生祭','Hearth wellness fair','ろばたの ようじょうさい'],produce:'herb',craft:'tonic'},
 sky:{name:['空港の花市','Skyport flower fair','くうこうの はないち'],produce:'honey',craft:'seed'},
};
export type FestivalVisit={week:number;mode:'sale'|'share'};
export type FestivalHistory=Record<string,FestivalVisit>;
export function festivalOffer(address:Address,time:number){
 const day=dayAt(time),week=Math.floor((day-1)/7),weekday=(day-1)%7;
 const spec=FESTIVALS[townAt(address).biome];
 const host=residentsAt(address).find(r=>r.role==='host')!;
 return {...spec,week,open:weekday<2,daysUntil:weekday<2?0:7-weekday,
   price:Math.floor((GOODS[spec.produce].price*2+GOODS[spec.craft].price)*.75)+3,host};
}
export function festivalAvailable(s:Adventure){
 const offer=festivalOffer(s.location,s.time),visit=s.festivalHistory?.[addressKey(s.location)];
 return {...offer,visit:visit?.week===offer.week?visit:undefined,
   stocked:s.goods[offer.produce]>=2&&s.goods[offer.craft]>=1};
}
export function validFestivalHistory(value:unknown,known:Record<string,Address>,time:number){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.entries(value).every(([key,visit])=>{
  if(!Object.hasOwn(known,key)||addressKey(known[key])!==key||!visit||typeof visit!=='object'||Array.isArray(visit))return false;
  const v=visit as FestivalVisit;
  return Number.isSafeInteger(v.week)&&v.week>=0&&v.week<=Math.floor((dayAt(time)-1)/7)&&(v.mode==='sale'||v.mode==='share');
 });
}
