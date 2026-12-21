export type GridPalette='original'|'pocket';
export type GridScene='title'|'levels'|'field'|'complete';
export interface GridEngine{
 grid_begin(room:number,short:number,hostClock:number):void;
 grid_tick(input:number):number;
 grid_get(field:number):number;
}
export type GridState={
 phase:number;room:number;cursor:number;pencil:number;ticks:number;empty:number;event:number;serial:number;
 score:number;warnings:number;clash:number;invalid:number;cells:number[];givens:boolean[];
};
export function scanGrid(c:GridEngine):GridState{
 const v=(i:number)=>c.grid_get(i);
 return {phase:v(0),room:v(1),cursor:v(2),pencil:v(3),ticks:v(4),empty:v(5),event:v(6),serial:v(7),score:v(8),warnings:v(9),
  clash:v(10),invalid:v(11),cells:Array.from({length:16},(_,i)=>v(16+i)),givens:Array.from({length:16},(_,i)=>!!v(32+i))};
}
export async function openGrid(url:string,signal:AbortSignal):Promise<GridEngine>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Missing Star Number Grid engine');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());
 const c=instance.exports as unknown as GridEngine;
 if(typeof c.grid_begin!=='function'||typeof c.grid_tick!=='function'||typeof c.grid_get!=='function')throw Error('Incomplete Star Number Grid engine');
 return c;
}
