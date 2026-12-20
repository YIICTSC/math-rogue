export const enum CourierPhase {Title,Shelf,Play,Pause,Clear,Crash,Time,Finish}
export type CourierPalette='original'|'pocket';
export type CourierCore={tc_reset:(open:number,trial:number,host:number)=>void;tc_tick:(mask:number)=>void;tc_release:()=>void;tc_read:(k:number)=>number};
type Mark={x:number;y:number;kind:number;active:boolean;seq:number};
export type CourierScreen={phase:number;stage:number;selected:number;open:number;y:number;frame:number;wave:number;mode:number;energy:number;hull:number;
 skills:number[];hits:number;chain:number;best:number;bonus:number;misses:number;points:number;powers:number;qualified:boolean;spent:number;
 expired:number;goal:number;chainGoal:number;hurt:number;trial:boolean;x:number;serial:number;items:number;style:number;objects:Mark[]};
export async function loadCourier(url:string,signal?:AbortSignal):Promise<CourierCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Wind courier module: '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());const c=instance.exports as unknown as CourierCore;
 if(typeof c.tc_reset!=='function'||typeof c.tc_tick!=='function'||typeof c.tc_release!=='function'||typeof c.tc_read!=='function')throw Error('Invalid courier module');
 return c;
}
export function readCourier(c:CourierCore):CourierScreen{
 const r=c.tc_read;
 return {phase:r(0),stage:r(1),selected:r(2),open:r(3),y:r(4),frame:r(5),wave:r(6),mode:r(7),energy:r(8),hull:r(9),
  skills:[r(10),r(11),r(12)],hits:r(13),chain:r(14),best:r(15),bonus:r(16),misses:r(17),points:r(18),powers:r(19),qualified:!!r(20),spent:r(21),
  expired:r(22),goal:r(23),chainGoal:r(24),hurt:r(25),trial:!!r(26),x:r(27),serial:r(28),items:r(29),style:r(30),
  objects:Array.from({length:10},(_,i)=>{const k=40+i*5;return{x:r(k),y:r(k+1),kind:r(k+2),active:!!r(k+3),seq:r(k+4)};})};
}
