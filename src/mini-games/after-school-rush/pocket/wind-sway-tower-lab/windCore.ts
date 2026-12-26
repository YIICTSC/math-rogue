export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export type WindCore={wind_begin:(stage:number,trial:number,host:number)=>void;wind_tick:(held:number,edge:number)=>number;wind_get:(n:number)=>number};
export const fields=["phase","stage","age","station","stations","level","attempts","target","need","capacity","spares","carrier","dir","fallX","fallY","fall","wind","sway","top","amplitude","quality","placed","score","perfect","miss","reason","settle","brake","brakeLeft","base","surface","width","guide","host","center0","center1","center2","center3","center4","center5","center6","center7","q0","q1","q2","q3","q4","q5","q6","q7","offset0","offset1","offset2","offset3","offset4","offset5","offset6","offset7"] as const;
export type WindState=Record<typeof fields[number],number>;
export function readWind(core:WindCore):WindState { return Object.fromEntries(fields.map((x,i)=>[x,core.wind_get(i)])) as WindState; }
export async function openWind(url:string,signal?:AbortSignal):Promise<WindCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw new Error('Wind tower core '+res.status);
 const bytes=await res.arrayBuffer();const mod=await WebAssembly.instantiate(bytes,{});if(signal?.aborted)throw new Error('Aborted');
 const e=mod.instance.exports as unknown as WindCore;
 if(typeof e.wind_begin!=='function'||typeof e.wind_tick!=='function'||typeof e.wind_get!=='function')throw new Error('Invalid tower core');return e;
}
