export type StarCore={star_begin:(stage:number,slow:number)=>void;star_tick:(key:number,expired:number)=>number;star_get:(index:number)=>number};
export type StarView={phase:number;level:number;mode:number;cursor:number;pick:number;player:number;rival:number;used:number;placed:number;rule:number;score:number;flips:number;last:number;who:number;invalid:number;cells:number[];owners:number[];deck:number[][]};
export async function loadStarCore(url:string,signal:AbortSignal):Promise<StarCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('Starcard core unavailable');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const core=instance.exports as unknown as StarCore;
 if(typeof core.star_begin!=='function'||typeof core.star_tick!=='function'||typeof core.star_get!=='function')throw new Error('Unknown Starcard core');
 return core;
}
export function readStarCore(c:StarCore):StarView{
 const n=(k:number)=>c.star_get(k);
 return {phase:n(0),level:n(1),mode:n(2),cursor:n(3),pick:n(4),player:n(5),rival:n(6),used:n(7),placed:n(8),
  rule:n(9),score:n(10),flips:n(11),last:n(12),who:n(13),invalid:n(14),
  cells:Array.from({length:9},(_,i)=>n(20+i)),owners:Array.from({length:9},(_,i)=>n(30+i)),
  deck:Array.from({length:10},(_,i)=>Array.from({length:4},(_,d)=>n(40+4*i+d)))};
}
