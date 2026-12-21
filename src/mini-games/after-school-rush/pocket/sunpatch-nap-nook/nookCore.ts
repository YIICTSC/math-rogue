export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export interface NookCore{nook_begin(stage:number,trial:number,host:number):void;nook_tick(edge:number):number;nook_get(field:number):number;}
export interface NookFrame{phase:number;stage:number;slot:number;seat:number;need:number;care:number;count:number;attention:number;serial:number;event:number;score:number;left:number;stations:number[];walls:number;ready:number;bad:number;rejected:number;moves:number;budget:number;ticks:number;clean:number;}
export function readNook(c:NookCore):NookFrame{const v=(n:number)=>c.nook_get(n);
return {phase:v(0),stage:v(1),slot:v(2),seat:v(3),need:v(4),care:v(5),count:v(6),attention:v(7),serial:v(8),event:v(9),score:v(10),left:v(11),stations:[v(12),v(13),v(14)],walls:v(15),ready:v(16),bad:v(17),rejected:v(18),moves:v(19),budget:v(20),ticks:v(21),clean:v(22)};}
export async function openNook(url:string,signal:AbortSignal):Promise<NookCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Nook core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as NookCore;
 if(!c.nook_begin||!c.nook_tick||!c.nook_get)throw Error('Invalid nook core');return c;
}
