export type PhaseInk='original'|'pocket';
export const ROOMS=8;
export type PhaseCore={pc_start:(room:number,trial:number)=>number;pc_cancel:()=>number;pc_tick:(input:number)=>number;pc_get:(field:number)=>number};
export async function loadPhase(url:string,signal:AbortSignal):Promise<PhaseCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Bridge core response '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const e=instance.exports;if(!['pc_start','pc_cancel','pc_tick','pc_get'].every(k=>typeof e[k]==='function'))throw new Error('Invalid phase core');
 return e as unknown as PhaseCore;
}
export const getPhase=(e:PhaseCore)=>({a:Array.from({length:31},(_,i)=>e.pc_get(i))});
