export type LibraryInk='original'|'pocket';
export const ROOMS=8;
export type LibraryCore={ll_start:(room:number,trial:number)=>number;ll_cancel:()=>number;ll_tick:(input:number)=>number;ll_get:(field:number)=>number;ll_cell:(i:number)=>number};
export type LibraryFrame={a:number[];tiles:string};
export async function loadLibrary(url:string,signal:AbortSignal):Promise<LibraryCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Library core response '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const e=instance.exports;if(!['ll_start','ll_cancel','ll_tick','ll_get','ll_cell'].every(k=>typeof e[k]==='function'))throw new Error('Invalid library core');
 return e as unknown as LibraryCore;
}
export function getLibrary(e:LibraryCore):LibraryFrame{
 return {a:Array.from({length:20},(_,i)=>e.ll_get(i)),tiles:Array.from({length:60},(_,i)=>String.fromCharCode(e.ll_cell(i))).join('')};
}
