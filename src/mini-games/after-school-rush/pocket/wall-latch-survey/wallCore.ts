export const wallFields=['phase','age','trial','stage','variant','mode','x','y','vx','vy','fuel','maxfuel','readmask','readings','score','wall','latches','departs','drops','flights','reject','dup','crawl','block','landings','safe','qual','prev','reason','lw','rw','ltop','lbottom','rtop','rbottom','padl','padr','bafflex','baffley','cooldown','chain','first','notice'] as const;
export type WallView=Record<typeof wallFields[number],number>;
export type WallCore={wall_begin:(trial:number,stage:number,variant:number)=>void;wall_tick:(mask:number,cut:number)=>void;wall_get:(i:number)=>number};
export async function openWall(url:string,signal?:AbortSignal):Promise<WallCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Wall WASM unavailable');const e=(await WebAssembly.instantiate(await response.arrayBuffer(),{})).instance.exports as unknown as WallCore;
 for(const f of ['wall_begin','wall_tick','wall_get'] as const)if(typeof e[f]!=='function')throw Error('Wall ABI missing '+f);return e;
}
export function readWall(c:WallCore):WallView{const s=Object.fromEntries(wallFields.map((name,i)=>[name,c.wall_get(i)])) as WallView;if(s.maxfuel<1||s.maxfuel>500||s.mode<0||s.mode>3)throw Error('Invalid Wall view');return s;}
