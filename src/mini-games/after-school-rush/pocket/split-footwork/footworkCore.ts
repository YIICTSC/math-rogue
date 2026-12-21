export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export interface FootworkCore{footwork_begin(stage:number,trial:number,host:number):void;footwork_tick(held:number,edge:number):number;footwork_get(field:number):number;}
export interface FootworkFrame{phase:number;stage:number;x:number;lane:number;last:number;stamp:number;count:number;reserve:number;serial:number;event:number;score:number;left:number;mx:number;ml:number;mf:number;width:number;cool:number;base:number;bf:number;steps:number;bad:number;ticks:number;delta:number;}
export function readFootwork(c:FootworkCore):FootworkFrame{const v=(n:number)=>c.footwork_get(n);
return {phase:v(0),stage:v(1),x:v(2),lane:v(3),last:v(4),stamp:v(5),count:v(6),reserve:v(7),serial:v(8),event:v(9),score:v(10),left:v(11),mx:v(12),ml:v(13),mf:v(14),width:v(15),cool:v(16),base:v(17),bf:v(18),steps:v(19),bad:v(20),ticks:v(21),delta:v(22)};}
export async function openFootwork(url:string,signal:AbortSignal):Promise<FootworkCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Footwork core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as FootworkCore;
 if(!c.footwork_begin||!c.footwork_tick||!c.footwork_get)throw Error('Invalid footwork core');return c;
}
