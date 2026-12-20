export const enum OctetPhase{Title,Shelf,Play,Pause,Clear,End,Time}
export type OctetPalette='original'|'pocket';
export type OctetCore={oct_reset:(open:number,trial:number,host:number)=>void;oct_tick:(mask:number)=>void;oct_release:()=>void;oct_read:(field:number)=>number};
export type OctetScreen={phase:OctetPhase;stage:number;open:number;x:number;y:number;seeds:number;sun:number;moon:number;delivered:number;species:number;
 beat:number;half:boolean;segment:number;goal:number;time:number;serial:number;qualified:boolean;cue:number;selected:number;trial:boolean;face:number;tiles:string[];beds:number[]};
export function readOctet(c:OctetCore):OctetScreen{
 const r=c.oct_read;
 return {phase:r(0),stage:r(1),open:r(2),x:r(3),y:r(4),seeds:r(5),sun:r(6),moon:r(7),delivered:r(8),species:r(9),beat:r(10),
  half:!!r(11),segment:r(12),goal:r(13),time:r(14),serial:r(15),qualified:!!r(16),cue:r(17),selected:r(18),trial:!!r(19),face:r(20),
  tiles:Array.from({length:40},(_,i)=>String.fromCharCode(r(32+i))),beds:Array.from({length:40},(_,i)=>r(80+i))};
}
export async function loadOctet(url:string,signal:AbortSignal):Promise<OctetCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Evening Wind garden module could not load.');
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer(),{});
 const c=instance.exports as unknown as OctetCore;
 if([c.oct_reset,c.oct_tick,c.oct_release,c.oct_read].some(fn=>typeof fn!=='function'))throw Error('Evening Wind garden module is invalid.');
 return c;
}
