export type CarryPalette='original'|'pocket';
export type CarryScene='title'|'levels'|'guide'|'field'|'complete';
export type CarryCore={carry_begin:(stage:number,trial:number,untimed:number)=>void;carry_tick:(input:number)=>number;carry_get:(index:number)=>number};
export const carryFields=['phase','ticks','level','trial','untimed','left','x','face','held','height','moves','lifts','places','climbs','falls','exit','started','score','event','reason','limit','lastPlace','reclaims','carried','totalBlocks','start'] as const;
export type CarryState=Record<typeof carryFields[number],number>&{base:number[];boxes:number[];placed:number[];beams:number[]};
export async function openCarry(url:string,signal:AbortSignal):Promise<CarryCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Stair carry core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{}),c=w.instance.exports as unknown as CarryCore;
 if(typeof c.carry_begin!=='function'||typeof c.carry_tick!=='function'||typeof c.carry_get!=='function')throw Error('Invalid carry core');return c;
}
export function readCarry(c:CarryCore):CarryState{
 const s=Object.fromEntries(carryFields.map((key,i)=>[key,c.carry_get(i)])) as Record<typeof carryFields[number],number>;
 return {...s,base:Array.from({length:16},(_,i)=>c.carry_get(32+i)),boxes:Array.from({length:16},(_,i)=>c.carry_get(48+i)),placed:Array.from({length:16},(_,i)=>c.carry_get(64+i)),beams:Array.from({length:16},(_,i)=>c.carry_get(80+i))};
}
