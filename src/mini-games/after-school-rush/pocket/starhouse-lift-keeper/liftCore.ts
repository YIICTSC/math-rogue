export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export interface LiftCore{lift_begin(stage:number,trial:number,host:number):void;lift_tick(edge:number,held:number):number;lift_get(field:number):number;}
export interface LiftFrame{phase:number;mx:number;x:number;y:number;care:number;count:number;tries:number;serial:number;event:number;score:number;left:number;ticks:number;low:number;high:number;dock:number;recovery:number;safe:number;hold:number;bad:number;drop:number;lifted:number;slides:number;busy:number;pot:number;}
export function readLift(c:LiftCore):LiftFrame{const f=(i:number)=>c.lift_get(i);
 return {phase:f(0),mx:f(2),x:f(3),y:f(4),care:f(5),count:f(6),tries:f(7),serial:f(8),event:f(9),score:f(10),left:f(11),ticks:f(12),low:f(13),high:f(14),
 dock:f(15),recovery:f(16),safe:f(17),hold:f(18),bad:f(19),drop:f(20),lifted:f(21),slides:f(22),busy:f(23),pot:f(24)};
}
export async function openLift(url:string,signal:AbortSignal):Promise<LiftCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Lift core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as LiftCore;
 if(!c.lift_begin||!c.lift_tick||!c.lift_get)throw Error('Invalid lift core');return c;
}
