export type AcornPalette='original'|'pocket';
export const F=['phase','trial','stage','lane','kind','power','next','left','period','caught','missed','wrong','open','event','serial','why','time','score','drop-lane','drop-kind','goal','total','wrapped'] as const;
export type AcornFrame=Record<(typeof F)[number],number>;
export interface AcornCore{
 acorn_begin:(stage:number,trial:number)=>void;
 acorn_tick:(held:number,edge:number)=>number;
 acorn_get:(field:number)=>number;
}
export async function openAcorn(url:string,signal?:AbortSignal):Promise<AcornCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Acorn Loop engine '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const v=instance.exports as unknown as AcornCore;
 if(typeof v.acorn_begin!=='function'||typeof v.acorn_tick!=='function'||typeof v.acorn_get!=='function')throw Error('Acorn Loop engine missing');
 return v;
}
export function readAcorn(e:AcornCore):AcornFrame{return Object.fromEntries(F.map((k,i)=>[k,e.acorn_get(i)])) as AcornFrame;}
