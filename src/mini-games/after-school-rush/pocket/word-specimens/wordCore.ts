export interface WordCore { words_begin(level:number, english:number, untimed:number):void; words_tick(bit:number,cut:number):number; words_get(index:number):number; }
export const stateFields=['phase','level','english','untimed','cursor','strikes','found','score','mask','done','event','last','length'] as const;
export async function loadWordCore(url:string,signal:AbortSignal){
  const data=await fetch(url,{signal});
  if(!data.ok)throw Error('Unable to fetch Word Specimens engine');
  const {instance}=await WebAssembly.instantiate(await data.arrayBuffer());
  const core=instance.exports as unknown as WordCore;
  if(!core.words_begin||!core.words_tick||!core.words_get)throw Error('Missing Word Specimens exports');
  return core;
}
export function readWordCore(core:WordCore){
  const g=core.words_get;
  return {
    state:Object.fromEntries(stateFields.map((key,i)=>[key,g(i)])) as Record<(typeof stateFields)[number],number>,
    rack:Array.from({length:6},(_,i)=>String.fromCharCode(g(32+i))),
    ordered:Array.from({length:6},(_,i)=>g(40+i)?String.fromCharCode(g(40+i)):''),
    used:Array.from({length:6},(_,i)=>Boolean(g(48+i))),
    goals:Array.from({length:3},(_,i)=>g(56+i)).filter(Boolean),
  };
}
export type WordView=ReturnType<typeof readWordCore>;
