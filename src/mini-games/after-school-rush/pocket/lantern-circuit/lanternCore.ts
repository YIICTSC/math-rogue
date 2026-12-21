export type LanternPalette='original'|'pocket';
export const F=['phase','trial','stage','node','choice','energy','ticks','done','solar','serial','sound','reason','score','goal','sun-mask','moves','seed','gate0','gate1','gate2','to0','to1','to2','cost0','cost1','cost2','beacon','fee','fee0','fee1','fee2'] as const;
export type LanternFrame=Record<(typeof F)[number],number>;
export interface LanternCore{
 lantern_begin:(stage:number,trial:number)=>void;
 lantern_tick:(input:number)=>number;
 lantern_get:(field:number)=>number;
}
export async function openLantern(url:string,signal?:AbortSignal):Promise<LanternCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Lantern Circuit '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const e=instance.exports as unknown as LanternCore;
 if(typeof e.lantern_begin!=='function'||typeof e.lantern_tick!=='function'||typeof e.lantern_get!=='function')throw Error('Lantern Circuit engine missing');
 return e;
}
export function readLantern(e:LanternCore):LanternFrame{
 return Object.fromEntries(F.map((key,i)=>[key,e.lantern_get(i)])) as LanternFrame;
}
