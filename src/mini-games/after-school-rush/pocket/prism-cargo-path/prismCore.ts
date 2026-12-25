export type PrismPalette='original'|'pocket';
export type PrismScene='title'|'levels'|'info'|'field'|'complete';
export type PrismCore={prism_begin:(stage:number,trial:number,untimed:number)=>void;prism_step:(input:number)=>number;prism_get:(i:number)=>number};
export const fields=['phase','player','face','moves','pulses','bridges','goal','width','height','score','left','untimed','level','reason','actions','pushes','reflections','rayLength','preview','totalReflections','cargo'] as const;
export type PrismState=Record<typeof fields[number],number>&{grid:number[];trace:number[]};
export async function openPrism(url:string,signal:AbortSignal):Promise<PrismCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Prism cargo core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const c=w.instance.exports as unknown as PrismCore;
 if(typeof c.prism_begin!=='function'||typeof c.prism_step!=='function'||typeof c.prism_get!=='function')throw Error('Prism cargo core invalid');
 return c;
}
export function readPrism(c:PrismCore):PrismState{
 const state=Object.fromEntries(fields.map((k,i)=>[k,c.prism_get(i)])) as Record<typeof fields[number],number>;
 return {...state,grid:Array.from({length:state.width*state.height},(_,i)=>c.prism_get(32+i)),trace:Array.from({length:state.width*state.height},(_,i)=>c.prism_get(160+i))};
}
