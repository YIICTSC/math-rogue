export type SignalPalette='original'|'pocket';
export type SignalScene='title'|'levels'|'guide'|'field'|'complete';
export type SignalCore={signal_begin:(stage:number,trial:number,untimed:number)=>void;signal_tick:(input:number)=>number;signal_get:(index:number)=>number};
export const signalFields=['phase','ticks','level','trial','untimed','left','cursor','running','clock','attempts','edits','liveEdits','batches','splits','detected','switchHits','gatePass','gateUntil','arrivalA','arrivalB','first','minGap','maxGap','window','launch','reason','started','score','count','slots','event','failures','spawned','holdTicks','routeMoves','lastArrival','branchDir','aDir','bDir','mirror'] as const;
export type SignalPacket={active:number;x:number;y:number;dir:number;tag:number;wait:number};
export type SignalState=Record<typeof signalFields[number],number>&{tiles:number[];settings:number[];packets:SignalPacket[]};
export async function openSignal(url:string,signal:AbortSignal):Promise<SignalCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Timed signal core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{}),c=w.instance.exports as unknown as SignalCore;
 if(typeof c.signal_begin!=='function'||typeof c.signal_tick!=='function'||typeof c.signal_get!=='function')throw Error('Invalid signal core');return c;
}
export function readSignal(c:SignalCore):SignalState{
 const s=Object.fromEntries(signalFields.map((key,i)=>[key,c.signal_get(i)])) as Record<typeof signalFields[number],number>;
 return {...s,tiles:Array.from({length:45},(_,i)=>c.signal_get(40+i)),settings:Array.from({length:45},(_,i)=>c.signal_get(85+i)),packets:Array.from({length:6},(_,i)=>{const j=130+i*6;return {active:c.signal_get(j),x:c.signal_get(j+1),y:c.signal_get(j+2),dir:c.signal_get(j+3),tag:c.signal_get(j+4),wait:c.signal_get(j+5)};})};
}
