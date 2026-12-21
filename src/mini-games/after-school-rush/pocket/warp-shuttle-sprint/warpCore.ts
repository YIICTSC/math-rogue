export type Palette='original'|'pocket';export type Scene='title'|'routes'|'field'|'complete';
export interface WarpCore {warp_begin(stage:number,trial:number,host:number):void;warp_tick(mask:number,edge:number):number;warp_get(id:number):number;}
export interface WarpFrame {phase:number;stage:number;ticks:number;x:number;span:number;row:number;frame:number;stock:number;points:number;serial:number;event:number;left:number;rate:number;grip:number;stable:boolean;target:number;targetSpan:number;total:number;}
export function readWarp(c:WarpCore):WarpFrame{
 const n=(i:number)=>c.warp_get(i);return {phase:n(0),stage:n(1),ticks:n(2),x:n(3),span:n(4),row:n(5),frame:n(6),stock:n(7),points:n(8),serial:n(9),event:n(10),left:n(11),rate:n(12),grip:n(13),stable:!!n(14),target:n(15),targetSpan:n(16),total:n(17)};
}
export async function openWarp(url:string,signal:AbortSignal):Promise<WarpCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Warp core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as WarpCore;
 if(typeof c.warp_begin!=='function'||typeof c.warp_tick!=='function'||typeof c.warp_get!=='function')throw Error('Missing Warp core');
 return c;
}
