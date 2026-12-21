export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface Engine{sunset_begin(room:number,trial:number,host:number):void;sunset_tick(k:number):number;sunset_get(i:number):number;}
export interface State{phase:number;room:number;cursor:number;group:number;ticks:number;left:number;event:number;serial:number;score:number;moves:number;undo:boolean;cells:number[];marked:boolean[];}
export function snapshot(c:Engine):State{
 const v=(x:number)=>c.sunset_get(x);
 return {phase:v(0),room:v(1),cursor:v(2),group:v(3),ticks:v(4),left:v(5),event:v(6),serial:v(7),score:v(8),moves:v(9),undo:!!v(10),
 cells:Array.from({length:36},(_,i)=>v(16+i)),marked:Array.from({length:36},(_,i)=>!!v(64+i))};
}
export async function boot(url:string,signal:AbortSignal):Promise<Engine>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Missing tesserae engine');
 const c=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as Engine;
 if(typeof c.sunset_begin!=='function'||typeof c.sunset_tick!=='function'||typeof c.sunset_get!=='function')throw Error('Incomplete tesserae engine');
 return c;
}
