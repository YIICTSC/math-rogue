export const fields=['phase','ticks','level','trial','untimed','question','length','step','age','owner','selection','player','cpu','humanright','cpuright','humancorrect','cpucorrect','mutual','timeouts','humanwrong','cpuwrong','cpubuzz','cpudelay','cpuchoice','correct','event','started','result','score','committed','left','cpugood'] as const;
export type BuzzState=Record<typeof fields[number],number>;
export type BuzzCore={buzz_begin:(stage:number,trial:number,untimed:number)=>void;buzz_tick:(mask:number)=>number;buzz_get:(field:number)=>number;buzz_restore:(stage:number,completed:number,hr:number,hc:number,cr:number,cc:number,mutual:number,timeouts:number)=>number};
export type BuzzPalette='original'|'pocket';
export type BuzzScene='title'|'guide'|'levels'|'field'|'complete';
export type BuzzSave={stage:number;completed:number;humanright:number;humancorrect:number;cpuright:number;cpucorrect:number;mutual:number;timeouts:number};
export async function openBuzz(url:string,signal:AbortSignal):Promise<BuzzCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Missing quiz core');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const e=instance.exports as unknown as BuzzCore;
 if(typeof e.buzz_begin!=='function'||typeof e.buzz_tick!=='function'||typeof e.buzz_get!=='function'||typeof e.buzz_restore!=='function')throw new Error('Invalid quiz core');
 return e;
}
export function readBuzz(c:BuzzCore):BuzzState{return Object.fromEntries(fields.map((k,i)=>[k,c.buzz_get(i)])) as BuzzState;}
export function checkpointBuzz(s:BuzzState):BuzzSave{return {stage:s.level,completed:s.committed,humanright:s.humanright,humancorrect:s.humancorrect,cpuright:s.cpuright,cpucorrect:s.cpucorrect,mutual:s.mutual,timeouts:s.timeouts};}
export function restoreBuzz(c:BuzzCore,s:BuzzSave,stage:number){const xs=[s.stage,s.completed,s.humanright,s.humancorrect,s.cpuright,s.cpucorrect,s.mutual,s.timeouts];if(s.stage!==stage||!xs.every(Number.isInteger))return false;return Boolean(c.buzz_restore(s.stage,s.completed,s.humanright,s.humancorrect,s.cpuright,s.cpucorrect,s.mutual,s.timeouts));}
