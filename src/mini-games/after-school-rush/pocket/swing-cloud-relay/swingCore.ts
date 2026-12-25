export const fields=['phase','level','trial','variant','ticks','anchor','goal','length','gap','dx','dy','speed','amplitude','gravity','radius','swing','angle','x','y','vx','vy','px','py','nx','ny','ready','eta','releases','transfers','score','stars','flight','flighttotal','event','distance','camera','guide','reason','hitx','hity','hitt','origin'] as const;
export type SwingState=Record<typeof fields[number],number>&{pods:readonly (readonly [number,number])[]};
export type SwingCore={swing_begin:(level:number,trial:number,variant:number)=>void;swing_tick:(edge:number)=>number;swing_get:(i:number)=>number};
export type SwingPalette='original'|'pocket'|'mono';
export type SwingScene='title'|'info'|'levels'|'field'|'complete';
export async function openSwing(url:string,signal:AbortSignal):Promise<SwingCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Missing swing cloud core');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as SwingCore;if(typeof c.swing_begin!=='function'||typeof c.swing_tick!=='function'||typeof c.swing_get!=='function'||c.swing_get(-1)!==-1)throw Error('Invalid sky relay core');return c;
}
export function readSwing(c:SwingCore):SwingState{
 const scalars=Object.fromEntries(fields.map((k,i)=>[k,c.swing_get(i)])) as Record<typeof fields[number],number>;
 return {...scalars,pods:Array.from({length:c.swing_get(6)+1},(_,i)=>[c.swing_get(64+2*i),c.swing_get(65+2*i)] as const)};
}
