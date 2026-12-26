export const fields=['phase','level','trial','age','x','y','v','vy','launchpress','brakes','jumps','air','hold','grounded','passed','token','reason','score','stars','qualified','launchv','heldticks','apex','finishage','travel','gaps','finish','brmin','brmax','token0','token1','prev'] as const;
export type TrolleyState=Record<typeof fields[number],number>&{rails:number[]};
export type TrolleyCore={trolley_begin:(stage:number,trial:number,variant:number)=>void;trolley_tick:(mask:number)=>number;trolley_get:(i:number)=>number};
export type TrolleyPalette='original'|'pocket'|'mono';
export type TrolleyScene='title'|'info'|'levels'|'field'|'complete';
export async function openTrolley(url:string,signal:AbortSignal):Promise<TrolleyCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Missing trolley core');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as TrolleyCore;
 if(typeof c.trolley_begin!=='function'||typeof c.trolley_tick!=='function'||typeof c.trolley_get!=='function'||c.trolley_get(-1)!==-1)throw Error('Invalid trolley core');return c;
}
export function readTrolley(c:TrolleyCore):TrolleyState{
 const v=Object.fromEntries(fields.map((k,i)=>[k,c.trolley_get(i)])) as Record<typeof fields[number],number>;
 return {...v,rails:Array.from({length:v.gaps*2},(_,i)=>c.trolley_get(32+i))};
}
