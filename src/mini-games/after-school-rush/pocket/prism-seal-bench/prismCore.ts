export const PRISM_ROOMS=8;
export const PRISM_TRIAL_SECONDS=22;
export type PrismPalette='original'|'pocket';
export type PrismCore={prism_begin(stage:number,trial:number):number;prism_tick(fresh:number):number;prism_get(field:number):number};
export const PRISM_FIELDS=['phase','tick','time','square','top','north','east','target','wantTop','wantNorth','sealed','goal','used','budget','blocked','event','note','score','undo'] as const;
export function readPrism(core:PrismCore){
 return Object.fromEntries(PRISM_FIELDS.map((name,index)=>[name,core.prism_get(index)])) as Record<typeof PRISM_FIELDS[number],number>;
}
export type PrismFrame=ReturnType<typeof readPrism>;
export async function openPrism(url:string,signal:AbortSignal){
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Prism Seal Bench kernel not found');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());
 const w=instance.exports as unknown as PrismCore;
 if([w.prism_begin,w.prism_tick,w.prism_get].some(f=>typeof f!=='function'))throw new Error('Invalid prism kernel');
 return w;
}
