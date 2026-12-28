import {propFor} from './plot';
import {SEASONS,seasonAt} from './journeyContent';
import type {Garden} from './state';

// One managed colony per dwelling, independent of prop placement/removal.
// A completed cycle waits for the player, never accumulates unattended output.
export type ApiaryCycle={started:number;ready:number;yield:number};
const BLOOMS=new Set([10000080,10000264]); // plum tree and wildflower patch
export const APIARY_PROP=10000072;
export const isApiaryProp=(id:number|undefined)=>id===APIARY_PROP||id===20000188;
export function apiaryFacilities(home:Garden|undefined){
 const ids=new Set(home?.plot?.map(stack=>propFor(stack.at(-1)??-1)?.id));
 return {hive:[...ids].some(isApiaryProp),flowers:[...BLOOMS].some(id=>ids.has(id))};
}
export function apiaryPlan(time:number,flowers:boolean){
 const season=seasonAt(time);
 return {hours:season===SEASONS[3]?36:season===SEASONS[1]?30:24,yield:flowers?2:1};
}
export function validApiary(value:unknown,time:number){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const c=value as ApiaryCycle;
 if(!Number.isSafeInteger(c.started)||c.started<0||c.started>=time||!Number.isSafeInteger(c.ready)||!Number.isSafeInteger(c.yield)||![1,2].includes(c.yield))return false;
 return c.ready===c.started+apiaryPlan(c.started,c.yield===2).hours;
}
