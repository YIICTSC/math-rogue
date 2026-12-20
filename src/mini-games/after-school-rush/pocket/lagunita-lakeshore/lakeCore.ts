export const enum LakePhase {Title,Select,Play,Clear,Time,Finish}
export type LakePalette='original'|'pocket';
export type LakeCore={
 lag_reset:(cleared:number,trial:number)=>void;
 lag_clear_input:()=>void;
 lag_tick:(mask:number)=>void;
 lag_read:(field:number)=>number;
 lag_plot:(position:number)=>number;
 lag_built:(kind:number)=>number;
};
export type LakeScreen={
 phase:LakePhase;stage:number;cleared:number;width:number;x:number;chosen:number;
 coins:number;people:number;housing:number;food:number;panel:number;notice:number;
 tick:number;days:number;seconds:number;played:boolean;score:number;elapsed:number;
 menu:number;preview:number;target:number;objective:number;objectiveCount:number;
 known:number;reason:number;trial:boolean;practice:boolean;courses:number;cost:number;
 best:number;
};
export function lakeScreen(c:LakeCore,best:number):LakeScreen{
 const r=c.lag_read;
 return {phase:r(0),stage:r(1),cleared:r(2),width:r(3),x:r(4),chosen:r(5),coins:r(6),people:r(7),
  housing:r(8),food:r(9),panel:r(10),notice:r(11),tick:r(12),days:r(13),seconds:Math.ceil(r(14)/32),
  played:!!r(15),score:r(16),elapsed:r(17),menu:r(20),preview:r(21),target:r(22),objective:r(23),
  objectiveCount:r(24),known:r(25),reason:r(26),trial:!!r(27),practice:!!r(28),courses:r(29),cost:r(30),best};
}
export async function loadLake(address:string,signal:AbortSignal):Promise<LakeCore>{
 const response=await fetch(address,{signal});
 if(!response.ok)throw Error('Lakeshore is not installed.');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as LakeCore;
 if([c.lag_reset,c.lag_clear_input,c.lag_tick,c.lag_read,c.lag_plot,c.lag_built].some(f=>typeof f!=='function'))throw Error('Invalid Lakeshore module.');
 return c;
}
