export type TerracePalette='original'|'pocket';
export type TerraceCore={terrace_begin:(stage:number,trial:number,untimed:number)=>void;terrace_step:(mask:number)=>number;terrace_get:(i:number)=>number};
export const fields=['phase','player','rotation','moves','pushes','matched','goal','width','height','crate0','crate1','target0','target1','score','left','untimed','level','reason','actions'] as const;
export type TerraceState=Record<typeof fields[number],number>&{floor:number[]};
export type TerraceScene='title'|'levels'|'field'|'complete';
export async function openTerrace(url:string,signal:AbortSignal):Promise<TerraceCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Terrace core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const c=w.instance.exports as unknown as TerraceCore;
 if(typeof c.terrace_begin!=='function'||typeof c.terrace_step!=='function'||typeof c.terrace_get!=='function')throw Error('Terrace core invalid');
 return c;
}
export function readTerrace(c:TerraceCore):TerraceState{
 const result=Object.fromEntries(fields.map((k,i)=>[k,c.terrace_get(i)])) as Record<typeof fields[number],number>;
 return {...result,floor:Array.from({length:result.width*result.height},(_,i)=>c.terrace_get(32+i))};
}
