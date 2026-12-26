export const W=16,H=10;
export type FloorCore={floor_begin:(trial:number,stage:number,variant:number)=>void;floor_tick:(mask:number,cut:number)=>void;floor_get:(f:number)=>number;floor_cell:(i:number,f:number)=>number;floor_marker:(i:number,f:number)=>number};
export const floorFields=['phase','age','x','y','bx','by','bot','engaged','digs','invalid','restored','fall','botfall','released','collected','carry','goal','score','stage','trial','variant','reason','prev','held','repeat','moves','exitvisits','count','startx','trapx','dropx','mirror','life','opena','openb','lastdig','caught'] as const;
type Scalar=Record<typeof floorFields[number],number>;export type FloorView=Scalar&{grid:number[];holes:number[];markers:number[][]};
export async function openFloor(url:string,signal?:AbortSignal):Promise<FloorCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Floor WASM unavailable');const e=(await WebAssembly.instantiate(await response.arrayBuffer(),{})).instance.exports as unknown as FloorCore;
 for(const f of ['floor_begin','floor_tick','floor_get','floor_cell','floor_marker'] as const)if(typeof e[f]!=='function')throw Error('Floor ABI missing '+f);return e;
}
export function readFloor(c:FloorCore):FloorView{
 const s=Object.fromEntries(floorFields.map((name,i)=>[name,c.floor_get(i)])) as Scalar;if(s.count<3||s.count>5)throw Error('Floor ABI state');
 return {...s,grid:Array.from({length:W*H},(_,i)=>c.floor_cell(i,0)),holes:Array.from({length:W*H},(_,i)=>c.floor_cell(i,1)),markers:Array.from({length:5},(_,i)=>Array.from({length:3},(_,f)=>c.floor_marker(i,f)))};
}
