export const shapeFields=['phase','reason','stage','variant','w','h','count','len1','len2','len3','mode','cur','rot','placed','turn','budget','event','qualified','age','score','lastMine','lastCpu','cpuTurns','mine','theirs','fit'] as const;
export type ShapeState=Record<typeof shapeFields[number],number>&{own:number[];view:number[];other:number[];rows:number[];cols:number[];ownrows:number[];owncols:number[]};
export type ShapeCore={shape_begin:(stage:number,short:number,seed:number,timed:number)=>void;shape_act:(input:number)=>number;shape_tick:()=>number;shape_get:(i:number)=>number};
export type ShapePalette='original'|'pocket'|'mono';
export type ShapeScene='title'|'info'|'levels'|'field'|'complete';
export function readShape(c:ShapeCore):ShapeState{
 const arr=(offset:number,n:number)=>Array.from({length:n},(_,i)=>c.shape_get(offset+i));
 return {...Object.fromEntries(shapeFields.map((k,i)=>[k,c.shape_get(i)])),own:arr(26,30),view:arr(56,30),other:arr(86,30),rows:arr(116,5),cols:arr(121,6),ownrows:arr(127,5),owncols:arr(132,6)} as ShapeState;
}
export async function openShape(url:string,signal?:AbortSignal){
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('Shape core: '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 for(const fn of ['shape_begin','shape_act','shape_tick','shape_get'])if(typeof instance.exports[fn]!=='function')throw new Error('Wrong shape core');
 return instance.exports as unknown as ShapeCore;
}
