export type Palette='original'|'pocket'; export type Scene='title'|'sites'|'field'|'complete';
export interface MoonCore{moon_begin(stage:number,trial:number,host:number):void;moon_tick(mask:number):number;moon_get(field:number):number;}
export interface MoonFrame{phase:number;stage:number;x:number;h:number;sx:number;sy:number;a:number;f:number;t:number;r:number;serial:number;event:number;points:number;
 pad:number;half:number;drop:number;slide:number;capacity:number;left:number;lift:number;brake:number;inside:number;ridge:number;}
export function readMoon(c:MoonCore):MoonFrame{
 const v=(n:number)=>c.moon_get(n);
 return {phase:v(0),stage:v(1),x:v(2),h:v(3),sx:v(4),sy:v(5),a:v(6),f:v(7),t:v(8),r:v(9),serial:v(10),event:v(11),points:v(12),pad:v(13),half:v(14),
 drop:v(15),slide:v(16),capacity:v(17),left:v(18),lift:v(19),brake:v(20),inside:v(21),ridge:v(22)};
}
export async function openMoon(url:string,signal:AbortSignal):Promise<MoonCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Quiet Moon core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as MoonCore;
 if(typeof c.moon_begin!=='function'||typeof c.moon_tick!=='function'||typeof c.moon_get!=='function')throw Error('Missing Quiet Moon core');
 return c;
}
