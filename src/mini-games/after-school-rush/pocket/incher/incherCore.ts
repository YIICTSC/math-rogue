export const INCHER_FLOORS=9;
export const IncherPhase={Walk:0,Enemies:1,Death:2,Clear:3,Lost:4} as const;
export type IncherInk='original'|'pocket';
export type Core={in_begin:(floor:number,trial:number,seed:number)=>number;in_step:(dir:number)=>number;
 in_tick:()=>number;in_get:(field:number)=>number;in_tile:(x:number,y:number)=>number;};
export type IncherFrame={phase:number;x:number;y:number;kx:number;ky:number;gx:number;gy:number;key:boolean;
 lives:number;turns:number;total:number;signal:number;events:number;floor:number;dir:number;variant:number;score:number;tiles:number[];};
export function readIncher(c:Core):IncherFrame {
 const tiles:number[]=[];for(let y=0;y<7;y++)for(let x=0;x<15;x++)tiles.push(c.in_tile(x,y));
 const a=c.in_get;
 return {phase:a(0),x:a(1),y:a(2),kx:a(3),ky:a(4),gx:a(5),gy:a(6),key:!!a(7),lives:a(8),turns:a(9),total:a(10),
 signal:a(11),events:a(12),floor:a(13),dir:a(15),variant:a(16),score:a(17),tiles};
}
export async function loadIncher(url:string,signal?:AbortSignal):Promise<Core>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Incher rules did not load.');
 const core=(await WebAssembly.instantiate(await response.arrayBuffer())).instance.exports as unknown as Core;
 if(![core.in_begin,core.in_step,core.in_tick,core.in_get,core.in_tile].every(e=>typeof e==='function'))throw Error('Invalid Incher rules.');
 return core;
}
