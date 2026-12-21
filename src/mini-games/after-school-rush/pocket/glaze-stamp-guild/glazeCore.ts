export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface Engine{glaze_begin(room:number,trial:number,host:number):void;glaze_tick(k:number):number;glaze_get(i:number):number;}
export interface State{
 phase:number;room:number;pos:number;stamps:number;ticks:number;moves:number;event:number;serial:number;score:number;
 locks:number;guide:boolean;armed:boolean;glints:number;recent:number;ink:number[];goals:{pos:number;axis:number;ink:number}[];
}
export function snapshot(c:Engine):State{
 const v=(n:number)=>c.glaze_get(n);
 return {phase:v(0),room:v(1),pos:v(2),stamps:v(3),ticks:v(4),moves:v(5),event:v(6),serial:v(7),score:v(8),locks:v(9),guide:!!v(10),armed:!!v(11),
   glints:v(12),recent:v(14),ink:Array.from({length:25},(_,i)=>v(16+i)),goals:Array.from({length:v(13)},(_,i)=>({pos:v(48+i*3),axis:v(49+i*3),ink:v(50+i*3)}))};
}
export async function boot(url:string,signal:AbortSignal):Promise<Engine>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Missing glaze workshop engine');
 const c=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as Engine;
 if(typeof c.glaze_begin!=='function'||typeof c.glaze_tick!=='function'||typeof c.glaze_get!=='function')throw Error('Incomplete glaze workshop engine');
 return c;
}
