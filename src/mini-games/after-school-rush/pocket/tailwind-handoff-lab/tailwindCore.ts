
export const TAILWIND_ROOMS=8;
export type TailwindPalette='original'|'pocket';
export type TailwindCore={tailwind_begin:(stage:number,trial:number)=>number;tailwind_tick:(bits:number)=>number;tailwind_get:(field:number)=>number};
export type TailwindFrame={phase:number;tick:number;time:number;choice:number;station:number;charge:number;capacity:number;pass:number;required:number;stations:number;partner:number;wind:number;minGap:number;maxGap:number;gap:number;refill:number;last:number;lastGap:number;event:number;note:number;score:number;effort:number};
export async function openTailwind(url:string,signal:AbortSignal):Promise<TailwindCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Tailwind core: '+r.status);
 const bytes=await r.arrayBuffer();if(signal.aborted)throw new Error('aborted');
 const result=await WebAssembly.instantiate(bytes);
 const core=result.instance.exports as unknown as TailwindCore;
 if(!['tailwind_begin','tailwind_tick','tailwind_get'].every(k=>typeof core[k as keyof TailwindCore]==='function'))throw new Error('Tailwind ABI');
 return core;
}
export function readTailwind(core:TailwindCore):TailwindFrame{
 const g=(i:number)=>core.tailwind_get(i);
 return {phase:g(0),tick:g(1),time:g(2),choice:g(3),station:g(4),charge:g(5),capacity:g(6),pass:g(7),required:g(8),stations:g(9),partner:g(10),
 wind:g(11),minGap:g(12),maxGap:g(13),gap:g(14),refill:g(15),last:g(16),lastGap:g(17),event:g(18),note:g(19),score:g(20),effort:g(21)};
}
