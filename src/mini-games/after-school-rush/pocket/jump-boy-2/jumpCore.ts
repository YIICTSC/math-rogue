export const JUMP_COURSES=8;
export type JumpInk='original'|'pocket';
export type JumpCore={jb_begin:(floor:number,trial:number,seed:number)=>number;jb_tick:(mask:number)=>number;jb_get:(field:number)=>number;
 jb_enabled:(i:number)=>number;jb_bolt:(i:number,axis:number)=>number;};
export type JumpFrame={a:number[];deck:number[];bolts:[number,number][]};
export const readJump=(c:JumpCore):JumpFrame=>({a:Array.from({length:30},(_,i)=>c.jb_get(i)),deck:Array.from({length:16},(_,i)=>c.jb_enabled(i)),
 bolts:Array.from({length:3},(_,i):[number,number]=>[c.jb_bolt(i,0),c.jb_bolt(i,1)])});
export async function loadJump(url:string,signal:AbortSignal):Promise<JumpCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Moon-Spring Hall rules not found.');
 const e=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as JumpCore;
 if(![e.jb_begin,e.jb_tick,e.jb_get,e.jb_enabled,e.jb_bolt].every(f=>typeof f==='function'))throw Error('Invalid Moon-Spring Hall rules.');
 return e;
}
