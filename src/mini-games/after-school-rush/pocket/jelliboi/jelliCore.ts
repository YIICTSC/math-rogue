export const enum JelliPhase {Title,Shelf,Play,Pause,Clear,Miss,Time,Finish}
export type JelliPalette='original'|'pocket';
export type JelliCore = {jb_reset:(open:number,trial:number,host:number)=>void;jb_release:()=>void;jb_tick:(mask:number)=>void;jb_read:(key:number)=>number};
type Mark={x:number;y:number;active:boolean};
export type JelliScreen={phase:number;form:number;course:number;selected:number;open:number;x:number;y:number;dir:number;burst:number;
 elapsed:number;age:number;growth:number;pearls:number;score:number;qualified:boolean;need:number;pulses:number;
 contacts:number;goal:number;current:number;trial:boolean;lights:Mark[];fish:Mark[];};
export async function loadJelli(url:string,signal?:AbortSignal):Promise<JelliCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('JelliBoi module '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const c=instance.exports as unknown as JelliCore;
 if(typeof c.jb_reset!=='function'||typeof c.jb_tick!=='function'||typeof c.jb_read!=='function'||typeof c.jb_release!=='function')throw Error('Invalid JelliBoi module');
 return c;
}
export function readJelli(c:JelliCore):JelliScreen{
 const r=c.jb_read,marks=(base:number)=>Array.from({length:3},(_,j)=>({x:r(base+j*3),y:r(base+j*3+1),active:!!r(base+j*3+2)}));
 return {phase:r(0),form:r(1),course:r(2),selected:r(3),open:r(4),x:r(5),y:r(6),dir:r(7),burst:r(8),
  elapsed:r(9),age:r(10),growth:r(11),pearls:r(12),score:r(13),qualified:!!r(14),need:r(15),pulses:r(16),contacts:r(17),
  goal:r(18),current:r(19),trial:!!r(20),lights:marks(24),fish:marks(36)};
}
