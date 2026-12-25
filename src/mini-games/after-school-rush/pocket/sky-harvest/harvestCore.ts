export type HarvestPalette='original'|'pocket';
export type HarvestCore={harvest_begin:(stage:number,trial:number,untimed:number)=>void;harvest_tick:(held:number,edge:number)=>number;harvest_get:(i:number)=>number};
export const fields=['phase','age','col','cd','arm','dir','panelMask','caught','quota','score','misses','spawned','active','peak','nextSpawn','lastHeight','lastScore','lastCatch','lastDrop','reason','blocked','lo','hi','left','untimed','level','speed','gap'] as const;
export type HarvestState=Record<typeof fields[number],number>&{leaves:number[][]};
export type HarvestScene='title'|'levels'|'field'|'complete';
export async function openHarvest(url:string,signal:AbortSignal):Promise<HarvestCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Harvest core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{}),c=w.instance.exports as unknown as HarvestCore;
 if(typeof c.harvest_begin!=='function'||typeof c.harvest_tick!=='function'||typeof c.harvest_get!=='function')throw Error('Invalid harvest core');
 return c;
}
export function readHarvest(c:HarvestCore):HarvestState{const s=Object.fromEntries(fields.map((k,i)=>[k,c.harvest_get(i)])) as Record<typeof fields[number],number>;return {...s,leaves:Array.from({length:4},(_,i)=>Array.from({length:5},(_,j)=>c.harvest_get(28+i*5+j)))};}
