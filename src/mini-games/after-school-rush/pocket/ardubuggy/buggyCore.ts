export const enum BuggyPhase {Title,Shelf,Play,Pause,Clear,Crash,Time,Finish}
export type BuggyPalette='original'|'pocket';
type Mark={at:number;kind:number;status:number};
export type BuggyCore={ab_reset:(open:number,short:number,host:number)=>void;ab_tick:(mask:number)=>void;ab_release:()=>void;ab_read:(k:number)=>number};
export type BuggyScreen={phase:number;stage:number;selected:number;open:number;progress:number;frame:number;x:number;speed:number;lift:number;hull:number;
 hops:number;samples:number;bridged:number;damage:number;qualified:boolean;scans:number;score:number;signal:number;goal:number;need:number;finish:number;
 px:number;serial:number;trial:boolean;marks:Mark[]};
export async function loadBuggy(url:string,signal?:AbortSignal):Promise<BuggyCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Lunar relay module: '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());const c=instance.exports as unknown as BuggyCore;
 if(typeof c.ab_reset!=='function'||typeof c.ab_tick!=='function'||typeof c.ab_release!=='function'||typeof c.ab_read!=='function')throw Error('Invalid lunar relay module');
 return c;
}
export function readBuggy(c:BuggyCore):BuggyScreen{
 const r=c.ab_read;
 return {phase:r(0),stage:r(1),selected:r(2),open:r(3),progress:r(4),frame:r(5),x:r(6),speed:r(7),lift:r(8),hull:r(9),
  hops:r(10),samples:r(11),bridged:r(12),damage:r(13),qualified:!!r(14),scans:r(15),score:r(16),signal:r(17),goal:r(18),need:r(19),finish:r(20),
  px:r(21),serial:r(22),trial:!!r(23),marks:Array.from({length:r(24)},(_,i)=>{const k=40+3*i;return{at:r(k),kind:r(k+1),status:r(k+2)};})};
}
