export type AlignmentPalette='original'|'pocket';
export type AlignmentScene='title'|'levels'|'guide'|'field'|'complete';
export type AlignmentCore={alignment_begin:(stage:number,trial:number,untimed:number)=>void;alignment_tick:(input:number)=>number;alignment_get:(index:number)=>number};
export const alignmentFields=['phase','ticks','cursor','fall','period','health','goal','matched','score','wave','swaps','overflows','clearMask','spillMask','lastSwap','level','trial','untimed','left','reason','firstLane','secondLane','firstKind','secondKind','drops'] as const;
export type AlignmentState=Record<typeof alignmentFields[number],number>&{rack:number[][];heights:number[]};
export async function openAlignment(url:string,signal:AbortSignal):Promise<AlignmentCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Alignment core unavailable');
 const wasm=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=wasm.instance.exports as unknown as AlignmentCore;
 if(typeof c.alignment_begin!=='function'||typeof c.alignment_tick!=='function'||typeof c.alignment_get!=='function')throw Error('Invalid alignment core');
 return c;
}
export function readAlignment(c:AlignmentCore):AlignmentState{
 const fields=Object.fromEntries(alignmentFields.map((key,i)=>[key,c.alignment_get(i)])) as Record<typeof alignmentFields[number],number>;
 const heights=Array.from({length:4},(_,k)=>c.alignment_get(52+k));
 return {...fields,heights,rack:heights.map((h,k)=>Array.from({length:h},(_,i)=>c.alignment_get(32+k*5+i)))};
}
