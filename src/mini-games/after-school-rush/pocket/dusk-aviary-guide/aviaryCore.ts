export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export interface AviaryCore{aviary_begin(stage:number,trial:number,host:number):void;aviary_tick(edge:number):number;aviary_get(field:number):number;}
export interface AviaryFrame{phase:number;stage:number;side:number;keeper:number[];served:number;count:number;miss:number;serial:number;event:number;score:number;left:number;wave:number;perch:number[];due:number[];age:number;recall:number;window:number;actions:number;ticks:number;rejected:number;}
export function readAviary(c:AviaryCore):AviaryFrame{const v=(n:number)=>c.aviary_get(n);
return {phase:v(0),stage:v(1),side:v(2),keeper:[v(3),v(4)],served:v(5),count:v(6),miss:v(7),serial:v(8),event:v(9),score:v(10),left:v(11),wave:v(12),perch:[v(13),v(14)],due:[v(15),v(16)],age:v(17),recall:v(18),window:v(19),actions:v(20),ticks:v(21),rejected:v(22)};}
export async function openAviary(url:string,signal:AbortSignal):Promise<AviaryCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Aviary core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());
 const c=instance.exports as unknown as AviaryCore;if(!c.aviary_begin||!c.aviary_tick||!c.aviary_get)throw Error('Invalid aviary core');return c;
}
