export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface PulseRailCore {pulse_begin(stage:number,short:number,host:number):void;pulse_tick(edge:number):number;pulse_get(i:number):number}
export const fields=["phase","age","x","lane","dir","sx","slane","marked","charge","event","serial","armor","left","need","score","room","goal","goalLane","charger","grace","charges"] as const;
export type PulseFrame=Record<typeof fields[number],number>;
export function readPulseRail(core:PulseRailCore):PulseFrame {
 return Object.fromEntries(fields.map((k,n)=>[k,core.pulse_get(n)])) as PulseFrame;
}
export async function openPulseRail(url:string,signal:AbortSignal):Promise<PulseRailCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Pulse Rail '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as PulseRailCore;
 if(typeof c.pulse_begin!=='function'||typeof c.pulse_tick!=='function'||typeof c.pulse_get!=='function')throw Error('Invalid Pulse Rail engine');
 return c;
}
