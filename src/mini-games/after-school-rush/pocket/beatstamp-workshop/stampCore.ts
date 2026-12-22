export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface BeatstampCore {stamp_begin(stage:number,short:number,host:number):void;stamp_tick(edge:number):number;stamp_get(i:number):number}
export const fields=['phase','age','queued','marked','ink','beat','ready','lead','width','event','serial','length','left','need','score','room','glow','feedback','note0','note1','note2','note3','note4'] as const;
export type StampFrame=Record<typeof fields[number],number>;
export function readBeatstamp(core:BeatstampCore):StampFrame {
 return Object.fromEntries(fields.map((k,n)=>[k,core.stamp_get(n)])) as StampFrame;
}
export async function openBeatstamp(url:string,signal:AbortSignal):Promise<BeatstampCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Beatstamp '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as BeatstampCore;
 if(typeof c.stamp_begin!=='function'||typeof c.stamp_tick!=='function'||typeof c.stamp_get!=='function')throw Error('Invalid Beatstamp engine');
 return c;
}
