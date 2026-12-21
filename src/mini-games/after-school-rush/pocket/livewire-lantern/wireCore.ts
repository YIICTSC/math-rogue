export type Palette='original'|'pocket';export type Scene='title'|'routes'|'field'|'complete';
export interface WireCore{wire_begin(stage:number,trial:number,host:number):void;wire_tick(mask:number,edge:number):number;wire_get(field:number):number;}
export interface WireFrame{phase:number;stage:number;ticks:number;cell:number;dir:number;live:boolean;offset:number;progress:number;points:number;serial:number;event:number;left:number;count:number;attempts:number;period:number;start:number;tailA:number;tailB:number;lamps:number[];walls:number[];}
export function readWire(c:WireCore):WireFrame{
 const n=(i:number)=>c.wire_get(i);
 return {phase:n(0),stage:n(1),ticks:n(2),cell:n(3),dir:n(4),live:!!n(5),offset:n(6),progress:n(7),points:n(8),serial:n(9),event:n(10),left:n(11),count:n(12),attempts:n(13),period:n(14),start:n(15),tailA:n(16),tailB:n(17),lamps:[n(18),n(19),n(20)],walls:Array.from({length:10},(_,i)=>n(i+21))};
}
export async function openWire(url:string,signal:AbortSignal):Promise<WireCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Livewire core '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());const c=instance.exports as unknown as WireCore;
 if(typeof c.wire_begin!=='function'||typeof c.wire_tick!=='function'||typeof c.wire_get!=='function')throw Error('Missing Livewire core');
 return c;
}
