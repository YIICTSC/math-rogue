export type SeedCore={seed_begin:(trial:number,stage:number)=>void;seed_tick:(mask:number,expired:number)=>number;seed_get:(index:number)=>number};
export const scalarFields=['status','stage','trial','started','target','remaining','collected','player','lives','score','age','clock','splits','heads','turns','pots','shots','hits','penalties','reason','serial','event','period','pulses','lasthit','moveticks','cleared','potsactive','lastcol','lastrow'] as const;
export type SeedIndividual={active:boolean;col:number;row:number;parent:number;dir:number};
export type SeedView={values:number[];seeds:SeedIndividual[];beds:number[][];pulses:{active:boolean;col:number;row:number}[]};
export async function loadSeedCore(url:string,signal:AbortSignal):Promise<SeedCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Seed train unavailable');
 const result=await WebAssembly.instantiate(await res.arrayBuffer(),{}),c=result.instance.exports as unknown as SeedCore;
 if(typeof c.seed_begin!=='function'||typeof c.seed_tick!=='function'||typeof c.seed_get!=='function')throw Error('Invalid Seed train core');return c;
}
export function readSeed(c:SeedCore):SeedView{
 const values=Array.from({length:199},(_,i)=>c.seed_get(i)),n=(k:number)=>values[k]??0;
 const seeds=Array.from({length:12},(_,i)=>{const k=30+i*5;return {active:!!n(k),col:n(k+1),row:n(k+2),parent:n(k+3),dir:n(k+4)}});
 const beds=Array.from({length:6},(_,r)=>Array.from({length:14},(_,k)=>n(100+r*14+k)));
 const pulses=Array.from({length:3},(_,i)=>{const k=190+i*3;return {active:!!n(k),col:n(k+1),row:n(k+2)}});
 return {values,seeds,beds,pulses};
}
