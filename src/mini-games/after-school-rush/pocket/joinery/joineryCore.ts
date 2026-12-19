export const JOIN_W=128,JOIN_H=64,GRID_W=17,GRID_H=9;
export const JOIN_KEYS={left:1,right:2,up:4,down:8,a:16,b:32} as const;
export type JoinPalette='original'|'pocket';
export type JoinLanguage='en'|'kana';
export type JoineryCore={joinery_reset():void;joinery_restore(value:number):void;joinery_tick(mask:number):void;joinery_cancel_input():void;joinery_read(i:number):number};
export type JoineryScreen={
 phase:number;stage:number;unlocked:number;x:number;y:number;holding:number;bad:boolean;moves:number;filled:number;needed:number;
 complete:boolean;count:number;stamp:number;stageCount:number;fit:number;grid:number[];target:boolean[];
};
export function joinerySnapshot(core:JoineryCore):JoineryScreen{
 const r=core.joinery_read;
 return {phase:r(0),stage:r(1),unlocked:r(2),x:r(3),y:r(4),holding:r(5),bad:!!r(6),moves:r(7),filled:r(8),needed:r(9),complete:!!r(10),count:r(11),stamp:r(12),stageCount:r(13),fit:r(14),
   grid:Array.from({length:GRID_W*GRID_H},(_,i)=>r(64+i)),target:Array.from({length:GRID_W*GRID_H},(_,i)=>!!r(256+i))};
}
export async function loadJoinery(url:string,signal?:AbortSignal):Promise<JoineryCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Joinery rule kernel unavailable');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const core=instance.exports as unknown as JoineryCore;
 if([core.joinery_reset,core.joinery_restore,core.joinery_tick,core.joinery_cancel_input,core.joinery_read].some(x=>typeof x!=='function'))throw Error('Unexpected Joinery rule exports');
 return core;
}
