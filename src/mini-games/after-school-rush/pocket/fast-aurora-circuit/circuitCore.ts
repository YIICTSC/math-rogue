export const enum CircuitPhase {Title,Shelf,Play,Pause,Clear,Crash,Time,Finish}
export type CircuitPalette='original'|'pocket';
export type CircuitCore={fc_reset:(open:number,trial:number,host:number)=>void;fc_tick:(mask:number)=>void;fc_release:()=>void;fc_read:(n:number)=>number};
export type Ring={at:number;kind:number;center:number;status:number};
export type CircuitScreen={phase:number;stage:number;selected:number;open:number;frame:number;distance:number;heading:number;speed:number;hull:number;
 passed:number;charged:number;charge:number;boost:number;hits:number;turns:number;powers:number;points:number;qualified:boolean;
 last:number;signal:number;finish:number;goal:number;needCharge:number;trial:boolean;rings:Ring[]};
export async function loadCircuit(url:string,signal?:AbortSignal):Promise<CircuitCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Aurora circuit module: '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer()),c=instance.exports as unknown as CircuitCore;
 if(typeof c.fc_reset!=='function'||typeof c.fc_tick!=='function'||typeof c.fc_release!=='function'||typeof c.fc_read!=='function')throw Error('Invalid aurora circuit module');
 return c;
}
export function readCircuit(c:CircuitCore):CircuitScreen{
 const r=c.fc_read;
 return {phase:r(0),stage:r(1),selected:r(2),open:r(3),frame:r(4),distance:r(5),heading:r(6),speed:r(7),hull:r(8),passed:r(9),charged:r(10),charge:r(11),
 boost:r(12),hits:r(13),turns:r(14),powers:r(15),points:r(16),qualified:!!r(17),last:r(18),signal:r(19),finish:r(20),goal:r(21),needCharge:r(22),trial:!!r(23),
 rings:Array.from({length:r(24)},(_,i)=>{const n=40+i*4;return{at:r(n),kind:r(n+1),center:r(n+2),status:r(n+3)};})};
}
