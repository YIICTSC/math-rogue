export const BREEZE_LEVELS=8;
export type BreezeInk='original'|'pocket';
export type BreezeCore={sr_begin:(stage:number,trial:number)=>number;sr_tick:(keys:number)=>number;sr_cancel:()=>number;sr_get:(n:number)=>number;sr_mark:(i:number,v:number)=>number;};
export type BreezeFrame={a:number[];marks:number[][]};
export const snapshot=(q:BreezeCore):BreezeFrame=>({a:Array.from({length:21},(_,i)=>q.sr_get(i)),
 marks:Array.from({length:q.sr_get(15)},(_,i)=>[0,1,2,3,4,5].map(j=>q.sr_mark(i,j)))});
export async function loadBreeze(url:string,signal:AbortSignal):Promise<BreezeCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Cannot load Breeze Mail');
 const q=(await WebAssembly.instantiate(await response.arrayBuffer())).instance.exports as unknown as BreezeCore;
 if(![q.sr_begin,q.sr_tick,q.sr_cancel,q.sr_get,q.sr_mark].every(f=>typeof f==='function'))throw Error('Invalid Breeze Mail rules');
 return q;
}
