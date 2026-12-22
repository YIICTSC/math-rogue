export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export interface WingCore {wing_begin(stage:number,trial:number,host:number):void;wing_tick(mask:number,edge:number):number;wing_get(index:number):number;}
export function readWing(core:WingCore){
 const n=(i:number)=>core.wing_get(i);
 return {phase:n(0),stage:n(1),ticks:n(2),count:n(3),stock:n(4),points:n(5),serial:n(6),event:n(7),left:n(8),
 x:n(9),y:n(10),vx:n(11),vy:n(12),lx:n(13),ly:n(14),rx:n(15),ry:n(16),guides:n(17),fit:n(18),steady:n(19),
 archX:n(20),archY:n(21),dir:n(22),wide:n(23),total:n(24),report:n(25),lastLock:n(26),lastFit:n(27),lastFlags:n(28),span:n(29),leftDy:n(30),rightDy:n(31)};
}
export type WingFrame=ReturnType<typeof readWing>;
export async function openWing(url:string,signal:AbortSignal):Promise<WingCore>{
 const reply=await fetch(url,{signal});if(!reply.ok)throw Error('Paperwing core '+reply.status);
 const {instance}=await WebAssembly.instantiate(await reply.arrayBuffer());const core=instance.exports as unknown as WingCore;
 if(typeof core.wing_begin!=='function'||typeof core.wing_tick!=='function'||typeof core.wing_get!=='function')throw Error('Paperwing core schema');
 return core;
}
