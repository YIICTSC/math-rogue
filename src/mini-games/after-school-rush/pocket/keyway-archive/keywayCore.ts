export type KeywayPalette='original'|'pocket';
export type KeywayCore={keyway_begin:(stage:number,trial:number,untimed:number)=>void;keyway_tick:(held:number,edge:number)=>number;keyway_get:(i:number)=>number};
export const fields=['phase','room','x','y','vy','ground','inventory','picked','opened','visited','spent','score','left','untimed','level','map','age','reason','transitions','blocked','goalRoom','roomCount','doorCount','keyCount','goalY','jumps','lastDoor','collected'] as const;
export type KeywayState=Record<typeof fields[number],number>&{rooms:number[][];doors:number[][];keys:number[][]};
export type KeywayScene='title'|'levels'|'field'|'complete';
export async function openKeyway(url:string,signal:AbortSignal):Promise<KeywayCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Keyway core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{});const c=w.instance.exports as unknown as KeywayCore;
 if(typeof c.keyway_begin!=='function'||typeof c.keyway_tick!=='function'||typeof c.keyway_get!=='function')throw Error('invalid archive core');
 return c;
}
export function readKeyway(c:KeywayCore):KeywayState{
 const state=Object.fromEntries(fields.map((k,i)=>[k,c.keyway_get(i)])) as Record<typeof fields[number],number>;
 return {...state,rooms:Array.from({length:state.roomCount},(_,i)=>Array.from({length:4},(_,j)=>c.keyway_get(32+i*4+j))),
 doors:Array.from({length:state.doorCount},(_,i)=>Array.from({length:3},(_,j)=>c.keyway_get(72+i*3+j))),
 keys:Array.from({length:state.keyCount},(_,i)=>Array.from({length:3},(_,j)=>c.keyway_get(104+i*3+j)))};
}
