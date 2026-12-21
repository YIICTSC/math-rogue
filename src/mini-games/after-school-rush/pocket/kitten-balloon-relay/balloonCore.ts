export type Scene='title'|'routes'|'field'|'complete';
export type Palette='original'|'pocket';
export interface BalloonCore{balloon_begin(stage:number,trial:number,host:number):void;balloon_tick(mask:number):number;balloon_get(field:number):number;}
export interface BalloonFrame{phase:number;stage:number;player:number;x:number;y:number;stamps:number;target:number;miss:number;serial:number;event:number;score:number;left:number;power:number;hoop:number;hoopY:number;high:boolean;vy:number;vx:number;returns:number;radius:number;serve:number;ticks:number;}
export function readBalloon(c:BalloonCore):BalloonFrame{
 const g=(n:number)=>c.balloon_get(n);
 return {phase:g(0),stage:g(1),player:g(2),x:g(3)/8,y:g(4)/8,stamps:g(5),target:g(6),miss:g(7),serial:g(8),event:g(9),score:g(10),left:g(11),power:g(12),hoop:g(13),hoopY:g(14)/8,high:g(15)!==0,vy:g(16),vx:g(17),returns:g(18),radius:g(19),serve:g(20),ticks:g(21)};
}
export async function openBalloon(url:string,signal:AbortSignal):Promise<BalloonCore>{
 const r=await fetch(url,{signal});
 if(!r.ok)throw Error('Balloon core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());
 const c=instance.exports as unknown as BalloonCore;
 if(!c.balloon_begin||!c.balloon_tick||!c.balloon_get)throw Error('Invalid balloon core');
 return c;
}
