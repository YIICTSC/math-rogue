export type BridgeCore={bridge_begin:(shortRun:number,seed:number)=>void;bridge_tick:(mask:number,expired:number)=>number;bridge_get:(index:number)=>number};
export type BridgeView={status:number;target:number;crossed:number;phase:number;length:number;pivot:number;next:number;width:number;frame:number;heroX:number;heroY:number;score:number;perfect:number;reason:number;age:number;seed:number;center:number;cap:number;top:number};
export async function loadBridgeCore(url:string,signal:AbortSignal):Promise<BridgeCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Skyway core unavailable');
 const result=await WebAssembly.instantiate(await response.arrayBuffer(),{}),c=result.instance.exports as unknown as BridgeCore;
 if(typeof c.bridge_begin!=='function'||typeof c.bridge_get!=='function'||typeof c.bridge_tick!=='function')throw Error('Invalid Skyway core');
 return c;
}
export function readBridgeCore(c:BridgeCore):BridgeView{
 const n=(i:number)=>c.bridge_get(i);return {status:n(0),target:n(1),crossed:n(2),phase:n(3),length:n(4),pivot:n(5),next:n(6),width:n(7),frame:n(8),heroX:n(9),heroY:n(10),score:n(11),perfect:n(12),reason:n(13),age:n(14),seed:n(15),center:n(16),cap:n(17),top:n(18)};
}
