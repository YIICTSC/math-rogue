export type RelayInk='original'|'pocket';
export const RELAY_ROUTES=8;
export type RelayCore={rl_begin:(stage:number,trial:number)=>number;rl_tick:(mask:number)=>number;rl_cancel:()=>number;rl_get:(i:number)=>number;rl_object:(i:number,j:number)=>number;};
export type RelayFrame={a:number[];debris:number[][];nodes:number[][];};
export function readRelay(core:RelayCore):RelayFrame{
 const a=Array.from({length:24},(_,i)=>core.rl_get(i));
 const obj=(i:number)=>[0,1,2].map(j=>core.rl_object(i,j));
 return {a,debris:[obj(0),obj(1)],nodes:Array.from({length:a[11]},(_,i)=>obj(i+2))};
}
export async function loadRelay(uri:string,signal:AbortSignal):Promise<RelayCore>{
 const r=await fetch(uri,{signal});if(!r.ok)throw Error('Relay core unavailable');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());
 const w=instance.exports as unknown as RelayCore;
 if(typeof w.rl_begin!=='function'||typeof w.rl_tick!=='function'||typeof w.rl_cancel!=='function'||typeof w.rl_get!=='function'||typeof w.rl_object!=='function')throw Error('Relay core ABI');
 return w;
}
