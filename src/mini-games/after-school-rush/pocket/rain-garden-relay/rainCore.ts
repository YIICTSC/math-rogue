export const RAIN_STAGES=8;
export const RAIN_TRIAL_SECONDS=25;
export type RainPalette='original'|'pocket';
export type RainCore={
 rain_begin:(stage:number,trial:number)=>number;
 rain_tick:(input:number)=>number;
 rain_cancel:()=>number;
 rain_get:(field:number)=>number;
 rain_drop:(i:number,field:number)=>number;
};
export const RAIN_FIELDS=['phase','tick','lane','water','cap','west','east','need-west','need-east','gate-west','gate-east',
 'caught','delivered','score','spills','event','note','limit','trial','stage','fall','budget','side','window','period'] as const;
export function readRain(core:RainCore){
 return {f:Object.fromEntries(RAIN_FIELDS.map((name,i)=>[name,core.rain_get(i)])) as Record<typeof RAIN_FIELDS[number],number>,
 drops:Array.from({length:3},(_,i)=>[core.rain_drop(i,0),core.rain_drop(i,1)] as const).filter(d=>d[0]>=0)};
}
export type RainFrame=ReturnType<typeof readRain>;
/** Read the same handoff prerequisites as the core, never imply an unavailable action. */
export function rainBedHint(f:RainFrame['f']):'interior'|'done'|'dry'|'wait'|'ready'{
 if(f.lane!==0&&f.lane!==5)return 'interior';
 const left=f.lane===0;
 if(left?f.west>=f['need-west']:f.east>=f['need-east'])return 'done';
 if(f.water===0)return 'dry';
 return (left?f['gate-west']:f['gate-east'])>0?'ready':'wait';
}
export async function loadRain(url:string,signal:AbortSignal):Promise<RainCore>{
 const r=await fetch(url,{signal});
 if(!r.ok)throw new Error('Rain Garden Relay cannot be loaded');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());
 const e=instance.exports as unknown as RainCore;
 if(typeof e.rain_begin!=='function'||typeof e.rain_tick!=='function'||typeof e.rain_cancel!=='function'||typeof e.rain_get!=='function'||typeof e.rain_drop!=='function')throw new Error('Rain Garden Relay invalid core');
 return e;
}
