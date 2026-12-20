export const TIDE_LEVELS=9;
export type TideInk='original'|'pocket';
export type TideCore={si_begin:(level:number,trial:number)=>number;si_tick:(keys:number)=>number;si_cancel:()=>number;si_get:(n:number)=>number;si_gate:(n:number,k:number)=>number;si_hazard:(n:number,k:number)=>number};
export type TideFrame={a:number[];gates:number[][];hazards:number[][]};
export const snapshot=(q:TideCore):TideFrame=>({a:Array.from({length:28},(_,i)=>q.si_get(i)),gates:Array.from({length:4},(_,i)=>Array.from({length:3},(_,k)=>q.si_gate(i,k))),hazards:Array.from({length:3},(_,i)=>Array.from({length:3},(_,k)=>q.si_hazard(i,k)))});
export async function loadTide(url:string,signal:AbortSignal):Promise<TideCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Cannot load Tide Lantern');
 const q=(await WebAssembly.instantiate(await response.arrayBuffer())).instance.exports as unknown as TideCore;
 if(![q.si_begin,q.si_tick,q.si_cancel,q.si_get,q.si_gate,q.si_hazard].every(f=>typeof f==='function'))throw Error('Invalid Tide Lantern rules');
 return q;
}
