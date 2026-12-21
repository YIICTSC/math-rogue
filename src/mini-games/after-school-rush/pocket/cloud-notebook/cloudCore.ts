export const CLOUD_ROOMS=8;
export type CloudPalette='original'|'pocket';
export type CloudCore={cloud_begin:(stage:number,trial:number)=>number;cloud_tick:(key:number)=>number;cloud_get:(field:number)=>number;cloud_cell:(cell:number)=>number};
export type CloudFrame={phase:number;tick:number;time:number;pos:number;energy:number;cap:number;carry:number;logged:number;goal:number;reports:number;action:number;note:number;sound:number;retreats:number;score:number;cost:number;heading:number;cells:number[]};
export async function openCloud(url:string,signal:AbortSignal):Promise<CloudCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Cloud Notebook core: '+r.status);
 const bytes=await r.arrayBuffer();if(signal.aborted)throw new Error('aborted');
 const result=await WebAssembly.instantiate(bytes);const core=result.instance.exports as unknown as CloudCore;
 if(!['cloud_begin','cloud_tick','cloud_get','cloud_cell'].every(k=>typeof core[k as keyof CloudCore]==='function'))throw new Error('Cloud Notebook ABI');
 return core;
}
export function readCloud(core:CloudCore):CloudFrame{
 const g=(i:number)=>core.cloud_get(i);
 return {phase:g(0),tick:g(1),time:g(2),pos:g(3),energy:g(4),cap:g(5),carry:g(6),logged:g(7),goal:g(8),reports:g(9),action:g(10),note:g(11),sound:g(12),retreats:g(13),score:g(14),cost:g(15),heading:g(16),cells:Array.from({length:15},(_,i)=>core.cloud_cell(i))};
}
