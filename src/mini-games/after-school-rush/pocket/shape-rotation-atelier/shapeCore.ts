export type ShapePalette='original'|'pocket';
export type ShapeScene='title'|'levels'|'info'|'field'|'complete';
export type ShapeCore={shape_begin:(stage:number,trial:number,variant:number)=>void;shape_press:(input:number)=>number;shape_get:(i:number)=>number};
export const shapeFields=['phase','level','cols','count','cursor','moves','minimum','budget','remaining','matched','score','stars','trial','variant','left','untimed','reason','turns','last','event','serial'] as const;
export type ShapeState=Record<typeof shapeFields[number],number>&{shapes:number[];orient:number[];target:number[]};
export async function openShape(url:string,signal:AbortSignal):Promise<ShapeCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Rotation Atelier core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const c=w.instance.exports as unknown as ShapeCore;
 if(typeof c.shape_begin!=='function'||typeof c.shape_press!=='function'||typeof c.shape_get!=='function')throw Error('Rotation Atelier core invalid');
 return c;
}
export function readShape(c:ShapeCore):ShapeState{
 const s=Object.fromEntries(shapeFields.map((k,i)=>[k,c.shape_get(i)])) as Record<typeof shapeFields[number],number>;
 const part=(i:number)=>Array.from({length:s.count},(_,x)=>c.shape_get(i+x));
 return {...s,shapes:part(24),orient:part(32),target:part(40)};
}
