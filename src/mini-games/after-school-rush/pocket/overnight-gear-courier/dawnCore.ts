export const DAWN_ROOMS=8;
export type DawnPalette='original'|'pocket';
export type DawnCore={dawn_begin(stage:number,trial:number,auto:number):number;dawn_tick(edge:number,hold:number):number;dawn_get(k:number):number};
export const DAWN_FIELDS=['phase','tick','limit','lane','gear','speed','distance','power','capacity','index','good','bad','goal','mistake','refill',
 'note','serial','shifts','score','stage','trial','auto','gate','gate-lane','gate-gear','gate-min','rpm','slope'] as const;
export type DawnFrame=Record<typeof DAWN_FIELDS[number],number>;
export function readDawn(w:DawnCore):DawnFrame{return Object.fromEntries(DAWN_FIELDS.map((name,i)=>[name,w.dawn_get(i)])) as DawnFrame;}
export async function openDawn(url:string,signal:AbortSignal):Promise<DawnCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('Dawn Gear Courier kernel unavailable');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 const w=instance.exports as unknown as DawnCore;
 if([w.dawn_begin,w.dawn_tick,w.dawn_get].some(fn=>typeof fn!=='function'))throw new Error('Invalid Dawn Gear Courier kernel');
 return w;
}
