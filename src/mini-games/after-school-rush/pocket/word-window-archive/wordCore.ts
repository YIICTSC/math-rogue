export type WordPalette='original'|'pocket';
export const F=['phase','trial','stage','x','y','revealed','chosen','tickets','left','hint','wrong','correct','event','serial','time','length','signal','score','focus','cap'] as const;
export type WordFrame=Record<(typeof F)[number],number>;
export interface WordCore{word_begin:(stage:number,trial:number)=>void;word_tick:(held:number,edge:number)=>number;word_get:(field:number)=>number;}
export async function openWord(url:string,signal?:AbortSignal):Promise<WordCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Word Window engine '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const v=instance.exports as unknown as WordCore;
 if(typeof v.word_begin!=='function'||typeof v.word_tick!=='function'||typeof v.word_get!=='function')throw Error('Word Window engine missing');
 return v;
}
export function readWord(e:WordCore):WordFrame{return Object.fromEntries(F.map((k,i)=>[k,e.word_get(i)])) as WordFrame;}
