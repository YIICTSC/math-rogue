export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface WaterHatchCore {hatch_begin(stage:number,short:number,host:number):void;hatch_tick(edge:number,held:number):number;hatch_get(i:number):number}
export const fields=['phase','age','x','y','face','docked','filling','north','south','done','need','spills','left','score','event','serial','room','goalX','goalY','northGoal','southGoal','walls0','walls1','walls2','walls3','walls4','flow'] as const;
export type HatchFrame=Record<typeof fields[number],number>;
export function readWaterHatch(core:WaterHatchCore):HatchFrame{
 return Object.fromEntries(fields.map((k,n)=>[k,core.hatch_get(n)])) as HatchFrame;
}
export async function openWaterHatch(url:string,signal:AbortSignal):Promise<WaterHatchCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Water stop: '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const x=instance.exports as unknown as WaterHatchCore;
 if(!x.hatch_begin||!x.hatch_tick||!x.hatch_get)throw Error('Invalid water stop engine');
 return x;
}
