export const LIGHTS_LEVELS=9;
export type LightsInk='original'|'pocket';
export type LightsCore={fr_begin:(stage:number,trial:number)=>number;fr_command:(cmd:number)=>number;fr_tick:()=>number;fr_get:(n:number)=>number;
 fr_hand:(i:number,n:number)=>number;fr_card:(i:number,n:number)=>number;fr_preview:(i:number,n:number)=>number;fr_eval:(a:number,b:number,field:number,prev:number,advanced:number)=>number;};
export type LightsFrame={a:number[];hand:number[][];cards:number[][];preview:number[][];};
export const lightsSnapshot=(q:LightsCore):LightsFrame=>({
 a:Array.from({length:28},(_,i)=>q.fr_get(i)),
 hand:Array.from({length:q.fr_get(2)},(_,i)=>Array.from({length:3},(_,n)=>q.fr_hand(i,n))),
 cards:Array.from({length:24},(_,i)=>Array.from({length:3},(_,n)=>q.fr_card(i,n))),
 preview:Array.from({length:q.fr_get(2)},(_,i)=>Array.from({length:4},(_,n)=>q.fr_preview(i,n))),
});
export async function lightsCore(url:string,signal:AbortSignal):Promise<LightsCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Cannot load Four Lights');
 const q=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as LightsCore;
 if(![q.fr_begin,q.fr_command,q.fr_tick,q.fr_get,q.fr_hand,q.fr_card,q.fr_preview,q.fr_eval].every(f=>typeof f==='function'))throw Error('Invalid Four Lights rules');
 return q;
}
