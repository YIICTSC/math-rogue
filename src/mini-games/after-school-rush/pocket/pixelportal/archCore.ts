export const enum ArchPhase {Title,Shelf,Play,Pause,Clear,Drop,Time,Finish}
export type ArchPalette='original'|'pocket';
export type ArchCore={pa_reset:(open:number,trial:number,host:number)=>void;pa_tick:(mask:number)=>void;pa_release:()=>void;pa_read:(k:number)=>number};
export type ArchScreen={phase:number;stage:number;selected:number;open:number;x:number;y:number;vx:number;vy:number;grounded:boolean;
 frame:number;attempt:number;cool:number;crosses:number;chip:boolean;jumps:number;qualified:boolean;lastKind:number;before:number;after:number;
 carriedX:number;resets:number;entryX:number;entryY:number;outX:number;outY:number;inverted:boolean;chipX:number;chipY:number;doorX:number;doorY:number;
 floorEnd:number;floorY:number;deckStart:number;deckY:number;feature:number;trial:boolean;};
export async function loadArch(url:string,signal?:AbortSignal):Promise<ArchCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Tidal Arches module: '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());const c=instance.exports as unknown as ArchCore;
 if(typeof c.pa_reset!=='function'||typeof c.pa_tick!=='function'||typeof c.pa_release!=='function'||typeof c.pa_read!=='function')throw Error('Invalid Tidal Arches module');
 return c;
}
export function readArch(c:ArchCore):ArchScreen{
 const r=c.pa_read;
 return {phase:r(0),stage:r(1),selected:r(2),open:r(3),x:r(4)/100,y:r(5)/100,vx:r(6),vy:r(7),grounded:!!r(8),
  frame:r(9),attempt:r(10),cool:r(11),crosses:r(12),chip:!!r(13),jumps:r(14),qualified:!!r(15),lastKind:r(16),
  before:r(17),after:r(18),carriedX:r(19),resets:r(20),entryX:r(21),entryY:r(22),outX:r(23),outY:r(24),inverted:!!r(25),
  chipX:r(26),chipY:r(27),doorX:r(28),doorY:r(29),floorEnd:r(30),floorY:r(31),deckStart:r(32),deckY:r(33),feature:r(34),trial:!!r(35)};
}
