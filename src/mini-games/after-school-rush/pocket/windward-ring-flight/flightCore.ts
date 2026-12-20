export type FlightPalette='original'|'pocket';
export type FlightCore={gl_start:(stage:number,trial:number)=>void;gl_release:()=>void;gl_tick:(mask:number)=>void;gl_get:(k:number)=>number};
export const ROUTES=8;
export const FLIGHT_NAMES=['phase','tick','x','y','angle','queue','passed','goal','gx','gy','ga','width','errors','score','boosts','turns','event','serial','trial','limit','vx','vy'] as const;
export type FlightRead=Record<typeof FLIGHT_NAMES[number],number>;
export async function loadFlight(url:string,signal:AbortSignal):Promise<FlightCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Flight core was not found');
 const wasm=(await WebAssembly.instantiate(await r.arrayBuffer(),{})).instance.exports as unknown as FlightCore;
 if(typeof wasm.gl_start!=='function'||typeof wasm.gl_tick!=='function'||typeof wasm.gl_release!=='function'||typeof wasm.gl_get!=='function')throw Error('Flight ABI mismatch');
 return wasm;
}
export const readFlight=(core:FlightCore):FlightRead=>Object.fromEntries(FLIGHT_NAMES.map((name,i)=>[name,core.gl_get(i)])) as FlightRead;
