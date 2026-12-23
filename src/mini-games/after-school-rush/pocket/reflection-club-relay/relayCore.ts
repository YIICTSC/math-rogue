export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface RelayCore {relay_begin(course:number,untimed:number):void;relay_tick(keys:number,cutoff:number):number;relay_get(i:number):number}
export const fields=['phase','ready','x','y','vx','vy','left','right','selected','chain','contacts','passed','life','score','event','serial','gate','nextgate','goal','half','window','age','untimed','speed','course'] as const;
export type RelayFrame=Record<typeof fields[number],number>;
export function readRelay(core:RelayCore):RelayFrame {
 return Object.fromEntries(fields.map((k,n)=>[k,core.relay_get(n)])) as RelayFrame;
}
export async function openRelay(url:string,signal:AbortSignal):Promise<RelayCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Reflection Club Relay '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as RelayCore;
 if(typeof c.relay_begin!=='function'||typeof c.relay_tick!=='function'||typeof c.relay_get!=='function')throw Error('Invalid Reflection Club engine');
 return c;
}
