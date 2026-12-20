export const enum KnightPhase{Title,Shelf,Ready,Moving,Falling,Result,Pause,Ending}
export type KnightPalette='original'|'pocket';
export type KnightCore={
 knight_reset(unlocked:number,trial:number):void;knight_open(stage:number):number;knight_tick(mask:number):void;
 knight_release():void;knight_read(index:number):number;
};
export type KnightScreen={
 phase:KnightPhase;stage:number;unlocked:number;x:number;y:number;tx:number;ty:number;rad:number;wait:number;
 bx:number;by:number;beacons:number;goal:number;score:number;elapsed:number;fast:boolean;moves:number;outcome:number;trial:boolean;
 levels:number;menu:number;timer:number;holes:number;tiles:number[];
};
export function readKnight(c:KnightCore):KnightScreen{
 const r=c.knight_read;
 return {phase:r(0),stage:r(1),unlocked:r(2),x:r(3),y:r(4),tx:r(5),ty:r(6),rad:r(7),wait:r(8),bx:r(9),by:r(10),
 beacons:r(11),goal:r(12),score:r(13),elapsed:r(14),fast:!!r(15),moves:r(16),outcome:r(17),trial:!!r(18),levels:r(19),menu:r(20),
 timer:r(21),holes:r(22),tiles:Array.from({length:32},(_,i)=>r(i+32))};
}
export async function loadKnight(url:string,signal?:AbortSignal):Promise<KnightCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('Movement rules unavailable.');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as KnightCore;
 for(const fn of [c.knight_reset,c.knight_open,c.knight_tick,c.knight_release,c.knight_read])if(typeof fn!=='function')throw new Error('Unexpected movement rules.');
 return c;
}
