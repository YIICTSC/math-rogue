export type SeedPalette='original'|'pocket';
export type SeedCore={seed_begin:(stage:number,trial:number,untimed:number)=>void;seed_tick:(held:number,edge:number)=>number;seed_get:(i:number)=>number};
export const fields=['phase','mode','net','age','misses','delivered','quota','hits','deliveredHits','spawned','active','peak','score','left','untimed','level','cartX','cartV','basket','cargo','cartDelivered','roughMask','passed','loaded','reason','nextSpawn','lastCatch','lastDrop','shipAge','rough0','rough1','rough2'] as const;
export type SeedState=Record<typeof fields[number],number>&{seeds:number[][]};
export type SeedScene='title'|'levels'|'field'|'complete';
export async function openSeed(url:string,signal:AbortSignal):Promise<SeedCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Seed core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{}),c=w.instance.exports as unknown as SeedCore;
 if(typeof c.seed_begin!=='function'||typeof c.seed_tick!=='function'||typeof c.seed_get!=='function')throw Error('Invalid seed core');
 return c;
}
export function readSeed(c:SeedCore):SeedState{const s=Object.fromEntries(fields.map((k,i)=>[k,c.seed_get(i)])) as Record<typeof fields[number],number>;return {...s,seeds:Array.from({length:4},(_,i)=>Array.from({length:5},(_,j)=>c.seed_get(32+i*5+j)))};}
