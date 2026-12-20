export const GLOW_LEVELS=8;
export type GlowInk='original'|'pocket';
export type GlowCore={rv_begin:(level:number,trial:number)=>number;rv_tick:(keys:number)=>number;rv_cancel:()=>number;rv_get:(n:number)=>number;rv_cell:(x:number,y:number)=>number;rv_lamp:(i:number,v:number)=>number};
export type GlowFrame={a:number[];grid:string[];lamps:number[][]};
export const snapshot=(q:GlowCore):GlowFrame=>({a:Array.from({length:27},(_,i)=>q.rv_get(i)),
 grid:Array.from({length:10},(_,y)=>Array.from({length:10},(_,x)=>q.rv_cell(x,y)).join('')),
 lamps:Array.from({length:q.rv_get(22)},(_,i)=>[q.rv_lamp(i,0),q.rv_lamp(i,1)])});
export async function loadGlow(url:string,signal:AbortSignal):Promise<GlowCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Cannot load Glowlane');
 const q=(await WebAssembly.instantiate(await response.arrayBuffer())).instance.exports as unknown as GlowCore;
 if(![q.rv_begin,q.rv_tick,q.rv_cancel,q.rv_get,q.rv_cell,q.rv_lamp].every(f=>typeof f==='function'))throw Error('Invalid Glowlane rules');
 return q;
}
