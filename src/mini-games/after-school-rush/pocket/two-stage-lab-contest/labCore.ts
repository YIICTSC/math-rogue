export const fields=['phase','ticks','level','trial','untimed','round','length','step','age','henergy','cenergy','hseals','cseals','hfirst','hsecond','cfirst','csecond','hguard','cguard','hvalue','cvalue','result','started','committed','history','event','left','score'] as const;
export type LabState=Record<typeof fields[number],number>;
export type LabCore={lab_begin:(stage:number,trial:number,untimed:number)=>void;lab_tick:(mask:number)=>number;lab_get:(field:number)=>number;lab_restore:(stage:number,completed:number,history:number)=>number};
export type LabPalette='original'|'pocket';
export type LabScene='title'|'guide'|'levels'|'field'|'complete';
export type LabSave={stage:number;completed:number;history:number};
export async function openLab(url:string,signal:AbortSignal):Promise<LabCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Missing measurement core');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const e=instance.exports as unknown as LabCore;
 if(typeof e.lab_begin!=='function'||typeof e.lab_tick!=='function'||typeof e.lab_get!=='function'||typeof e.lab_restore!=='function')throw new Error('Invalid measurement core');
 return e;
}
export function readLab(c:LabCore):LabState{return Object.fromEntries(fields.map((k,i)=>[k,c.lab_get(i)])) as LabState;}
export function checkpointLab(s:LabState):LabSave{return {stage:s.level,completed:s.committed,history:s.history};}
export function restoreLab(c:LabCore,s:LabSave,stage:number){return s.stage===stage&&[s.stage,s.completed,s.history].every(Number.isInteger)&&Boolean(c.lab_restore(s.stage,s.completed,s.history));}
