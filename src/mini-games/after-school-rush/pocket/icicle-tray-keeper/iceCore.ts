export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export interface IceCore{ice_begin(stage:number,trial:number,host:number):void;ice_tick(edge:number,held:number):number;ice_get(field:number):number;}
export interface IceFrame{phase:number;cursor:number;tray:number;ticks:number;left:number;done:number;miss:number;goal:number;pending:number;age:number;
 removed:number;drop:number;fall:number;columns:number;motion:number;serial:number;event:number;score:number;needs:number;held:number;mask:number;count:number;host:number;board:string[];}
export function readIce(c:IceCore):IceFrame{const x=(i:number)=>c.ice_get(i);
 return {phase:x(0),cursor:x(2),tray:x(3),ticks:x(4),left:x(5),done:x(6),miss:x(7),goal:x(8),pending:x(9),age:x(10),removed:x(11),drop:x(12),fall:x(13),
 columns:x(14),motion:x(15),serial:x(16),event:x(17),score:x(18),needs:x(19),mask:x(20),held:x(21),count:x(23),host:x(24),
 board:Array.from({length:36},(_,i)=>String.fromCharCode(x(100+i)))};
}
export async function openIce(url:string,signal:AbortSignal):Promise<IceCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Ice core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as IceCore;
 if(!c.ice_begin||!c.ice_tick||!c.ice_get)throw Error('Invalid ice core');return c;
}
