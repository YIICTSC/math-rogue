export type AreaPalette='original'|'pocket';
export type AreaScene='title'|'levels'|'guide'|'field'|'complete';
export type AreaCore={area_begin:(stage:number,trial:number,untimed:number)=>void;area_tick:(input:number)=>number;area_get:(index:number)=>number};
export const areaFields=['phase','ticks','number','goal','done','life','score','kind','cursor','axis','cutAt','picked','other','feedback','wrong','answers','level','trial','untimed','left','selA','selB','subLeft','subRight','area0','area1','area2','reason'] as const;
export type AreaState=Record<typeof areaFields[number],number>&{cells:number[][];areas:number[]};
export async function openArea(url:string,signal:AbortSignal):Promise<AreaCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Area core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const c=w.instance.exports as unknown as AreaCore;
 if(typeof c.area_begin!=='function'||typeof c.area_tick!=='function'||typeof c.area_get!=='function')throw Error('Invalid area core');
 return c;
}
export function readArea(c:AreaCore):AreaState{
 const s=Object.fromEntries(areaFields.map((k,i)=>[k,c.area_get(i)])) as Record<typeof areaFields[number],number>;
 return {...s,cells:Array.from({length:3},(_,i)=>Array.from({length:36},(_,j)=>c.area_get(40+i*36+j))),areas:[s.area0,s.area1,s.area2]};
}
