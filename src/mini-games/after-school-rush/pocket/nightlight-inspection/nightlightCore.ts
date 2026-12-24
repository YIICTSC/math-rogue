export type NightlightPalette='original'|'pocket';
export type NightlightCore={nightlight_begin:(stage:number,trial:number,untimed:number,serial:number)=>void;nightlight_step:(edge:number)=>number;nightlight_get:(i:number)=>number};
export const fields=['phase','cursor','board','lit','moves','budget','remaining','minimum','preview','score','left','untimed','level','reason','actions','seed','initial','cross'] as const;
export type NightlightState=Record<typeof fields[number],number>;
export type NightlightScene='title'|'levels'|'field'|'complete';
export async function openNightlight(url:string,signal:AbortSignal):Promise<NightlightCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Nightlight core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{});const c=w.instance.exports as unknown as NightlightCore;
 if(typeof c.nightlight_begin!=='function'||typeof c.nightlight_step!=='function'||typeof c.nightlight_get!=='function')throw Error('Nightlight core invalid');
 return c;
}
export function readNightlight(c:NightlightCore):NightlightState{return Object.fromEntries(fields.map((k,i)=>[k,c.nightlight_get(i)])) as NightlightState;}
