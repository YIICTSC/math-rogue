export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface WashiCore {washi_begin(level:number,untimed:number):void;washi_tick(keys:number,cutoff:number):number;washi_get(key:number):number}
export const fields=['phase','level','pos','fold','stamp','used','reason','score','event','serial','steps','guide','untimed','cap','first','second','finish','low','mid','high'] as const;
export type WashiState=Record<(typeof fields)[number],number>&{floor:number[]};
export function readWashi(core:WashiCore):WashiState{
 const data=Object.fromEntries(fields.map((k,n)=>[k,core.washi_get(n)])) as Omit<WashiState,'floor'>;
 return {...data,floor:Array.from({length:48},(_,n)=>core.washi_get(n+32))};
}
export async function openWashi(url:string,signal:AbortSignal):Promise<WashiCore>{
 const resp=await fetch(url,{signal});if(!resp.ok)throw Error('Washi Crease Courier '+resp.status);
 const {instance}=await WebAssembly.instantiate(await resp.arrayBuffer());const w=instance.exports as unknown as WashiCore;
 if(typeof w.washi_begin!=='function'||typeof w.washi_tick!=='function'||typeof w.washi_get!=='function')throw Error('Washi core exports');
 return w;
}
