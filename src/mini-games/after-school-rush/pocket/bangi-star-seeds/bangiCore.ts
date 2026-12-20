export const enum BangiPhase {Cover,Shelf,Play,Pause,Clear,Finish,Time,Out}
export type BangiPalette='original'|'pocket';
export type Lane=readonly[number,number,number,number,number,number];
export type BangiCore={bg_reset:(open:number,trial:number)=>void;bg_command:(key:number)=>void;bg_step:()=>void;bg_read:(index:number)=>number};
export type BangiView={phase:number;stage:number;shelf:number;open:number;active:number;socket:number;flip:number;tries:number;lit:number;qualified:boolean;
 seq:number;last:number;shots:number;misses:number;ticks:number;remaining:number;running:boolean;left:number;right:number;leftState:number;rightState:number;
 frame:number;trial:boolean;total:number;lanes:Lane[]};
export function readBangi(c:BangiCore,previous?:BangiView):BangiView{
 const r=c.bg_read,stage=r(1),trial=!!r(23);
 return {phase:r(0),stage,shelf:r(2),open:r(3),active:r(4),socket:r(5),flip:r(6),tries:r(7),lit:r(8),qualified:!!r(9),
 seq:r(10),last:r(11),shots:r(12),misses:r(13),ticks:r(14),remaining:r(15),running:!!r(16),left:r(17),right:r(18),
 leftState:r(19),rightState:r(20),frame:r(21),trial,total:r(24),
 lanes:previous&&previous.stage===stage&&previous.trial===trial?previous.lanes:Array.from({length:r(22)},(_,i):Lane=>{
  const k=30+6*i;return [r(k),r(k+1),r(k+2),r(k+3),r(k+4),r(k+5)];
 })};
}
export async function loadBangi(url:string,signal:AbortSignal):Promise<BangiCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Bangi '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 const core=instance.exports as unknown as BangiCore;
 if([core.bg_reset,core.bg_command,core.bg_step,core.bg_read].some(f=>typeof f!=='function'))throw Error('Invalid Bangi core');
 return core;
}
