export type Palette='original'|'pocket';export type Scene='title'|'routes'|'field'|'complete';
export interface ChalkCore {chalk_begin(stage:number,trial:number,host:number):void;chalk_tick(mask:number,edge:number):number;chalk_get(id:number):number;}
export interface ChalkFrame {phase:number;stage:number;ticks:number;y:number;head:number;taken:number;distance:number;stock:number;points:number;serial:number;event:number;left:number;vel:number;pace:number;direction:number;trail:number;waiting:number;total:number;goalY:number;gateIn:number;index:number;report:number;lastY:number;lastHead:number;lastVel:number;lastTrail:number;lastBand:number;length:number;marks:number[];}
export function readChalk(c:ChalkCore):ChalkFrame{
 const n=(i:number)=>c.chalk_get(i);
 return {phase:n(0),stage:n(1),ticks:n(2),y:n(3),head:n(4),taken:n(5),distance:n(6),stock:n(7),points:n(8),serial:n(9),event:n(10),left:n(11),vel:n(12),pace:n(13),direction:n(14),trail:n(15),waiting:n(16),total:n(17),goalY:n(18),gateIn:n(19),index:n(20),report:n(21),lastY:n(22),lastHead:n(23),lastVel:n(24),lastTrail:n(25),lastBand:n(26),length:n(27),marks:Array.from({length:8},(_,i)=>n(28+i))};
}
export async function openChalk(url:string,signal:AbortSignal):Promise<ChalkCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Chalk core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as ChalkCore;
 if(typeof c.chalk_begin!=='function'||typeof c.chalk_tick!=='function'||typeof c.chalk_get!=='function')throw Error('Missing Chalk core');
 return c;
}