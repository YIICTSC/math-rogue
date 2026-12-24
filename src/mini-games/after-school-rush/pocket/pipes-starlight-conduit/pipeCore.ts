export type PipeCore={pipe_begin:(trial:number,stage:number,variant:number)=>void;pipe_key:(bit:number)=>number;pipe_tick:(expired:number)=>number;pipe_get:(i:number)=>number};
export type PipeView={status:number;n:number;pairs:number;cursor:number;active:number;connected:number;faults:number;limit:number;laid:number;stage:number;score:number;age:number;variant:number;owner:number[];links:number[];endpoint:number[];lengths:number[];closed:number[];starts:number[];ends:number[]};
export async function loadPipeCore(url:string,signal:AbortSignal):Promise<PipeCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Conduit core unavailable');const x=(await WebAssembly.instantiate(await r.arrayBuffer(),{})).instance.exports as unknown as PipeCore;
 if(typeof x.pipe_begin!=='function'||typeof x.pipe_key!=='function'||typeof x.pipe_tick!=='function'||typeof x.pipe_get!=='function')throw Error('Invalid pipe core');return x;
}
export function readPipeCore(c:PipeCore):PipeView{
 const g=(i:number)=>c.pipe_get(i),n=g(1),pairs=g(2),read=(base:number,len:number)=>Array.from({length:len},(_,i)=>g(base+i));
 return {status:g(0),n,pairs,cursor:g(3),active:g(4),connected:g(5),faults:g(6),limit:g(7),laid:g(8),stage:g(9),score:g(10),age:g(11),variant:g(12),owner:read(20,n*n),links:read(101,n*n),endpoint:read(182,n*n),lengths:read(263,pairs),closed:read(269,pairs),starts:read(275,pairs),ends:read(281,pairs)};
}
