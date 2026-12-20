export const enum MicroPhase { Cover, Build, Menu, Wave, Win, Lost, Time, Finish }
export type MicroPalette='original'|'pocket';
export type MicroCore={
 mt_reset:(saved:number,pace:number,trial:number)=>void;mt_clock:(step:number)=>void;
 mt_input:(buttons:number)=>void;mt_clear:()=>void;mt_pace:(pace:number)=>void;
 mt_read:(field:number)=>number;mt_cell:(cell:number,field:number)=>number;
 mt_ink:(index:number,field:number)=>number;mt_path:(index:number,axis:number)=>number;
};
export type MicroState={
 phase:number;stage:number;unlocked:number;pace:number;x:number;y:number;funds:number;lives:number;
 wave:number;waves:number;menu:number;cost:number;available:boolean;plants:number;score:number;
 qualified:boolean;tagged:number;elapsed:number;seq:number;event:number;launch:number;length:number;
 gx:number;gy:number;trial:boolean;spent:number;
};
export function microState(c:MicroCore):MicroState{
 const n=c.mt_read;
 return {phase:n(0),stage:n(1),unlocked:n(2),pace:n(3),x:n(4),y:n(5),funds:n(6),lives:n(7),
  wave:n(8),waves:n(9),menu:n(10),cost:n(11),available:!!n(12),plants:n(13),score:n(14),qualified:!!n(15),
  tagged:n(16),elapsed:n(17),seq:n(18),event:n(19),launch:n(20),length:n(21),gx:n(22),gy:n(23),trial:!!n(24),spent:n(25)};
}
export async function loadMicro(url:string,signal:AbortSignal):Promise<MicroCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('MicroTD core not found');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as MicroCore;
 if([c.mt_reset,c.mt_clock,c.mt_input,c.mt_clear,c.mt_pace,c.mt_read,c.mt_cell,c.mt_ink,c.mt_path]
  .some(v=>typeof v!=='function'))throw Error('Invalid MicroTD core');
 return c;
}
