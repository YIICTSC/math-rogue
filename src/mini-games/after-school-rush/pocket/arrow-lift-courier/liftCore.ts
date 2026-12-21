export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface Engine{lift_begin(room:number,trial:number,host:number):void;lift_tick(k:number):number;lift_get(i:number):number;}
export interface State{phase:number;room:number;player:number;parcel:boolean;ticks:number;rides:number;event:number;serial:number;score:number;
 mask:number;survey:boolean;rider:number;ready:boolean;cells:number[];rafts:{pos:number;dir:number}[];}
export function snapshot(c:Engine):State{
 const v=(n:number)=>c.lift_get(n);
 return {phase:v(0),room:v(1),player:v(2),parcel:!!v(3),ticks:v(4),rides:v(5),event:v(6),serial:v(7),score:v(8),mask:v(9),survey:!!v(10),
 rider:v(12),ready:!!v(13),cells:Array.from({length:45},(_,i)=>v(i+16)),rafts:Array.from({length:v(11)},(_,i)=>({pos:v(64+i),dir:v(72+i)}))};
}
export async function boot(url:string,signal:AbortSignal):Promise<Engine>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Missing arrow lift engine');
 const c=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as Engine;
 if(typeof c.lift_begin!=='function'||typeof c.lift_tick!=='function'||typeof c.lift_get!=='function')throw Error('Incomplete arrow lift engine');
 return c;
}
