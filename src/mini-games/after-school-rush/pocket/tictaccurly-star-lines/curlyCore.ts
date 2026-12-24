export type CurlyCore={curly_begin:(trial:number,seed:number,difficulty:number,first:number)=>void;curly_key:(key:number)=>number;curly_tick:(expired:number)=>number;curly_get:(index:number)=>number};
export type CurlyView={status:number;turn:number;cursor:number;starter:number;mode:number;moves:number;seed:number;aiWait:number;winMask:number;last:number;nextStarter:number;age:number;humanMoves:number;board:number[]};
export async function loadCurlyCore(url:string,signal:AbortSignal):Promise<CurlyCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Star lines core unavailable');
 const result=await WebAssembly.instantiate(await r.arrayBuffer(),{}),c=result.instance.exports as unknown as CurlyCore;
 if(typeof c.curly_begin!=='function'||typeof c.curly_key!=='function'||typeof c.curly_tick!=='function'||typeof c.curly_get!=='function')throw Error('Invalid Star Lines core');
 return c;
}
export function readCurlyCore(c:CurlyCore):CurlyView{
 const n=(i:number)=>c.curly_get(i);
 return {status:n(0),turn:n(1),cursor:n(2),starter:n(3),mode:n(4),moves:n(5),seed:n(6),aiWait:n(7),winMask:n(8),last:n(9),nextStarter:n(10),age:n(11),humanMoves:n(12),board:Array.from({length:9},(_,i)=>n(13+i))};
}
