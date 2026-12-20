export const enum RingPhase{Title,Shelf,Play,Clear,End}
export const enum RingMode{Cursor,Rotate,Preview}
export type RingPalette='original'|'pocket';
export type RingCore={
 ring_reset:(progress:number,trial:number,seed:number)=>void;
 ring_release:()=>void;
 ring_tick:(mask:number)=>void;
 ring_read:(field:number)=>number;
};
export type RingScreen={
 phase:RingPhase;side:number;stage:number;unlocked:number;x:number;y:number;
 mode:RingMode;moves:number;elapsed:number;outcome:number;trial:boolean;levels:number;tiles:number[];
};
export function readRing(c:RingCore):RingScreen{
 const r=c.ring_read;
 return {phase:r(0),side:r(1),stage:r(2),unlocked:r(3),x:r(4),y:r(5),mode:r(6),
 moves:r(7),elapsed:r(8),outcome:r(9),trial:!!r(10),levels:r(11),tiles:Array.from({length:r(1)**2},(_,i)=>r(16+i))};
}
export async function loadRing(url:string,signal?:AbortSignal):Promise<RingCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Ring Puzzle rules unavailable.');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as RingCore;
 if([c.ring_reset,c.ring_release,c.ring_tick,c.ring_read].some(f=>typeof f!=='function'))throw Error('Unexpected Ring Puzzle rules.');
 return c;
}
