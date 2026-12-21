export type FrostPalette='original'|'pocket';
export const F=['phase','trial','stage','ticks','used','budget','a','b','focus','moving','destination','substep','goal-a','goal-b','docked','verified','serial','sound','why','score','previous','undo','cause'] as const;
export type FrostFrame=Record<(typeof F)[number],number>;
export interface FrostCore{
 frost_begin:(stage:number,trial:number)=>void;
 frost_tick:(edge:number)=>number;
 frost_get:(field:number)=>number;
 frost_tile:(pos:number)=>number;
}
export async function openFrost(url:string,signal?:AbortSignal):Promise<FrostCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Frostglass engine '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const e=instance.exports as unknown as FrostCore;
 if(typeof e.frost_begin!=='function'||typeof e.frost_tick!=='function'||typeof e.frost_tile!=='function'||typeof e.frost_get!=='function')throw Error('Frostglass engine missing');
 return e;
}
export function readFrost(e:FrostCore):FrostFrame{return Object.fromEntries(F.map((k,i)=>[k,e.frost_get(i)])) as FrostFrame;}
export function readTiles(e:FrostCore):number[]{return Array.from({length:48},(_,i)=>e.frost_tile(i));}
