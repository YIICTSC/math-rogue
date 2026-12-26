export const bridgeFields='phase age trial stage variant section lane x y active front activeticks hop fromx fromy tox toy targetlane hopdir buffer prev qual marks markcount score attach offset travel carried fromride fromflow fromtravel opposite sectionopp p0 p1 p2 v0 v1 v2 w0 w1 w2 dx0 dx1 dx2 armed life maxlife occupied sunk sinks sinklanding reason hops buffered ignored cleared used landings banks missed dup reject blocked padl padr frontspeed lastland notice'.split(' ') as readonly string[];
export type BridgeView=Record<string,number>;
export type BridgeCore={bridge_begin:(trial:number,stage:number,variant:number)=>void;bridge_tick:(mask:number,cut:number)=>void;bridge_get:(i:number)=>number};
export async function openBridge(url:string,signal?:AbortSignal):Promise<BridgeCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Drift WASM unavailable');
 const e=(await WebAssembly.instantiate(await r.arrayBuffer(),{})).instance.exports as unknown as BridgeCore;
 for(const f of ['bridge_begin','bridge_tick','bridge_get'] as const)if(typeof e[f]!=='function')throw Error('Drift ABI missing '+f);return e;
}
export function readBridge(c:BridgeCore):BridgeView{const s=Object.fromEntries(bridgeFields.map((name,i)=>[name,c.bridge_get(i)]));if(s.section<0||s.section>1||s.maxlife<1||s.attach<-1||s.attach>2)throw Error('Bad drifting view');return s;}
