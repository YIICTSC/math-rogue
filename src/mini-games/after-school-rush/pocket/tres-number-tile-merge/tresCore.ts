export interface TresCore {tm_begin:(level:number,short:number,timed:number,seed:number)=>void;tm_press:(d:number)=>number;tm_clock:()=>number;tm_cut:()=>number;tm_get:(i:number)=>number;}
export const fields=['phase','level','age','target','max','moves','score','next','spawn','last','merged','event','left','help','legal','index','rng','seed','empty','lastspawn'] as const;
export type TresView=ReturnType<typeof readTres>;
export const TRES_TARGETS=[5,6,6,7,7,8,8,9] as const;
export const tileValue=(r:number)=>r<3?r:3*2**(r-3);
export async function loadTres(url:string,signal:AbortSignal){const r=await fetch(url,{signal});if(!r.ok)throw Error('Missing number tile cabinet');const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as TresCore;if(!c.tm_begin||!c.tm_get||!c.tm_press||!c.tm_clock||!c.tm_cut)throw Error('Invalid number tile kernel');return c;}
export function readTres(c:TresCore){const state=Object.fromEntries(fields.map((k,i)=>[k,c.tm_get(i)])) as Record<(typeof fields)[number],number>;return {state,board:Array.from({length:16},(_,i)=>c.tm_get(32+i))};}
