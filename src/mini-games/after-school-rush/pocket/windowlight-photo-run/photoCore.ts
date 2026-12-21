export type Palette='original'|'pocket';export type Scene='title'|'routes'|'field'|'complete';
export interface PhotoCore {photo_begin(stage:number,trial:number,host:number):void;photo_tick(mask:number,edge:number):number;photo_get(id:number):number;}
export interface Subject {x:number;y:number;plane:number;kind:number;}
export interface PhotoFrame {phase:number;stage:number;ticks:number;x:number;plane:number;taken:number;frame:number;stock:number;points:number;serial:number;event:number;left:number;y:number;last:number;aim:number;target:number;occluded:boolean;total:number;subjects:Subject[];}
export function readPhoto(c:PhotoCore):PhotoFrame{
 const n=(i:number)=>c.photo_get(i);
 return {phase:n(0),stage:n(1),ticks:n(2),x:n(3),plane:n(4),taken:n(5),frame:n(6),stock:n(7),points:n(8),serial:n(9),event:n(10),left:n(11),y:n(12),last:n(13),aim:n(14),target:n(15),occluded:!!n(16),total:n(17),subjects:Array.from({length:4},(_,i)=>{const k=18+4*i;return {x:n(k),y:n(k+1),plane:n(k+2),kind:n(k+3)};})};
}
export async function openPhoto(url:string,signal:AbortSignal):Promise<PhotoCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Photo core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as PhotoCore;
 if(typeof c.photo_begin!=='function'||typeof c.photo_tick!=='function'||typeof c.photo_get!=='function')throw Error('Missing Photo core');
 return c;
}