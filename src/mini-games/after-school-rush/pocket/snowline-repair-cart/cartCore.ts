export type SnowInk='original'|'pocket';
export const ROUTES=8;
export type SnowCore={rc_start:(stage:number,trial:number)=>number;rc_tick:(mask:number)=>number;rc_cancel:()=>number;rc_get:(i:number)=>number;rc_cell:(i:number)=>number;};
export type SnowFrame={a:number[];tiles:string;};
export function getSnow(w:SnowCore):SnowFrame{
 return {a:Array.from({length:38},(_,i)=>w.rc_get(i)),tiles:Array.from({length:84},(_,i)=>String.fromCharCode(w.rc_cell(i))).join('')};
}
export async function loadSnow(uri:string,signal:AbortSignal):Promise<SnowCore>{
 const res=await fetch(uri,{signal});if(!res.ok)throw Error('Snowline could not load');
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const w=instance.exports as unknown as SnowCore;
 if(typeof w.rc_get!=='function'||typeof w.rc_cell!=='function'||typeof w.rc_start!=='function'||typeof w.rc_tick!=='function'||typeof w.rc_cancel!=='function')throw Error('Snowline ABI mismatch');
 return w;
}
