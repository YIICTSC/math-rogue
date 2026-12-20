export type PuttInk='original'|'pocket';
export const HOLES=8;
export const PUTT_SAVE='learning-rogue:moonlight-mini-putt:v1';
export type PuttCore={mp_start:(hole:number,trial:number)=>number;mp_tick:(mask:number)=>number;mp_cancel:()=>number;mp_get:(i:number)=>number;mp_rect:(i:number)=>number;};
export type PuttFrame={a:number[];boxes:number[][]};
export async function loadPutt(url:string,signal:AbortSignal):Promise<PuttCore>{
 const res=await fetch(url,{signal});
 if(!res.ok)throw Error('Moonlight Mini-Putt could not load');
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const w=instance.exports as unknown as PuttCore;
 for(const key of ['mp_start','mp_tick','mp_cancel','mp_get','mp_rect'] as const)if(typeof w[key]!=='function')throw Error('Mini-putt ABI mismatch');
 return w;
}
export function puttFrame(w:PuttCore):PuttFrame{return {
 a:Array.from({length:28},(_,i)=>w.mp_get(i)),
 boxes:Array.from({length:4},(_,i)=>Array.from({length:5},(_,j)=>w.mp_rect(i*5+j)))
};}
