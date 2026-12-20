export const enum TacklePhase{Title,Dock,Aim,Cast,Reel,Caught,Escaped,Journal,Timeout}
export type TacklePalette='original'|'pocket';
export type TackleScreen={phase:TacklePhase;water:number;unlocked:number;mask:number;depth:number;lane:number;fish:number;pull:number;meter:number;length:number;cast:number;reel:number;time:number;serial:number;journal:number;qualified:boolean;trial:boolean};
export type TackleCore={
 tackle_reset:(unlocked:number,collected:number,trial:number,seed:number)=>void;
 tackle_tick:(mask:number)=>void;tackle_release:()=>void;tackle_read:(key:number)=>number;
};
export function readTackle(c:TackleCore):TackleScreen{
 const r=c.tackle_read;
 return {phase:r(0),water:r(1),unlocked:r(2),mask:r(3),depth:r(4),lane:r(5),fish:r(6),pull:r(7),meter:r(8),
 length:r(9),cast:r(10),reel:r(11),time:r(12),serial:r(13),journal:r(14),qualified:!!r(15),trial:!!r(16)};
}
export async function loadTackle(url:string,signal:AbortSignal):Promise<TackleCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Reel module could not load.');
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer(),{});
 const c=instance.exports as unknown as TackleCore;
 if([c.tackle_reset,c.tackle_tick,c.tackle_release,c.tackle_read].some(fn=>typeof fn!=='function'))throw Error('Reel module is invalid.');
 return c;
}
