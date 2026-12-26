export const fields=["phase","age","mode","dir","nextDir","stepAge","steps","mirror","normal","orient","headX","headY","lastX","lastY","collected","length","star","total","need","budget","speed","obstacleCount","score","reason","stage","short","host","guide"] as const;
export type State=Record<typeof fields[number],number>&{body:number[];blocks:number[]};
export type KleinCore={klein_begin:(stage:number,short:number,host:number)=>void;klein_tick:(held:number,edge:number)=>number;klein_get:(i:number)=>number};
export type Scene='title'|'levels'|'field'|'complete';
export type Palette='original'|'pocket';
export async function openKlein(url:string,signal:AbortSignal):Promise<KleinCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('Missing Klein corridor core');
 const out=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const x=out.instance.exports as unknown as KleinCore;
 if(typeof x.klein_begin!=='function'||typeof x.klein_tick!=='function'||typeof x.klein_get!=='function'||x.klein_get(-1)!==-1)throw new Error('Invalid Klein corridor core');
 return x;
}
export function readKlein(x:KleinCore):State{
 const s=Object.fromEntries(fields.map((k,i)=>[k,x.klein_get(i)])) as Record<typeof fields[number],number>;
 return {...s,body:Array.from({length:s.length},(_,n)=>x.klein_get(32+n)),blocks:Array.from({length:s.obstacleCount},(_,n)=>x.klein_get(64+n))};
}
