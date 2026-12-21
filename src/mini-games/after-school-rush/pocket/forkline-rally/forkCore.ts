export type Palette='original'|'pocket'; export type Scene='title'|'routes'|'field'|'complete';
export interface ForkCore {fork_begin(stage:number,trial:number,host:number):void;fork_tick(bits:number,edge:number):number;fork_get(id:number):number;}
export interface ForkFrame {phase:number;stage:number;ticks:number;segment:number;choice:number;driving:boolean;speed:number;distance:number;points:number;serial:number;event:number;left:number;legs:number;paths:{length:number;kind:number;eta:number}[];}
export function readFork(c:ForkCore):ForkFrame{
 const n=(i:number)=>c.fork_get(i);
 return {phase:n(0),stage:n(1),ticks:n(2),segment:n(3),choice:n(4),driving:!!n(5),speed:n(6),distance:n(7),points:n(8),serial:n(9),event:n(10),left:n(11),legs:n(12),paths:[{length:n(13),kind:n(14),eta:n(15)},{length:n(16),kind:n(17),eta:n(18)}]};
}
export async function openFork(url:string,signal:AbortSignal):Promise<ForkCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Forkline core '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());const c=instance.exports as unknown as ForkCore;
 if(typeof c.fork_begin!=='function'||typeof c.fork_tick!=='function'||typeof c.fork_get!=='function')throw Error('Missing Forkline core');
 return c;
}
