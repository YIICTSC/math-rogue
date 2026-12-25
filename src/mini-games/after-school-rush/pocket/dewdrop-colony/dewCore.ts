export type DewPalette='original'|'pocket';
export type DewScene='title'|'levels'|'field'|'complete';
export type DewCore={dew_begin:(stage:number,trial:number,host:number)=>void;dew_tick:(held:number,edge:number)=>number;dew_get:(i:number)=>number};
export const dewFields=['phase','age','x','y','mass','radius','mode','grace','aimX','aimY','pulseX','pulseY','pulseLife','pulseWait','splits','absorbed','merged','damage','remaining','score','left','untimed','course','event','serial','initialTotal','total','emitted','rejected','trial','initialMass','speed'] as const;
export type DewOrb={mass:number;x:number;y:number;dx:number;dy:number;settle:number};
export type DewState=Record<typeof dewFields[number],number>&{drops:DewOrb[];rawDrops:number[]};
export async function openDew(url:string,signal:AbortSignal):Promise<DewCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Dewdrop core unavailable');
 const wasm=await WebAssembly.instantiate(await response.arrayBuffer(),{}),core=wasm.instance.exports as unknown as DewCore;
 if(typeof core.dew_begin!=='function'||typeof core.dew_tick!=='function'||typeof core.dew_get!=='function')throw Error('Invalid dewdrop core');
 return core;
}
export function readDew(core:DewCore):DewState{
 const rawDrops=Array.from({length:96},(_,i)=>core.dew_get(100+i));
 const drops=Array.from({length:16},(_,i)=>({mass:rawDrops[i*6],x:rawDrops[i*6+1],y:rawDrops[i*6+2],dx:rawDrops[i*6+3],dy:rawDrops[i*6+4],settle:rawDrops[i*6+5]}));
 return {...Object.fromEntries(dewFields.map((k,i)=>[k,core.dew_get(i)])) as Record<typeof dewFields[number],number>,drops,rawDrops};
}
