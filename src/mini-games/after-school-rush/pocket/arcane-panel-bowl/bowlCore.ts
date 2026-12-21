export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export interface BowlCore{bowl_begin(stage:number,trial:number,host:number):void;bowl_tick(edge:number):number;bowl_get(field:number):number;}
export interface BowlFrame{phase:number;lane:number;bend:number;disc:number;flat:number;goal:number;shots:number;serial:number;event:number;score:number;left:number;ticks:number;travel:number;px:number;py:number;contact:number;tiles:{x:number;lane:number;type:number}[];fault:number;cleared:number;}
export function readBowl(c:BowlCore):BowlFrame {const f=(i:number)=>c.bowl_get(i);
 return {phase:f(0),lane:f(2),bend:f(3),disc:f(4),flat:f(5),goal:f(6),shots:f(7),serial:f(8),event:f(9),score:f(10),left:f(11),ticks:f(12),travel:f(13),px:f(14),py:f(15),contact:f(16),
 tiles:Array.from({length:f(17)},(_,i)=>({x:f(18+i*3),lane:f(19+i*3),type:f(20+i*3)})),fault:f(39),cleared:f(40)};
}
export async function openBowl(url:string,signal:AbortSignal):Promise<BowlCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Bowl core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as BowlCore;
 if(!c.bowl_begin||!c.bowl_tick||!c.bowl_get)throw Error('Invalid bowl core');return c;
}
