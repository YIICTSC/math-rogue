export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface Engine{postcard_begin(room:number,trial:number,host:number):void;postcard_tick(k:number):number;postcard_get(i:number):number;}
export interface State{
 phase:number;room:number;blank:number;side:number;ticks:number;moves:number;event:number;serial:number;score:number;
 preview:boolean;undo:boolean;from:number;to:number;animation:number;cells:number[];
}
export function snapshot(c:Engine):State{
 const v=(n:number)=>c.postcard_get(n);
 return {phase:v(0),room:v(1),blank:v(2),side:v(3),ticks:v(4),moves:v(5),event:v(6),serial:v(7),score:v(8),preview:!!v(9),undo:!!v(10),
 from:v(11),to:v(12),animation:v(13),cells:Array.from({length:v(3)**2},(_,i)=>v(16+i))};
}
export async function boot(url:string,signal:AbortSignal):Promise<Engine>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Missing postcard engine');
 const c=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as Engine;
 if(typeof c.postcard_begin!=='function'||typeof c.postcard_tick!=='function'||typeof c.postcard_get!=='function')throw Error('Incomplete postcard engine');
 return c;
}
