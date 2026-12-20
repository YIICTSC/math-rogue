export const enum WaterwayPhase {Cover,Shelf,Play,Pause,Clear,Finish,Time}
export type WaterwayPalette='original'|'pocket';
export type Island=readonly[number,number,number,number];
export type Bridge=readonly[number,number,number];
export type WaterwayCore={hs_reset:(opened:number,trial:number)=>void;hs_cmd:(buttons:number)=>void;hs_read:(index:number)=>number};
export type WaterwayScreen={phase:number;stage:number;selected:number;open:number;cursor:number;filled:number;moves:number;refused:number;last:number;qualified:boolean;
 marks:number;degreeOK:boolean;connected:boolean;trial:boolean;islands:Island[];bridges:Bridge[]};
export function readWaterway(c:WaterwayCore):WaterwayScreen{
 const r=c.hs_read;
 return {phase:r(0),stage:r(1),selected:r(2),open:r(3),cursor:r(4),filled:r(7),moves:r(8),refused:r(9),last:r(10),
  qualified:!!r(11),marks:r(12),degreeOK:!!r(13),connected:!!r(14),trial:!!r(15),
  islands:Array.from({length:r(5)},(_,i):Island=>[r(20+4*i),r(21+4*i),r(22+4*i),r(23+4*i)]),
  bridges:Array.from({length:r(6)},(_,i):Bridge=>[r(80+3*i),r(81+3*i),r(82+3*i)])};
}
export async function loadWaterway(url:string,signal:AbortSignal):Promise<WaterwayCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Waterway '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 const core=instance.exports as unknown as WaterwayCore;
 if(typeof core.hs_reset!=='function'||typeof core.hs_cmd!=='function'||typeof core.hs_read!=='function')throw Error('Invalid Waterway core');
 return core;
}
