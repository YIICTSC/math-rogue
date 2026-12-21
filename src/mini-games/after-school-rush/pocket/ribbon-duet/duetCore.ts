export const DUET_ROOMS=8;
export type DuetPalette='original'|'pocket';
export type DuetCore={duet_begin:(stage:number,trial:number)=>number;duet_tick:(key:number)=>number;duet_get:(field:number)=>number};
export type DuetFrame={phase:number;tick:number;at:number;cue:number;count:number;stamps:number;goal:number;score:number;combo:number;peak:number;form:number;beat:number;window:number;feint:number;pending:number;decided:number;event:number;note:number;sound:number;from:number;until:number};
export async function openDuet(url:string,signal:AbortSignal):Promise<DuetCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Ribbon Duet core: '+r.status);
 const bytes=await r.arrayBuffer();if(signal.aborted)throw new Error('aborted');
 const result=await WebAssembly.instantiate(bytes);const core=result.instance.exports as unknown as DuetCore;
 if(!['duet_begin','duet_tick','duet_get'].every(k=>typeof core[k as keyof DuetCore]==='function'))throw new Error('Duet ABI');
 return core;
}
export function readDuet(core:DuetCore):DuetFrame{
 const g=(i:number)=>core.duet_get(i);
 return {phase:g(0),tick:g(1),at:g(2),cue:g(3),count:g(4),stamps:g(5),goal:g(6),score:g(7),combo:g(8),peak:g(9),form:g(10),beat:g(11),window:g(12),feint:g(13),pending:g(14),decided:g(15),event:g(16),note:g(17),sound:g(18),from:g(19),until:g(20)};
}