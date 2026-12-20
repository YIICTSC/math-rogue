export const enum PegPhase { Title, Rules, Play, Clear, Finished, TimeUp }
export type PegPalette='original'|'pocket';
export type PegCore={peg_reset:(saved:number,trial:number)=>void;peg_release:()=>void;peg_tick:(mask:number)=>void;peg_read:(f:number)=>number};
export type PegScreen={phase:PegPhase;stage:number;saved:number;moves:number;pegs:number;cursor:number;selected:number;cue:number;ticks:number;remaining:number;levels:number;warning:number;trial:boolean;tiles:number[]};
export function readPeg(c:PegCore):PegScreen{
 const r=c.peg_read;
 return {phase:r(0),stage:r(1),saved:r(2),moves:r(3),pegs:r(4),cursor:r(5),selected:r(6),cue:r(7),
  ticks:r(8),remaining:r(9),levels:r(10),warning:r(11),trial:!!r(12),tiles:Array.from({length:49},(_,i)=>r(16+i))};
}
export async function loadPeg(url:string,signal:AbortSignal):Promise<PegCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Star peg puzzle rules unavailable.');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as PegCore;
 if([c.peg_reset,c.peg_release,c.peg_tick,c.peg_read].some(f=>typeof f!=='function'))throw Error('Unexpected peg rules.');
 return c;
}
