export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface SprintCore {
 sprint_begin(stage:number,short:number,external:number):void;
 sprint_tick(held:number):number;
 sprint_get(field:number):number;
}
export type Gate={z:number;deck:number;lane:number;lo:number;hi:number};
export type Cart={z:number;deck:number;lane:number};
export const fields=['phase','deck','lane','speed','distance','points','stamps','shields','event','serial','age','left','quota','finish','needed','started','gcursor','cartn','pacer']as const;
export type SprintFrame=Record<(typeof fields)[number],number>&{gates:Gate[];carts:Cart[]};
export function readSprint(core:SprintCore):SprintFrame{
 const s=Object.fromEntries(fields.map((k,i)=>[k,core.sprint_get(i)])) as Omit<SprintFrame,'gates'|'carts'>;
 return {...s,gates:Array.from({length:s.needed},(_,i)=>{const k=20+i*5;return {z:core.sprint_get(k),deck:core.sprint_get(k+1),lane:core.sprint_get(k+2),lo:core.sprint_get(k+3),hi:core.sprint_get(k+4)}}),
  carts:Array.from({length:s.cartn},(_,i)=>{const k=40+i*3;return {z:core.sprint_get(k),deck:core.sprint_get(k+1),lane:core.sprint_get(k+2)}})};
}
export async function openSprint(url:string,signal:AbortSignal):Promise<SprintCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Skybridge: '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const core=instance.exports as unknown as SprintCore;
 if(typeof core.sprint_begin!=='function'||typeof core.sprint_tick!=='function'||typeof core.sprint_get!=='function')throw Error('Invalid skybridge');
 return core;
}
