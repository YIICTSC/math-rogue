export type HoistCore={hoist_begin:(trial:number,stage:number,variant:number)=>void;hoist_tick:(mask:number,cut:number)=>void;hoist_get:(field:number)=>number;hoist_sample:(i:number,field:number)=>number};
export const hoistFields=['phase','age','angle','sweep','motion','reach','locked','load','tries','energy','credit','returned','heavy','goal','need','score','starts','miss','aborts','count','stage','trial','variant','reason','prev','clockt','last','effort','reelticks','castticks','hits','px','py','heavyneed','lastreel'] as const;
type Scalar=Record<typeof hoistFields[number],number>;
export type HoistView=Scalar&{samples:number[][]};
export async function openHoist(url:string,signal?:AbortSignal):Promise<HoistCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Hoist WASM unavailable');
 const instance=await WebAssembly.instantiate(await response.arrayBuffer(),{}),e=instance.instance.exports as unknown as HoistCore;
 for(const field of ['hoist_begin','hoist_tick','hoist_get','hoist_sample'] as const)if(typeof e[field]!=='function')throw Error('Hoist ABI missing '+field);return e;
}
export function readHoist(c:HoistCore):HoistView{
 const v=Object.fromEntries(hoistFields.map((name,i)=>[name,c.hoist_get(i)])) as Scalar;
 if(v.count<7||v.count>8)throw Error('Hoist ABI state');
 return {...v,samples:Array.from({length:8},(_,i)=>Array.from({length:4},(_,f)=>c.hoist_sample(i,f)))};
}
