export const MOSAIC_ROOMS=8;
export const MosaicPhase={Shelf:0,Carry:1,Clear:2,Lost:3} as const;
export type MosaicInk='original'|'pocket';
export type MosaicCore={ti_begin:(room:number,trial:number,seed:number)=>number;ti_input:(code:number)=>number;ti_get:(field:number)=>number;
 ti_cell:(x:number,y:number)=>number;ti_piece:(id:number,x:number,y:number)=>number;};
export type MosaicFrame={a:number[];board:number[];pieces:number[][]};
export const readMosaic=(c:MosaicCore):MosaicFrame=>{
 const a=Array.from({length:22},(_,i)=>c.ti_get(i));
 return {a,board:Array.from({length:64},(_,i)=>c.ti_cell(i%8,i>>3)),pieces:a.slice(4,7).map(id=>Array.from({length:9},(_,i)=>c.ti_piece(id,i%3,Math.floor(i/3))))};
};
export async function loadMosaic(url:string,signal:AbortSignal):Promise<MosaicCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Mosaic rules not found.');
 const s=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as MosaicCore;
 if(![s.ti_begin,s.ti_input,s.ti_get,s.ti_cell,s.ti_piece].every(f=>typeof f==='function'))throw Error('Invalid mosaic rules.');
 return s;
}
