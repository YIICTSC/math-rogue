export interface ShelfCore { shelf_begin(stage:number,untimed:number):void; shelf_tick(bit:number,cut:number):number; shelf_get(i:number):number }
const fields=['phase','level','untimed','sockets','shapes','limit','cursor','tries','score','event','page','repeat','history'] as const;
export async function loadShelfCore(url:string,signal:AbortSignal){
 const file=await fetch(url,{signal});if(!file.ok)throw Error('Unable to load Display Shelf');
 const {instance}=await WebAssembly.instantiate(await file.arrayBuffer());
 const core=instance.exports as unknown as ShelfCore;
 if(!core.shelf_begin||!core.shelf_tick||!core.shelf_get)throw Error('Missing Display Shelf exports');
 return core;
}
export function readShelfCore(core:ShelfCore){
 const get=core.shelf_get;
 const state=Object.fromEntries(fields.map((key,i)=>[key,get(i)])) as Record<(typeof fields)[number],number>;
 return {state,draft:Array.from({length:state.sockets},(_,i)=>get(16+i)),target:Array.from({length:state.sockets},(_,i)=>get(20+i)),
  history:Array.from({length:state.history},(_,row)=>({marks:Array.from({length:state.sockets},(_,i)=>get(32+6*row+i)),exact:get(36+6*row),shifted:get(37+6*row)}))};
}
export type ShelfView=ReturnType<typeof readShelfCore>;
