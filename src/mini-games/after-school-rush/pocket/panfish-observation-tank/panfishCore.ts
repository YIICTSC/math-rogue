export type PanfishPalette='original'|'pocket';
export type PanfishScene='title'|'levels'|'guide'|'field'|'complete';
export type PanfishCore={panfish_begin:(stage:number,trial:number,untimed:number)=>void;panfish_tick:(input:number)=>number;panfish_get:(index:number)=>number};
export const panfishFields=['phase','ticks','x','depth','slow','delay','still','motion','integrity','count','found','score','observed','moved','duplicates','obstructions','lastEvent','lastFish','reason','level','trial','untimed','left','retracts','slowMoves','reactMask'] as const;
export type PanfishFish={kind:number;x:number;depth:number;need:number;interest:number;latch:number};
export type PanfishState=Record<typeof panfishFields[number],number>&{weeds:number[];fish:PanfishFish[]};
export async function openPanfish(url:string,signal:AbortSignal):Promise<PanfishCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Panfish core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const c=w.instance.exports as unknown as PanfishCore;
 if(typeof c.panfish_begin!=='function'||typeof c.panfish_tick!=='function'||typeof c.panfish_get!=='function')throw Error('Invalid panfish core');
 return c;
}
export function readPanfish(c:PanfishCore):PanfishState{
 const s=Object.fromEntries(panfishFields.map((k,i)=>[k,c.panfish_get(i)])) as Record<typeof panfishFields[number],number>;
 return {...s,weeds:Array.from({length:16},(_,i)=>c.panfish_get(32+i)),fish:Array.from({length:s.count},(_,i)=>{const b=48+i*6;return {kind:c.panfish_get(b),x:c.panfish_get(b+1),depth:c.panfish_get(b+2),need:c.panfish_get(b+3),interest:c.panfish_get(b+4),latch:c.panfish_get(b+5)};})};
}
