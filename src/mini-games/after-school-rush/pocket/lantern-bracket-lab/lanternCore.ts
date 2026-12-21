export type Palette='original'|'pocket';
export type Phase='title'|'levels'|'field'|'complete';
export interface LanternCore{
 lantern_begin(room:number,short:number,hostClock:number):void;
 lantern_tick(input:number):number;
 lantern_get(field:number):number;
}
const fields=['phase','room','cursor','moves','cap','ticks','dark','event','serial','flipped','score','canFlip'] as const;
export type LanternState=Record<(typeof fields)[number],number>&{cells:number[]};
export function snapshot(c:LanternCore):LanternState{
 const v=(i:number)=>c.lantern_get(i);
 return {phase:v(0),room:v(1),cursor:v(2),moves:v(3),cap:v(4),ticks:v(5),dark:v(6),event:v(7),serial:v(8),flipped:v(9),score:v(10),canFlip:v(11),
  cells:Array.from({length:42},(_,i)=>v(16+i))};
}
export async function openLantern(url:string,signal:AbortSignal):Promise<LanternCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Lantern engine '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());
 const c=instance.exports as unknown as LanternCore;
 if(typeof c.lantern_begin!=='function'||typeof c.lantern_tick!=='function'||typeof c.lantern_get!=='function')throw Error('Incomplete lantern engine');
 return c;
}
