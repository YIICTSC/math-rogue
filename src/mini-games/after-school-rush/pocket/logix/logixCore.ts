export const enum LogixPhase { Title, Select, Board, Menu, Results, Help, Done, Reset }
export type LogixPalette='original'|'pocket';
export type LogixCore={
 logix_reset(unlocked:number):void;logix_open(stage:number):number;logix_gate(at:number,kind:number):number;
 logix_wire(from:number,at:number,port:number):number;logix_tick(input:number):void;logix_release():void;logix_read(index:number):number;
};
export type LogixScreen={
 phase:LogixPhase;stage:number;unlocked:number;cursor:number;pin:number;preview:[number,number,number]|null;
 matched:number;rows:number;menu:number;ins:number;outs:number;on:number;lit:number;row:number;rev:number;
 complete:boolean;holding:boolean;levels:number;wired:boolean;tested:boolean;
 gate:number[];outputs:boolean[];edit:boolean[];target:number[];status:number[];actual:number[];wires:[number,number,number][];
};
export function logixSnapshot(c:LogixCore):LogixScreen{
 const r=c.logix_read,n=r(8),s=r(5);
 return {phase:r(0),stage:r(1),unlocked:r(2),cursor:r(3),pin:r(4),preview:s<0?null:[s,r(6),r(18)],
 matched:r(7),rows:n,menu:r(9),ins:r(10),outs:r(11),on:r(12),lit:r(13),row:r(14),rev:r(15),
 complete:!!r(16),holding:!!r(17),levels:r(19),wired:!!r(20),tested:!!r(21),
 gate:Array.from({length:12},(_,i)=>r(32+i)), outputs:Array.from({length:12},(_,i)=>!!r(48+i)),
 edit:Array.from({length:12},(_,i)=>!!r(64+i)),target:Array.from({length:n},(_,i)=>r(80+i)),
 status:Array.from({length:n},(_,i)=>r(100+i)),actual:Array.from({length:n},(_,i)=>r(112+i)),
 wires:Array.from({length:26},(_,i)=>r(128+i)).filter(Boolean).map(v=>{v--;return [v&31,(v>>5)&15,(v>>9)&1];})};
}
export async function loadLogix(url:string,signal?:AbortSignal):Promise<LogixCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('Could not load circuit rules.');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as LogixCore;
 for(const fn of [c.logix_reset,c.logix_open,c.logix_tick,c.logix_release,c.logix_read])if(typeof fn!=='function')throw new Error('Unexpected circuit rules.');
 return c;
}
