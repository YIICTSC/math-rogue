export const enum CanopyPhase {Title,Shelf,Play,Pause,Clear,Drop,Time,Finish}
export type CanopyPalette='original'|'pocket';
export type CanopyCore={mb_reset:(open:number,trial:number,host:number)=>void;mb_tick:(mask:number)=>void;mb_release:()=>void;mb_read:(n:number)=>number};
export type CanopyScreen={phase:number;stage:number;selected:number;open:number;frame:number;x:number;y:number;vy:number;ground:boolean;balloon:boolean;air:number;
 caught:number;bits:number;falls:number;points:number;qualified:boolean;glided:boolean;jumps:number;feathers:number;peak:number;exit:number;capacity:number;
 signal:number;soil:[number,number,number][];beads:[number,number,number][]};
export async function loadCanopy(url:string,signal?:AbortSignal):Promise<CanopyCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Canopy module: '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer()),c=instance.exports as unknown as CanopyCore;
 if(typeof c.mb_reset!=='function'||typeof c.mb_tick!=='function'||typeof c.mb_release!=='function'||typeof c.mb_read!=='function')throw Error('Invalid Canopy module');
 return c;
}
export function readCanopy(c:CanopyCore):CanopyScreen{
 const r=c.mb_read,t=(n:number):[number,number,number]=>[r(n),r(n+1),r(n+2)];
 return {phase:r(0),stage:r(1),selected:r(2),open:r(3),frame:r(4),x:r(5),y:r(6),vy:r(7),ground:!!r(8),balloon:!!r(9),air:r(10),caught:r(11),bits:r(12),
 falls:r(13),points:r(14),qualified:!!r(15),glided:!!r(16),jumps:r(17),feathers:r(18),peak:r(19),exit:r(20),capacity:r(21),signal:r(24),
 soil:Array.from({length:r(22)},(_,i)=>t(40+i*3)),beads:Array.from({length:r(23)},(_,i)=>t(70+i*3))};
}
