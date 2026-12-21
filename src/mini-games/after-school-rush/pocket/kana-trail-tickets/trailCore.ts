export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface Engine{trail_begin(room:number,trial:number,host:number):void;trail_tick(k:number):number;trail_get(i:number):number;}
export interface State{phase:number;room:number;x:number;y:number;ticks:number;sent:number;event:number;serial:number;score:number;axis:boolean;index:number;ink:number;length:number;flash:number;short:boolean;cells:number[];}
export function snapshot(c:Engine):State{
 const v=(n:number)=>c.trail_get(n);
 return {phase:v(0),room:v(1),x:v(2),y:v(3),ticks:v(4),sent:v(5),event:v(6),serial:v(7),score:v(8),axis:!!v(9),index:v(10),ink:v(11),length:v(12),flash:v(13),short:!!v(14),
 cells:Array.from({length:32},(_,i)=>v(i+16))};
}
export async function boot(url:string,signal:AbortSignal):Promise<Engine>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Missing Kana Trail Tickets engine');
 const c=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as Engine;
 if(typeof c.trail_begin!=='function'||typeof c.trail_tick!=='function'||typeof c.trail_get!=='function')throw Error('Incomplete Kana Trail Tickets engine');
 return c;
}
