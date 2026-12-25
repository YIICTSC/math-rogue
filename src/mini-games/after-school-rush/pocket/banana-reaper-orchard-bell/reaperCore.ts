export type ReaperCore={reaper_begin:(trial:number,stage:number,variant:number)=>void;reaper_tick:(bits:number,expired:number)=>number;reaper_get:(i:number)=>number};
export const reaperFields=['status','stage','trial','variant','age','cursor','score','ripe','early','missed','combo','target','mistakeLimit','actions','prev','inspect','feedback','lastKind','bestCombo','count','goal','moves','repeat','lastPlot'] as const;
export type ReaperView=Record<typeof reaperFields[number],number>&{plots:number[][]};
export function readReaper(c:ReaperCore):ReaperView{
 const q=Object.fromEntries(reaperFields.map((k,i)=>[k,c.reaper_get(i)]))as Record<typeof reaperFields[number],number>;
 return {...q,plots:Array.from({length:q.count},(_,i)=>Array.from({length:5},(_,j)=>c.reaper_get(24+i*5+j)))};
}
export async function loadReaper(url:string,signal:AbortSignal):Promise<ReaperCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('reaper '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});const c=instance.exports as unknown as ReaperCore;
 if(typeof c.reaper_begin!=='function'||typeof c.reaper_tick!=='function'||typeof c.reaper_get!=='function')throw Error('reaper exports');return c;
}
