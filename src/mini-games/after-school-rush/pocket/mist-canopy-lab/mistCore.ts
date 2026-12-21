export type Palette='original'|'pocket';export type Scene='title'|'routes'|'field'|'complete';
export interface MistCore{mist_begin(stage:number,trial:number,host:number):void;mist_tick(mask:number,edge:number):number;mist_get(id:number):number;}
export interface MistFrame{phase:number;stage:number;ticks:number;slot:number;ink:number;marks:number;guard:number;stock:number;points:number;serial:number;event:number;left:number;charge:number;shade:boolean;wave:number;age:number;interval:number;lane:number;count:number;}
export function readMist(c:MistCore):MistFrame{
 const n=(i:number)=>c.mist_get(i);return {phase:n(0),stage:n(1),ticks:n(2),slot:n(3),ink:n(4),marks:n(5),guard:n(6),stock:n(7),points:n(8),serial:n(9),event:n(10),left:n(11),charge:n(12),shade:!!n(13),wave:n(14),age:n(15),interval:n(16),lane:n(17),count:n(18)};
}
export async function openMist(url:string,signal:AbortSignal):Promise<MistCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Mist core '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());const c=instance.exports as unknown as MistCore;
 if(typeof c.mist_begin!=='function'||typeof c.mist_tick!=='function'||typeof c.mist_get!=='function')throw Error('Missing Mist core');
 return c;
}
