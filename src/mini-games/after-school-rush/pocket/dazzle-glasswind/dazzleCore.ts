export const enum DazPhase {Title,Select,Play,Pause,Clear,Retry,Finished,TimeUp}
export type DazPalette='original'|'pocket';
export type DazCore={
 daz_reset:(stage:number,trial:number)=>void;daz_tick:(mask:number)=>void;daz_clear_input:()=>void;
 daz_read:(field:number)=>number;daz_tile:(col:number,row:number)=>number;daz_object:(index:number)=>number;
};
export type DazScreen={
 phase:DazPhase;stage:number;saved:number;menu:number;choice:number;x:number;y:number;vx:number;vy:number;
 cx:number;cy:number;ticks:number;remaining:number;ground:boolean;jump:number;keys:number;coins:number;hearts:number;
 lives:number;played:boolean;damage:number;cue:number;active:number;finished:number;right:boolean;trial:boolean;
 practice:boolean;required:number;width:number;height:number;courses:number;boosts:number;best:number;
};
export function readDazzle(c:DazCore,best:number):DazScreen{
 const r=c.daz_read;
 return {phase:r(0),stage:r(1),saved:r(2),menu:r(3),choice:r(4),x:r(5)/1000,y:r(6)/1000,vx:r(7)/1000,vy:r(8)/1000,
  cx:r(9),cy:r(10),ticks:r(11),remaining:r(12),ground:!!r(13),jump:r(14),keys:r(15),coins:r(16),hearts:r(17),
  lives:r(18),played:!!r(19),damage:r(20),cue:r(21),active:r(22),finished:r(23),right:!!r(24),trial:!!r(25),
  practice:!!r(26),required:r(27),width:r(28),height:r(29),courses:r(30),boosts:r(32),best};
}
export async function loadDazzle(url:string,signal:AbortSignal):Promise<DazCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Glasswind course rules are unavailable.');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as DazCore;
 if([c.daz_reset,c.daz_tick,c.daz_clear_input,c.daz_read,c.daz_tile,c.daz_object].some(f=>typeof f!=='function'))throw Error('Unexpected Dazzle Dash rules.');
 return c;
}
