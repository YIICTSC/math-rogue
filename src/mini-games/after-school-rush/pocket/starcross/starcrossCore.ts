export const STAR_W=128,STAR_H=64,STAR_HZ=60;
export type StarPalette='original'|'pocket';
export type StarLanguage='en'|'kana';
export type StarCore={
 starcross_reset():void;starcross_restore_unlock(n:number):void;starcross_restore_cell(i:number,v:number):void;
 starcross_finish_resume(x:number,y:number,count:number):void;starcross_cancel_input():void;starcross_tick(mask:number):void;starcross_read(i:number):number;
};
export type StarScreen={
 phase:number;stage:number;unlocked:number;x:number;y:number;n:number;edits:number;matched:number;expected:number;stageCount:number;
 complete:boolean;stamp:number;serial:number;previewSize:number;chord:number;lit:number;
 grid:number[];rows:number[][];cols:number[][];rowDone:boolean[];colDone:boolean[];
};
export function starSnapshot(core:StarCore):StarScreen{
 const r=core.starcross_read,n=r(5);
 const clues=(base:number)=>Array.from({length:n},(_,i)=>Array.from({length:8},(_,j)=>r(base+i*8+j)).filter(Boolean));
 return {phase:r(0),stage:r(1),unlocked:r(2),x:r(3),y:r(4),n,edits:r(6),matched:r(7),expected:r(8),stageCount:r(9),complete:!!r(10),stamp:r(11),
   serial:r(12),previewSize:r(13),chord:r(14),lit:r(15),grid:Array.from({length:n*n},(_,i)=>r(32+i)),
   rows:clues(256),cols:clues(384),rowDone:Array.from({length:n},(_,i)=>!!r(512+i)),colDone:Array.from({length:n},(_,i)=>!!r(544+i))};
}
export async function loadStarCross(url:string,signal?:AbortSignal):Promise<StarCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Starcross rule kernel unavailable');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as StarCore;
 if([c.starcross_reset,c.starcross_restore_unlock,c.starcross_restore_cell,c.starcross_finish_resume,c.starcross_cancel_input,c.starcross_tick,c.starcross_read].some(v=>typeof v!=='function'))
   throw Error('Unexpected Starcross rule exports');
 return c;
}
