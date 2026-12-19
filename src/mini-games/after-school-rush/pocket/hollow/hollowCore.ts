export const HOLLOW_W=128,HOLLOW_H=64;
export const HOLLOW_LEFT=1,HOLLOW_RIGHT=2,HOLLOW_A=16,HOLLOW_B=32;
export type HollowCore={
  hollow_reset(seed:number):void;
  hollow_tick(mask:number):void;
  hollow_read(index:number):number;
};
export type HollowScreen={
  phase:number;score:number;cycle:number;
  x:number;y:number;right:boolean;stride:number;pressure:number;gap:number;best:number;cues:number;
  columns:number[];
};
export function hollowSnapshot(core:HollowCore):HollowScreen {
  const r=core.hollow_read;
  return {
    phase:r(0),score:r(1),cycle:r(2),x:r(3),y:r(4),right:Boolean(r(5)),
    stride:r(6),pressure:r(7),gap:r(8),best:r(9),cues:r(11),
    columns:Array.from({length:HOLLOW_W},(_,i)=>r(32+i)),
  };
}
export function hollowColumn(value:number){
  return {top:(value&255)-128, bottom:((value>>>8)&255)-128,
    debris:((value>>>16)&255)-128, refuge:Boolean((value>>>24)&1)};
}
export async function loadHollowCore(url:string,signal?:AbortSignal):Promise<HollowCore>{
  const response=await fetch(url,{signal});
  if(!response.ok)throw new Error('Hollow source core is unavailable');
  const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{env:{host_cos:Math.cos}});
  const core=instance.exports as unknown as HollowCore;
  if(typeof core.hollow_reset!=='function'||typeof core.hollow_tick!=='function'||typeof core.hollow_read!=='function')
    throw new Error('Unexpected Hollow source core exports');
  return core;
}
