export const SUN_ROOMS=8;
export const SUN_TRIAL_SECONDS=19;
export type SunPalette='original'|'pocket';
export type SunCore={sun_begin(stage:number,trial:number,seed:number):number;sun_tick(fresh:number):number;
 sun_get(field:number):number;sun_answer_slot(index:number):number;};
export const SUN_FIELDS=['phase','tick','time','max','correct','wrong','goal','a','b','op','choice','feedback','question','event','note','gain','score','stage','trial'] as const;
export function readSun(core:SunCore){
 const metrics=Object.fromEntries(SUN_FIELDS.map((field,index)=>[field,core.sun_get(index)])) as Record<typeof SUN_FIELDS[number],number>;
 return {metrics,answers:Array.from({length:5},(_,i)=>core.sun_answer_slot(i))};
}
export type SunFrame=ReturnType<typeof readSun>;
export async function openSun(url:string,signal:AbortSignal):Promise<SunCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Sunbeam Sums kernel not found');
 const result=await WebAssembly.instantiate(await r.arrayBuffer());
 const w=result.instance.exports as unknown as SunCore;
 if([w.sun_begin,w.sun_tick,w.sun_get,w.sun_answer_slot].some(x=>typeof x!=='function'))throw new Error('Invalid arithmetic kernel');
 return w;
}
