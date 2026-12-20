export const enum BuckPhase {Title,Wait,Play,Win,Lose,Time,Finish}
export type BuckPalette='original'|'pocket';
export type BuckCore={
 buck_reset:(saved:number,rate:number,trial:number)=>void;
 buck_clock:(ms:number)=>void;buck_input:(mask:number)=>void;
 buck_read:(field:number)=>number;buck_shown:()=>void;
 buck_clear_input:()=>void;buck_reveal_again:()=>void;buck_set_rate:(rate:number)=>void;
};
export type BuckScreen={
 phase:BuckPhase;stage:number;progress:number;rate:number;prompt:number;age:number;window:number;
 elapsed:number;hits:number;strikes:number;streak:number;score:number;qualified:boolean;goal:number;
 event:number;sequence:number;reaction:number;visible:boolean;result:number;tries:number;trial:boolean;gap:number;
};
export function buckScreen(c:BuckCore):BuckScreen{
 const r=c.buck_read;
 return {phase:r(0),stage:r(1),progress:r(2),rate:r(3),prompt:r(4),age:r(5),window:r(6),elapsed:r(7),
 hits:r(8),strikes:r(9),streak:r(10),score:r(11),qualified:!!r(12),goal:r(13),
 event:r(14),sequence:r(15),reaction:r(16),visible:!!r(17),result:r(18),tries:r(19),trial:!!r(20),gap:r(21)};
}
export async function loadBuck(url:string,signal:AbortSignal):Promise<BuckCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Buck Off core unavailable');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as BuckCore;
 if([c.buck_reset,c.buck_clock,c.buck_input,c.buck_read,c.buck_shown,c.buck_set_rate,c.buck_clear_input,c.buck_reveal_again]
  .some(v=>typeof v!=='function'))throw Error('Invalid Buck Off core');
 return c;
}
