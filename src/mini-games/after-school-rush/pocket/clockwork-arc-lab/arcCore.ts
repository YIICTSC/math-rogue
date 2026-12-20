export const ARC_STAGES=8;
export const ARC_SHORT_SECONDS=22;
export type ArcPalette='original'|'pocket';
export type ArcCore={arc_begin:(stage:number,trial:number)=>number;arc_tick:(mask:number)=>number;arc_cancel:()=>number;
 arc_get:(field:number)=>number;arc_sample:(index:number,axis:number)=>number;};
export const arcFields=['phase','tick','x','y','vy','air','pivot','knee-x','knee-y','tip-x','tip-y','got','goal','hearts','life','shield',
 'jumps','braces','hits','event','note','stage','trial','limit','score','gx','gy'] as const;
export const readArc=(w:ArcCore)=>{
 const v=Object.fromEntries(arcFields.map((key,i)=>[key,w.arc_get(i)])) as Record<typeof arcFields[number],number>;
 return {v,samples:Array.from({length:v.goal},(_,i)=>[w.arc_sample(i,0),w.arc_sample(i,1)] as const)};
};
export type ArcFrame=ReturnType<typeof readArc>;
export async function fetchArc(url:string,signal:AbortSignal):Promise<ArcCore>{
 const r=await fetch(url,{signal});
 if(!r.ok)throw new Error('Cannot open the Clockwork Arc Lab');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());
 const p=instance.exports as unknown as ArcCore;
 if(typeof p.arc_begin!=='function'||typeof p.arc_tick!=='function'||typeof p.arc_cancel!=='function'||
  typeof p.arc_get!=='function'||typeof p.arc_sample!=='function')throw new Error('Clockwork Arc Lab invalid kernel');
 return p;
}
