export type DriftPalette='original'|'pocket';
export type DriftScene='title'|'levels'|'field'|'complete'|'info';
export type DriftCore={drift_begin:(stage:number,trial:number,untimed:number)=>void;drift_tick:(mask:number)=>number;drift_get:(i:number)=>number};
export const fields=['phase','player','moves','collected','goal','width','height','score','left','untimed','level','reason','ticks','rocks','falls','pushes','enemies','digs'] as const;
export type DriftState=Record<typeof fields[number],number>&{grid:number[]};
export async function openDrift(url:string,signal:AbortSignal):Promise<DriftCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Crystal drift core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const c=w.instance.exports as unknown as DriftCore;
 if(typeof c.drift_begin!=='function'||typeof c.drift_tick!=='function'||typeof c.drift_get!=='function')throw Error('Crystal drift core invalid');
 return c;
}
export function readDrift(c:DriftCore):DriftState{
 const result=Object.fromEntries(fields.map((k,i)=>[k,c.drift_get(i)])) as Record<typeof fields[number],number>;
 return {...result,grid:Array.from({length:result.width*result.height},(_,i)=>c.drift_get(32+i))};
}
