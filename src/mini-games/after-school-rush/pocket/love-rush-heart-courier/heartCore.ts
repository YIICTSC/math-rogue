export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface HeartCore {
 heart_begin(stage:number,short:number,external:number):void;
 heart_tick(held:number):number;
 heart_get(field:number):number;
}
export const fields=['phase','age','lane','row','points','hearts','clouds','shields','fuel','breeze','speed','event','serial','left','quota','needCloud','paused','spawned','hits','bad','collisions','fuels','boosts','cooldown','scroll','room'] as const;
type Drop={type:number;lane:number;y:number};
type Pulse={active:number;lane:number;y:number};
export type HeartFrame=Record<(typeof fields)[number],number>&{drops:Drop[];rays:Pulse[]};
export function readHeart(core:HeartCore):HeartFrame{
 const s=Object.fromEntries(fields.map((k,i)=>[k,core.heart_get(i)])) as Omit<HeartFrame,'drops'|'rays'>;
 return {...s,drops:Array.from({length:12},(_,i)=>({type:core.heart_get(26+i*3),lane:core.heart_get(27+i*3),y:core.heart_get(28+i*3)})),rays:Array.from({length:3},(_,i)=>({active:core.heart_get(62+i*3),lane:core.heart_get(63+i*3),y:core.heart_get(64+i*3)}))};
}
export async function openHeart(url:string,signal:AbortSignal):Promise<HeartCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Heart courier: '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const core=instance.exports as unknown as HeartCore;
 if(typeof core.heart_begin!=='function'||typeof core.heart_tick!=='function'||typeof core.heart_get!=='function')throw Error('Invalid heart courier engine');
 return core;
}
