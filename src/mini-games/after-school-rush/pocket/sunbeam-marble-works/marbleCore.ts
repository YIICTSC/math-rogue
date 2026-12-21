export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface Engine{marble_begin(room:number,trial:number,host:number):void;marble_tick(k:number):number;marble_get(i:number):number;}
export interface State{
 phase:number;room:number;entry:number;placed:number;ticks:number;balls:number;event:number;serial:number;score:number;
 row:number;col:number;flying:boolean;cup:number;x:number;y:number;sub:number;via:number;strikes:number;turns:number;oldX:number;pegs:number[];goals:number[];
}
export function snapshot(c:Engine):State{
 const v=(n:number)=>c.marble_get(n);
 return {phase:v(0),room:v(1),entry:v(2),placed:v(3),ticks:v(4),balls:v(5),event:v(6),serial:v(7),score:v(8),row:v(9),col:v(10),flying:!!v(11),
   cup:v(12),x:v(13),y:v(14),sub:v(15),via:v(16),strikes:v(17),turns:v(18),oldX:v(20),
   pegs:Array.from({length:35},(_,i)=>v(24+i)),goals:Array.from({length:v(19)},(_,i)=>v(64+i))};
}
export async function boot(url:string,signal:AbortSignal):Promise<Engine>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Missing marble works engine');
 const c=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as Engine;
 if(typeof c.marble_begin!=='function'||typeof c.marble_tick!=='function'||typeof c.marble_get!=='function')throw Error('Incomplete marble works engine');
 return c;
}