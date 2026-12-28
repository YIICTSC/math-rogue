import {propFor} from './plot';
import {SEASONS,seasonAt} from './journeyContent';
import type {Garden} from './state';

export const NEST_PROP=10000152, FEED_PROP=10000148, HEN_PRICE=8;
export type HenCycle={ready:number;eggs:number};
export type Hens={count:number;comfort:number;cared:number;cycle?:HenCycle};
export function henFacilities(home:Garden|undefined){
 const placed=home?.plot?.map(stack=>propFor(stack.at(-1)??-1)?.id)??[];
 const rack=placed.includes(FEED_PROP);
 const nests=placed.filter(id=>id===NEST_PROP).length;
 return {rack,nests,capacity:rack?Math.min(nests,home?.level??1,2):0};
}
// Comfort gently drifts down after two days without care; never illness or loss.
export function henComfort(hens:Hens,time:number){
 return Math.max(1,hens.comfort-Math.floor(Math.max(0,time-hens.cared)/48));
}
export function henPlan(hens:Hens,time:number){
 const comfort=Math.min(3,henComfort(hens,time)+1);
 const season=seasonAt(time);
 const hours=season===SEASONS[3]?30:season===SEASONS[1]?22:season===SEASONS[2]?16:18;
 return {hours,comfort,eggs:hens.count+Number(comfort===3)};
}
export function validHens(value:unknown,time:number){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const h=value as Hens;
 if(!Number.isSafeInteger(h.count)||h.count<1||h.count>2||!Number.isSafeInteger(h.comfort)||h.comfort<1||h.comfort>3||
   !Number.isSafeInteger(h.cared)||h.cared<0||h.cared>=time)return false;
 if(h.cycle===undefined)return true;
 if(!h.cycle||!Number.isSafeInteger(h.cycle.eggs)||!Number.isSafeInteger(h.cycle.ready))return false;
 const s=seasonAt(h.cared),hours=s===SEASONS[3]?30:s===SEASONS[1]?22:s===SEASONS[2]?16:18;
 return h.cycle.eggs===h.count+Number(h.comfort===3)&&h.cycle.ready===h.cared+hours;
}
