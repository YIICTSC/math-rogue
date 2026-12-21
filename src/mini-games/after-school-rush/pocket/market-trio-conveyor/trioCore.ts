export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface Engine{trio_begin(room:number,trial:number,host:number):void;trio_tick(k:number):number;trio_get(i:number):number;}
export interface State{phase:number;room:number;index:number;track:number;ticks:number;sent:number;event:number;serial:number;score:number;position:number;lane:number;spin:number;gap:number;brake:boolean;count:number;tray:number[];order:number[];}
export function snapshot(c:Engine):State{
 const v=(n:number)=>c.trio_get(n);
 return {phase:v(0),room:v(1),index:v(2),track:v(3),ticks:v(4),sent:v(5),event:v(6),serial:v(7),score:v(8),
 position:v(9),lane:v(10),spin:v(11),gap:v(12),brake:!!v(13),count:v(14),tray:[v(16),v(17),v(18)],order:[v(24),v(25),v(26)]};
}
export async function boot(url:string,signal:AbortSignal):Promise<Engine>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Missing market conveyor engine');
 const c=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as Engine;
 if(typeof c.trio_begin!=='function'||typeof c.trio_tick!=='function'||typeof c.trio_get!=='function')throw Error('Incomplete market conveyor engine');
 return c;
}
