
export const CANAL_ROOMS=8;
export type CanalPalette='original'|'pocket';
export type CanalCore={canal_begin:(room:number,trial:number)=>number;canal_tick:(bits:number)=>number;canal_get:(id:number)=>number;canal_tile:(id:number)=>number};
export type CanalFrame={phase:number;tick:number;time:number;selected:number;dye:number;used:number;budget:number;wet:number;goal:number;intake:number;source:number;port:number;event:number;note:number;score:number;undo:number;tiles:number[]};
export async function openCanal(url:string,signal:AbortSignal):Promise<CanalCore>{
 const resp=await fetch(url,{signal});if(!resp.ok)throw new Error('Canal core: '+resp.status);
 const bytes=await resp.arrayBuffer();if(signal.aborted)throw new Error('aborted');
 const result=await WebAssembly.instantiate(bytes);
 const core=result.instance.exports as unknown as CanalCore;
 if(!['canal_begin','canal_tick','canal_get','canal_tile'].every(key=>typeof core[key as keyof CanalCore]==='function'))throw new Error('Canal ABI');
 return core;
}
export function readCanal(core:CanalCore):CanalFrame{
 const g=(n:number)=>core.canal_get(n);
 return {phase:g(0),tick:g(1),time:g(2),selected:g(3),dye:g(4),used:g(5),budget:g(6),wet:g(7),goal:g(8),
 intake:g(9),source:g(10),port:g(11),event:g(12),note:g(13),score:g(14),undo:g(15),tiles:Array.from({length:35},(_,i)=>core.canal_tile(i))};
}
