export const W=22,H=11;
export type PondCore={
 pond_begin:(trial:number,stage:number,variant:number)=>void;
 pond_tick:(mask:number,cut:number)=>void;
 pond_get:(field:number)=>number;
 pond_cell:(x:number,y:number)=>number;
 pond_bead:(i:number,field:number)=>number;
};
export const pondFields=['phase','age','cx','cy','orient','markers','miss','closed','filled','goal','active','starts','score','count','period','reason','trail','ax','ay','bx','by','ends','variant','width','height','stage','trial','growth','prev','repeat'] as const;
type Scalar=Record<typeof pondFields[number],number>;
export type PondView=Scalar&{grid:number[];beads:number[][]};
export async function openPond(url:string,signal?:AbortSignal):Promise<PondCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Pond WASM unavailable');
 const bytes=await response.arrayBuffer();
 const instance=await WebAssembly.instantiate(bytes,{});
 const e=instance.instance.exports as unknown as PondCore;
 for(const field of ['pond_begin','pond_tick','pond_get','pond_cell','pond_bead'] as const)if(typeof e[field]!=='function')throw Error('Pond ABI missing '+field);
 return e;
}
export function readPond(c:PondCore):PondView{
 const v=Object.fromEntries(pondFields.map((name,i)=>[name,c.pond_get(i)])) as Scalar;
 if(v.width!==W||v.height!==H||v.count<2||v.count>4)throw Error('Pond ABI state');
 return {...v,grid:Array.from({length:W*H},(_,i)=>c.pond_cell(i%W,Math.floor(i/W))),beads:Array.from({length:v.count},(_,i)=>Array.from({length:4},(_,f)=>c.pond_bead(i,f)))};
}
