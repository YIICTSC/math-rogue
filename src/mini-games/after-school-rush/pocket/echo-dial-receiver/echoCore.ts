export type Palette='original'|'pocket';export type Scene='title'|'routes'|'field'|'complete';
export interface EchoCore {echo_begin(stage:number,trial:number,host:number):void;echo_tick(mask:number,edge:number):number;echo_get(id:number):number;}
export interface EchoFrame {phase:number;stage:number;ticks:number;freq:number;goal:number;taken:number;receiver:number;stock:number;points:number;serial:number;event:number;left:number;carrier:number;drift:number;coherent:boolean;cycles:number;waiting:number;total:number;stable:number;noise:number;index:number;wave:number;}
export function readEcho(c:EchoCore):EchoFrame{
 const n=(i:number)=>c.echo_get(i);
 return {phase:n(0),stage:n(1),ticks:n(2),freq:n(3),goal:n(4),taken:n(5),receiver:n(6),stock:n(7),points:n(8),serial:n(9),event:n(10),left:n(11),carrier:n(12),drift:n(13),coherent:!!n(14),cycles:n(15),waiting:n(16),total:n(17),stable:n(18),noise:n(19),index:n(20),wave:n(21)};
}
export async function openEcho(url:string,signal:AbortSignal):Promise<EchoCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Echo core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as EchoCore;
 if(typeof c.echo_begin!=='function'||typeof c.echo_tick!=='function'||typeof c.echo_get!=='function')throw Error('Missing Echo core');
 return c;
}