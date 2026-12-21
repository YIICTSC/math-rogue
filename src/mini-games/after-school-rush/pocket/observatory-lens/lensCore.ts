export type LensPalette='original'|'pocket';
export const F=['phase','trial','stage','goal','done','ticks','height','mark-height','reach','mark-reach','margin','gear','armed','reason','serial','sound','faults','latched','score','wait'] as const;
export type LensFrame=Record<(typeof F)[number],number>;
export interface LensCore{
 lens_begin:(stage:number,trial:number)=>void;
 lens_tick:(held:number,edge:number)=>number;
 lens_cancel:()=>void;
 lens_get:(field:number)=>number;
}
export async function openLens(url:string,signal?:AbortSignal):Promise<LensCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Observatory Lens engine '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const e=instance.exports as unknown as LensCore;
 if(typeof e.lens_begin!=='function'||typeof e.lens_tick!=='function'||typeof e.lens_cancel!=='function'||typeof e.lens_get!=='function')throw Error('Observatory Lens engine missing');
 return e;
}
export function readLens(e:LensCore):LensFrame{return Object.fromEntries(F.map((key,i)=>[key,e.lens_get(i)])) as LensFrame;}
