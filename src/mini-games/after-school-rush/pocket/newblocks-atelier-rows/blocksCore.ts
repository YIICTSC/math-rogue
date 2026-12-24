export type BlockCore={block_begin:(trial:number,seed:number)=>void;block_key:(bit:number)=>number;block_tick:(expired:number)=>number;block_get:(i:number)=>number;block_restore_begin:(x:number,y:number,tile:number,score:number,placed:number,lines:number,rng:number,fall:number,age:number,seed:number)=>void;block_restore_cell:(index:number,value:number)=>number;block_restore_end:()=>number};
export type BlockView={status:number;x:number;y:number;tile:number;score:number;placed:number;lines:number;level:number;period:number;fall:number;age:number;seed:number;rng:number;gap:number;danger:number;lastClear:number;lastX:number;lastY:number;trial:number;ghost:number;grid:number[]};
export type BlockSnapshot=Pick<BlockView,'x'|'y'|'tile'|'score'|'placed'|'lines'|'rng'|'fall'|'age'|'seed'|'grid'>;
export async function loadBlocks(url:string,signal:AbortSignal):Promise<BlockCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Atelier core unavailable');const x=(await WebAssembly.instantiate(await r.arrayBuffer(),{})).instance.exports as unknown as BlockCore;
 for(const key of ['block_begin','block_key','block_tick','block_get','block_restore_begin','block_restore_cell','block_restore_end'] as const)if(typeof x[key]!=='function')throw Error('Invalid block core');return x;
}
export function readBlocks(c:BlockCore):BlockView{
 const g=(i:number)=>c.block_get(i);return {status:g(0),x:g(1),y:g(2),tile:g(3),score:g(4),placed:g(5),lines:g(6),level:g(7),period:g(8),fall:g(9),age:g(10),seed:g(11),rng:g(12),gap:g(13),danger:g(14),lastClear:g(15),lastX:g(16),lastY:g(17),trial:g(18),ghost:g(19),grid:Array.from({length:50},(_,i)=>g(i+20))};
}
export function snapshot(v:BlockView):BlockSnapshot{
 const {x,y,tile,score,placed,lines,rng,fall,age,seed,grid}=v;return{x,y,tile,score,placed,lines,rng,fall,age,seed,grid};
}
export function restore(c:BlockCore,s:BlockSnapshot):boolean{
 c.block_restore_begin(s.x,s.y,s.tile,s.score,s.placed,s.lines,s.rng,s.fall,s.age,s.seed);
 for(let i=0;i<50;i++)if(!c.block_restore_cell(i,s.grid[i]))return false;
 return c.block_restore_end()===1;
}
