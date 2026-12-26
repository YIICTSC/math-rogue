export const glimmerFields=["phase","age","trial","stage","variant","count","goal","seals","records","mask","score","row","symbol","clue","cycle","kind","seenrow","seenmark","epoch","pending","pendingrow","pendingmark","pendingid","accepted","resolved","misses","duplicates","blocked","waits","prev","outcome","notice","reason","period","row0","row1","row2","row3","mark0","mark1","mark2","mark3"] as const;
export type GlimmerView=Record<typeof glimmerFields[number],number>;
export type GlimmerCore={glimmer_begin:(trial:number,stage:number,variant:number)=>void;glimmer_tick:(mask:number,cut:number)=>void;glimmer_get:(i:number)=>number};
export async function openGlimmer(url:string,signal?:AbortSignal):Promise<GlimmerCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Glimmer WASM unavailable');const e=(await WebAssembly.instantiate(await response.arrayBuffer(),{})).instance.exports as unknown as GlimmerCore;
 for(const f of ['glimmer_begin','glimmer_tick','glimmer_get'] as const)if(typeof e[f]!=='function')throw Error('Glimmer ABI missing '+f);return e;
}
export function readGlimmer(c:GlimmerCore):GlimmerView{const s=Object.fromEntries(glimmerFields.map((name,i)=>[name,c.glimmer_get(i)])) as GlimmerView;if(s.count<2||s.count>4)throw Error('Invalid Glimmer state');return s;}
