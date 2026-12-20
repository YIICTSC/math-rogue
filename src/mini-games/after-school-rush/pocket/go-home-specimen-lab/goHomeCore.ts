export const enum GoPhase{Title,Play,Clear}
export type GoPalette='original'|'pocket';
export type GoCore={go_reset:(progress:number,trial:number)=>void;go_release:()=>void;go_tick:(mask:number)=>void;go_read:(f:number)=>number};
export type GoScreen={
 phase:GoPhase;stage:number;saved:number;moves:number;docks:number;undo:boolean;trial:boolean;cue:number;beat:number;
 ticks:number;remaining:number;levels:number;w:number;h:number;boardWidth:number;boardHeight:number;tiles:number[];
};
export function readGo(c:GoCore):GoScreen{
 const r=c.go_read,w=r(12),h=r(13);
 return {phase:r(0),stage:r(1),saved:r(2),moves:r(3),docks:r(4),undo:!!r(5),trial:!!r(6),
  cue:r(7),beat:r(8),ticks:r(9),remaining:r(10),levels:r(11),w,h,boardWidth:r(14),boardHeight:r(15),
  tiles:Array.from({length:w*h},(_,i)=>r(i+16))};
}
export async function loadGo(url:string,signal:AbortSignal):Promise<GoCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Specimen Lab rules unavailable.');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as GoCore;
 if([c.go_reset,c.go_release,c.go_tick,c.go_read].some(f=>typeof f!=='function'))throw Error('Unexpected Go Home rules.');
 return c;
}
