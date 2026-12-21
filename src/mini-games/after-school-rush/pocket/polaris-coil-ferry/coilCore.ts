export type Palette='original'|'pocket';export type Scene='title'|'routes'|'field'|'complete';
export interface CoilCore {coil_begin(stage:number,trial:number,host:number):void;coil_tick(mask:number,edge:number):number;coil_get(id:number):number;}
export interface Glider {x:number;y:number;v:number;land:number;ghost:number;}
export interface CoilFrame {phase:number;stage:number;ticks:number;x:number;polarity:number;taken:number;age:number;stock:number;points:number;serial:number;event:number;left:number;y:number;last:number;powered:number;target:number;waiting:number;total:number;dockLeft:number;dockRight:number;mouth:number;wave:number;gliders:[Glider,Glider];}
export function readCoil(c:CoilCore):CoilFrame{
 const n=(i:number)=>c.coil_get(i);
 const g=(i:number)=>({x:n(18+i),y:n(20+i),v:n(22+i),land:n(26+i),ghost:n(30+i)});
 return {phase:n(0),stage:n(1),ticks:n(2),x:n(3),polarity:n(4),taken:n(5),age:n(6),stock:n(7),points:n(8),serial:n(9),event:n(10),left:n(11),y:n(12),last:n(13),powered:n(14),target:n(15),waiting:n(16),total:n(17),dockLeft:n(24),dockRight:n(25),mouth:n(32),wave:n(33),gliders:[g(0),g(1)]};
}
export async function openCoil(url:string,signal:AbortSignal):Promise<CoilCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Coil core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as CoilCore;
 if(typeof c.coil_begin!=='function'||typeof c.coil_tick!=='function'||typeof c.coil_get!=='function')throw Error('Missing Coil core');
 return c;
}