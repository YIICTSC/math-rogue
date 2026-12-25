export type MosaicPalette='original'|'pocket';
export type MosaicScene='title'|'levels'|'field'|'complete';
export type MosaicCore={mosaic_begin:(stage:number,trial:number,untimed:number)=>void;mosaic_step:(edge:number)=>number;mosaic_get:(i:number)=>number};
export const mosaicFields=['phase','cursor','width','height','board','selected','satisfied','total','errors','remaining','checks','toggles','moves','actions','score','left','untimed','level','trial','reason','feedback','lastchecked'] as const;
export type MosaicState=Record<typeof mosaicFields[number],number>&{clues:number[];counts:number[]};
export async function openMosaic(url:string,signal:AbortSignal):Promise<MosaicCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Mosaic core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{}),c=w.instance.exports as unknown as MosaicCore;
 if(typeof c.mosaic_begin!=='function'||typeof c.mosaic_step!=='function'||typeof c.mosaic_get!=='function')throw Error('Mosaic core invalid');
 return c;
}
export function readMosaic(c:MosaicCore):MosaicState{
 const values=Object.fromEntries(mosaicFields.map((key,i)=>[key,c.mosaic_get(i)])) as Record<typeof mosaicFields[number],number>;
 return {...values,clues:Array.from({length:values.total},(_,i)=>c.mosaic_get(22+i)),counts:Array.from({length:values.total},(_,i)=>c.mosaic_get(38+i))};
}
