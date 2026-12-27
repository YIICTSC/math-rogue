const globals=['phase','ticks','level','trial','untimed','reason','budget','gate','r1x','r1y','r2x','r2y','wx','wy','cpunext','cpuperiod','cpuactions','cpulast','left','score'] as const;
const sides=['x','y','gauge','head','len','sel','hand0','hand1','hand2','hand3','prev','consumed','filed','prepared','records','fifo0','fifo1','nstand','removed','placed','accepted','placements','bonuses','draws','spent','moves','blocked','rejected','started','event','dead','occupancy','count','stock','selected','tag'] as const;
export type NotchField=typeof globals[number]|`h${typeof sides[number]}`|`c${typeof sides[number]}`;
export const fields:readonly NotchField[]=[...globals,...sides.map(k=>`h${k}` as const),...sides.map(k=>`c${k}` as const)];
export type NotchState=Record<NotchField,number>;
export type NotchCore={notch_begin:(stage:number,trial:number,untimed:number)=>void;notch_tick:(mask:number)=>number;notch_get:(field:number)=>number};
export type NotchPalette='original'|'pocket';
export type NotchScene='title'|'guide'|'levels'|'field'|'complete';
export type NotchSave={stage:number;history:number[]};
export const targets=[0,0,1,2,3,4,1,2,0,3,4,1,2] as const;
export const tags=[0,1,0,0,2,0,1,2,2,1,2,2,1] as const;
export const tagOf=(level:number,id:number)=>(tags[id]+level%3)%3;
export async function openNotch(url:string,signal:AbortSignal):Promise<NotchCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Missing research race core');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const e=instance.exports as unknown as NotchCore;
 if(typeof e.notch_begin!=='function'||typeof e.notch_tick!=='function'||typeof e.notch_get!=='function')throw new Error('Invalid research race core');return e;
}
export function readNotch(c:NotchCore):NotchState{return Object.fromEntries(fields.map((k,i)=>[k,c.notch_get(i)])) as NotchState;}
export function restoreNotch(c:NotchCore,s:NotchSave,stage:number){
 if(s.stage!==stage||!Array.isArray(s.history)||s.history.length>5000||!s.history.every(k=>Number.isInteger(k)&&[0,1,2,4,8,16,32].includes(k)))return false;
 c.notch_begin(stage,0,1);for(const k of s.history)if(c.notch_tick(k))return false;return true;
}
