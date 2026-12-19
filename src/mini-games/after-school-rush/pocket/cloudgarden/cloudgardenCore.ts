export const CLOUD_W=128,CLOUD_H=64,CLOUD_HZ=60;
export const CLOUD_KEYS={left:1,right:2,up:4,down:8,a:16,b:32} as const;
export type CloudPalette='original'|'pocket';
export type CloudLcdLanguage='en'|'kana';
export type CloudCore={
  toyokumono_reset(seed:number):void;
  toyokumono_restore_best(points:number):void;
  toyokumono_tick(mask:number):void;
  toyokumono_read(i:number):number;
};
export type CloudScreen={
  phase:number;score:number;cloudsLeft:number;x:number;y:number;vx:number;vy:number;
  frame:number;wind:number;autoRain:number;sprouts:number;best:number;cue:number;cloudCount:number;ticks:number;
  visibility:number;countdown:number;fast:boolean;menu:number;confirm:number;newRecord:boolean;
  grounds:Array<{wet:number;growth:number;life:number;power:number}>;
  clouds:Array<{x:number;y:number;life:number}>;
  flowers:Array<{x:number;y:number}>;
};
export function cloudSnapshot(core:CloudCore):CloudScreen{
  const r=core.toyokumono_read;
  const grounds=Array.from({length:16},(_,i)=>({wet:r(32+i*4),growth:r(33+i*4),life:r(34+i*4),power:r(35+i*4)}));
  const clouds=Array.from({length:16},(_,i)=>({x:r(96+i*3)>>6,y:r(97+i*3),life:r(98+i*3)}));
  const flowers=Array.from({length:32},(_,i)=>({x:r(144+i*2)>>6,y:r(145+i*2)>>6}));
  return {phase:r(0),score:r(1),cloudsLeft:r(2),x:r(3)>>6,y:r(4)>>6,vx:r(5),vy:r(6),
    frame:r(7),wind:r(8),autoRain:r(9),sprouts:r(10),best:r(11),cue:r(12),cloudCount:r(13),ticks:r(21),
    visibility:r(14),countdown:r(15),fast:!!r(17),menu:r(18),confirm:r(19),newRecord:!!r(20),grounds,clouds,flowers};
}
export async function loadCloudCore(url:string,signal?:AbortSignal):Promise<CloudCore>{
  const response=await fetch(url,{signal});
  if(!response.ok)throw Error('Cloudgarden native rules unavailable');
  const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
  const core=instance.exports as unknown as CloudCore;
  if([core.toyokumono_reset,core.toyokumono_restore_best,core.toyokumono_tick,core.toyokumono_read].some(x=>typeof x!=='function')){
    throw Error('Unexpected Cloudgarden rules');
  }
  return core;
}
