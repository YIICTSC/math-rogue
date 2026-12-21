export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export interface ScaleCore{scale_begin(stage:number,trial:number,host:number):void;scale_tick(edge:number,held:number):number;scale_get(field:number):number;}
export interface ScaleFrame{phase:number;cursor:number;pick:number;moment:number;done:number;count:number;tries:number;serial:number;event:number;score:number;left:number;ticks:number;specimen:number;mass:number;angle:number;age:number;steady:number;mistakes:number;rejected:number;lock:number;slots:number[];canceled:number;item:number;}
export function readScale(c:ScaleCore):ScaleFrame{const f=(i:number)=>c.scale_get(i);
 return {phase:f(0),cursor:f(2),pick:f(3),moment:f(4),done:f(5),count:f(6),tries:f(7),serial:f(8),event:f(9),score:f(10),left:f(11),ticks:f(12),specimen:f(13),mass:f(14),angle:f(15),age:f(16),steady:f(17),
 mistakes:f(18),rejected:f(19),lock:f(20),slots:[f(21),f(22),f(23)],canceled:f(24),item:f(25)};
}
export async function openScale(url:string,signal:AbortSignal):Promise<ScaleCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Scale core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as ScaleCore;
 if(!c.scale_begin||!c.scale_tick||!c.scale_get)throw Error('Invalid scale core');return c;
}
