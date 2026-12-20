export const STAR_W=34,STAR_H=24,STAR_ROOMS=9,STAR_SEED=62531;
export type StarInk='original'|'pocket';
export type StarRules={ac_begin:(n:number,t:number,seed:number)=>number;ac_tick:(m:number)=>number;ac_get:(i:number)=>number;
 ac_tile:(x:number,y:number)=>number;ac_enemy:(i:number,k:number)=>number;ac_room:(i:number,k:number)=>number;};
export type StarFrame={a:number[];enemies:number[][];map:number[]};
export const starFrame=(r:StarRules):StarFrame=>({a:Array.from({length:27},(_,i)=>r.ac_get(i)),
 enemies:Array.from({length:6},(_,i)=>Array.from({length:5},(_,j)=>r.ac_enemy(i,j))),
 map:Array.from({length:STAR_W*STAR_H},(_,i)=>r.ac_tile(i%STAR_W,Math.floor(i/STAR_W)))});
export async function starRules(url:string,signal:AbortSignal):Promise<StarRules>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Starvault rules unreachable');
 const mod=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as StarRules;
 if(![mod.ac_begin,mod.ac_tick,mod.ac_get,mod.ac_tile,mod.ac_enemy,mod.ac_room].every(v=>typeof v==='function'))throw Error('Starvault rules invalid');
 return mod;
}
