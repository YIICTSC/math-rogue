export const WATER_W=128,WATER_H=64;
export const WATER_KEYS={left:1,right:2,up:4,down:8,a:16,b:32} as const;
export type WaterlinePalette='original'|'pocket';
export type WaterCore={
  waternet_reset(seed:number):void;
  waternet_restore(unlocked:number):void;
  waternet_restore_track(track:number,unlocked:number):void;
  waternet_cancel_input():void;
  waternet_tick(mask:number):void;
  waternet_read(index:number):number;
};
export type WaterlineScreen={
  phase:number;width:number;height:number;stage:number;x:number;y:number;moves:number;
  connected:number;unlocked:number;lastCleared:number;source:number;stageCount:number;cells:number[];
  mode:number;difficulty:number;randomIndex:number;complete:boolean;progress:number[];
};
export function waterlineSnapshot(core:WaterCore):WaterlineScreen {
  const r=core.waternet_read;
  const width=r(1),height=r(2);
  return {phase:r(0),width,height,stage:r(3),x:r(4),y:r(5),moves:r(6),connected:r(7),unlocked:r(8),
    lastCleared:r(9),source:r(10),stageCount:r(11),mode:r(12),difficulty:r(13),randomIndex:r(14),
    complete:!!r(15),progress:Array.from({length:15},(_,i)=>r(16+i)),cells:Array.from({length:width*height},(_,i)=>r(32+i))};
}
export async function loadWaterlineCore(url:string,signal?:AbortSignal):Promise<WaterCore>{
  const response=await fetch(url,{signal});
  if(!response.ok)throw new Error('Waterline rule kernel is unavailable');
  const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
  const c=instance.exports as unknown as WaterCore;
  if([c.waternet_reset,c.waternet_restore,c.waternet_restore_track,c.waternet_cancel_input,c.waternet_tick,c.waternet_read].some(x=>typeof x!=='function'))
    throw new Error('Unexpected Waterline rule exports');
  return c;
}
