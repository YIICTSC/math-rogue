export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export interface EscortCore{escort_begin(stage:number,trial:number,host:number):void;escort_tick(edge:number,held:number):number;escort_get(field:number):number;}
export interface EscortFrame{phase:number;leader:number;ticks:number;left:number;count:number;heard:number;done:number;loss:number;serial:number;event:number;score:number;hold:number;steps:number;mat:number;formed:number;host:number;tail:number;pups:{pos:number;status:number;cursor:number;order:number}[];}
export function boardOf(c:EscortCore){return Array.from({length:84},(_,i)=>String.fromCharCode(c.escort_get(100+i)));}
export function readEscort(c:EscortCore):EscortFrame{
 const f=(i:number)=>c.escort_get(i),count=f(5);
 return {phase:f(0),leader:f(2),ticks:f(3),left:f(4),count,heard:f(6),done:f(7),loss:f(8),serial:f(9),event:f(10),score:f(11),hold:f(12),steps:f(13),mat:f(14),formed:f(15),host:f(16),tail:f(17),
 pups:Array.from({length:count},(_,i)=>({pos:f(32+4*i),status:f(33+4*i),cursor:f(34+4*i),order:f(35+4*i)}))};
}
export async function openEscort(url:string,signal:AbortSignal):Promise<EscortCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Escort core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as EscortCore;
 if(!c.escort_begin||!c.escort_tick||!c.escort_get)throw Error('Invalid Escort core');return c;
}
