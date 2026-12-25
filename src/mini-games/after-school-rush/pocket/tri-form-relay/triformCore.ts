export type TriPalette='original'|'pocket';
export type TriScene='title'|'levels'|'info'|'field'|'complete';
export type TriCore={triform_begin:(stage:number,trial:number,untimed:number)=>void;triform_tick:(input:number)=>number;triform_get:(i:number)=>number};
export const fields=['phase','x','y','vy','ground','glide','form','collected','goal','gates','gateGoal','width','score','left','untimed','level','reason','ticks','moves','jumps','changes','blocked','wrongItems','glideTicks','itemMask','gateMask'] as const;
export type TriState=Record<typeof fields[number],number>&{floor:number[];gate:number[];item:number[]};
export async function openTri(url:string,signal:AbortSignal):Promise<TriCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Tri-form core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const c=w.instance.exports as unknown as TriCore;
 if(typeof c.triform_begin!=='function'||typeof c.triform_tick!=='function'||typeof c.triform_get!=='function')throw Error('Tri-form core invalid');
 return c;
}
export function readTri(c:TriCore):TriState{
 const s=Object.fromEntries(fields.map((k,i)=>[k,c.triform_get(i)])) as Record<typeof fields[number],number>;
 const cells=(i:number)=>Array.from({length:s.width},(_,x)=>c.triform_get(i+x));
 return {...s,floor:cells(32),gate:cells(96),item:cells(160)};
}
