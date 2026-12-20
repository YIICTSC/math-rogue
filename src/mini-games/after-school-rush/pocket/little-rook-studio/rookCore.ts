export const enum RookPhase {Cover,Shelf,Play,Pause,Clear,Finish,Time,Out}
export type RookPalette='original'|'pocket';
export type RookCore={lr_reset:(open:number,trial:number)=>void;lr_cmd:(key:number)=>void;lr_step:()=>void;lr_read:(index:number)=>number;lr_target:(cell:number)=>number};
export type RookView={phase:number;trial:boolean;stage:number;choice:number;open:number;cursor:number;selected:number;tries:number;
 goal:number;target:number;done:number;qualified:boolean;seq:number;event:number;gap:number;wrong:number;reject:number;moves:number;
 checked:boolean;foeChecked:boolean;total:number;king:number;foe:number;precheck:boolean;cells:string;legal:number[]};
export function readRook(c:RookCore):RookView{
 const r=c.lr_read,phase=r(0),selected=r(6);
 return {phase,trial:!!r(1),stage:r(2),choice:r(3),open:r(4),cursor:r(5),selected,tries:r(7),goal:r(8),target:r(9),
  done:r(10),qualified:!!r(11),seq:r(12),event:r(13),gap:r(14),wrong:r(15),reject:r(16),moves:r(17),checked:!!r(18),
  foeChecked:!!r(19),total:r(20),king:r(21),foe:r(22),precheck:!!r(23),
  cells:Array.from({length:64},(_,i)=>r(64+i)?String.fromCharCode(r(64+i)):'.').join(''),
  legal:phase===RookPhase.Play&&selected>=0?Array.from({length:64},(_,i)=>i).filter(i=>c.lr_target(i)):[]};
}
export async function loadRook(url:string,signal:AbortSignal):Promise<RookCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Little Rook '+response.status);
 const core=(await WebAssembly.instantiate(await response.arrayBuffer())).instance.exports as unknown as RookCore;
 if([core.lr_reset,core.lr_cmd,core.lr_step,core.lr_read,core.lr_target].some(f=>typeof f!=='function'))throw Error('Invalid Little Rook core');
 return core;
}
