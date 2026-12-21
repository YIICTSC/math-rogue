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
 const state=Object.fromEntries(fields.map((key,i)=>[key,c.lantern_get(i)])) as LanternState;
 state.cells=Array.from({length:42},(_,i)=>c.lantern_get(16+i));return state;
}
export async function openLantern(url:string,signal:AbortSignal):Promise<LanternCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Lantern engine '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());
 const c=instance.exports as unknown as LanternCore;
 if(typeof c.lantern_begin!=='function'||typeof c.lantern_tick!=='function'||typeof c.lantern_get!=='function')throw Error('Incomplete lantern engine');
 return c;
}
