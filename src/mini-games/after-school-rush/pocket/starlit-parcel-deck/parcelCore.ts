export type Palette='original'|'pocket'; export type Scene='title'|'routes'|'field'|'complete';
export interface ParcelCore{parcel_begin(stage:number,trial:number,host:number):void; parcel_tick(mask:number,edge:number):number; parcel_get(field:number):number;}
export interface ParcelFrame{phase:number;stage:number;x:number;y:number;ticks:number;stamped:number;charge:number;serial:number;event:number;points:number;bursts:number;left:number;zones:number[];traffic:number[];half:number[];}
export function readParcel(c:ParcelCore):ParcelFrame{
 const v=(n:number)=>c.parcel_get(n);
 return {phase:v(0),stage:v(1),x:v(2),y:v(3),ticks:v(4),stamped:v(5),charge:v(6),serial:v(7),event:v(8),points:v(9),bursts:v(10),left:v(11),
 zones:[v(12),v(13),v(14)],traffic:[v(16),v(17),v(18),v(19),v(20),v(21)],half:[v(22),v(23),v(24)]};
}
export async function openParcel(url:string,signal:AbortSignal):Promise<ParcelCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Parcel core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as ParcelCore;
 if(typeof c.parcel_begin!=='function'||typeof c.parcel_tick!=='function'||typeof c.parcel_get!=='function')throw Error('Missing parcel core');
 return c;
}
