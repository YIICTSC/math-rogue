export type RotaryPalette='original'|'pocket';
export type RotaryScene='title'|'levels'|'guide'|'field'|'complete';
export type RotaryCore={rotary_begin:(stage:number,trial:number,untimed:number)=>void;rotary_tick:(input:number)=>number;rotary_get:(index:number)=>number;rotary_quiesce:()=>void};
export const rotaryFields=['phase','ticks','anchor','goal','angle','length','mode','lock','x','height','tipX','tipHeight','camera','hold','atMax','vy','vx','score','event','reason','started','catchX','catchY','catchDistance','catches','fallTicks','peak','level','trial','untimed','hint','speed','tolerance','left','maximum','base'] as const;
export type RotaryState=Record<typeof rotaryFields[number],number>&{pins:{x:number;h:number}[]};
export async function openRotary(url:string,signal:AbortSignal):Promise<RotaryCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Rotary Anchor core unavailable');
 const wasm=await WebAssembly.instantiate(await r.arrayBuffer(),{}),c=wasm.instance.exports as unknown as RotaryCore;
 if(typeof c.rotary_begin!=='function'||typeof c.rotary_tick!=='function'||typeof c.rotary_get!=='function'||typeof c.rotary_quiesce!=='function')throw Error('Invalid rotary anchor core');
 return c;
}
export function readRotary(c:RotaryCore):RotaryState{
 const s=Object.fromEntries(rotaryFields.map((key,i)=>[key,c.rotary_get(i)])) as Record<typeof rotaryFields[number],number>;
 return {...s,pins:Array.from({length:s.goal+1},(_,i)=>({x:c.rotary_get(40+i*2),h:c.rotary_get(41+i*2)}))};
}
