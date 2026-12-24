export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface PulseCore {
 pulse_begin(stage:number,short:number,external:number):void;
 pulse_tick(held:number):number;
 pulse_get(field:number):number;
}
export const fields=['phase','age','cursor','head','heading','placed','remaining','pressure','points','filtered','valved','settling','event','serial','fault','distance','left','room','next','next2','next3','source','sink','edits']as const;
export type PulseFrame=Record<(typeof fields)[number],number>&{grid:number[];wet:number[];queue:number[]};
export function readPulse(core:PulseCore):PulseFrame{
 const s=Object.fromEntries(fields.map((k,i)=>[k,core.pulse_get(i)])) as Omit<PulseFrame,'grid'|'wet'|'queue'>;
 return {...s,grid:Array.from({length:45},(_,i)=>core.pulse_get(24+i)),wet:Array.from({length:45},(_,i)=>core.pulse_get(72+i)),queue:[s.next,s.next2,s.next3]};
}
export async function openPulse(url:string,signal:AbortSignal):Promise<PulseCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Water lab: '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const core=instance.exports as unknown as PulseCore;
 if(typeof core.pulse_begin!=='function'||typeof core.pulse_tick!=='function'||typeof core.pulse_get!=='function')throw Error('Invalid waterlab engine');
 return core;
}
