export const fields=['phase','age','gear','target','shift','speed','rpm','heat','faults','distance','goal','rival','shifts','score','reason','stage','short','host','maxGear','duel','last','clutch','power','peak','cool','hMode','shiftMax'] as const;
export type State=Record<typeof fields[number],number>;
export type RadicalCore={radical_begin:(stage:number,short:number,host:number)=>void;radical_tick:(held:number,edge:number)=>number;radical_get:(i:number)=>number};
export type Scene='title'|'levels'|'field'|'complete';
export type Palette='original'|'pocket';
export async function openRadical(url:string,signal:AbortSignal):Promise<RadicalCore>{
  const response=await fetch(url,{signal});if(!response.ok)throw new Error('Missing workshop core');
  const out=await WebAssembly.instantiate(await response.arrayBuffer(),{});
  const x=out.instance.exports as unknown as RadicalCore;
  if(typeof x.radical_begin!=='function'||typeof x.radical_tick!=='function'||typeof x.radical_get!=='function'||x.radical_get(-1)!==-1)throw new Error('Invalid workshop core');
  return x;
}
export function readRadical(x:RadicalCore):State{
  return Object.fromEntries(fields.map((k,i)=>[k,x.radical_get(i)])) as State;
}
