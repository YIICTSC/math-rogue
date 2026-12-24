export type LewordCore={leword_begin:(stage:number,english:number,seed:number,shortRun:number)=>void;leword_tick:(mask:number)=>void;leword_cut:()=>void;leword_get:(k:number)=>number};
export const fields=['level','english','short','limit','turn','cursor','len','help','phase','invalid','score','attempted','accepted','age','cut','count','variant','answer'] as const;
export type LewordState=Record<typeof fields[number],number>;
export type LewordView={state:LewordState;keys:number[];current:number[];history:number[];marks:number[]};
export async function loadLeword(url:string,signal:AbortSignal):Promise<LewordCore>{const r=await fetch(url,{signal});if(!r.ok)throw Error('lexical WASM HTTP '+r.status);const {instance}=await WebAssembly.instantiate(await r.arrayBuffer(),{});const core=instance.exports as unknown as LewordCore;if(typeof core.leword_begin!=='function'||typeof core.leword_get!=='function')throw Error('invalid leword package');return core;}
export function readLeword(c:LewordCore):LewordView{
 const state=Object.fromEntries(fields.map((k,i)=>[k,c.leword_get(i)])) as LewordState;
 const list=(n:number,from:number)=>Array.from({length:n},(_,i)=>c.leword_get(from+i));
 return {state,keys:list(state.count,32),current:list(5,64),history:list(30,80),marks:list(30,112)};
}
