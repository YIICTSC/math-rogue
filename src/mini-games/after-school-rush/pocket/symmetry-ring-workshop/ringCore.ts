export const fields=['phase','level','trial','age','cursor','count','capacity','budget','moves','remaining','target','goalchain','goalfolds','finish','goalheld','goalswaps','goalwraps','park','source','draw','next','next2','packets','placed','heldplaced','removed','swaps','lastchain','maxchain','crafted','folds','wraps','score','stars','reason','event','invalid','preview','previewrank','previewwraps','qualified','clearready'] as const;
export type RingState=Record<typeof fields[number],number>&{ring:number[]};
export type RingCore={ring_begin:(stage:number,trial:number)=>void;ring_tick:(edge:number)=>number;ring_get:(i:number)=>number};
export type RingPalette='original'|'pocket'|'mono';
export type RingScene='title'|'info'|'levels'|'field'|'complete';
export async function openRing(url:string,signal:AbortSignal):Promise<RingCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Missing symmetry ring core');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as RingCore;
 if(typeof c.ring_begin!=='function'||typeof c.ring_tick!=='function'||typeof c.ring_get!=='function'||c.ring_get(-1)!==-1)throw Error('Invalid symmetry ring core');return c;
}
export function readRing(c:RingCore):RingState{
 const scalar=Object.fromEntries(fields.map((k,i)=>[k,c.ring_get(i)])) as Record<typeof fields[number],number>;
 return {...scalar,ring:Array.from({length:scalar.count},(_,i)=>c.ring_get(64+i))};
}
