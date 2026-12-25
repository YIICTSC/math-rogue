export const fields=['phase','age','stage','short','host','mode','shape','size','rot','x','y','ink','maxInk','stamped','correct','extra','total','score','reason','count','undo','previewAdd','previewExtra','placedMask'] as const;
export type SigilState=Record<typeof fields[number],number>&{target:number[];drawing:number[];preview:number[]};
export type SigilCore={sigil_begin:(stage:number,short:number,host:number)=>void;sigil_tick:(held:number,edge:number)=>number;sigil_get:(i:number)=>number};
export type Scene='title'|'levels'|'field'|'complete';
export type Palette='original'|'pocket';
export async function openSigil(url:string,signal:AbortSignal):Promise<SigilCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('Missing sigil core');
 const out=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const x=out.instance.exports as unknown as SigilCore;
 if(typeof x.sigil_begin!=='function'||typeof x.sigil_tick!=='function'||typeof x.sigil_get!=='function'||x.sigil_get(-1)!==-1)throw new Error('Invalid sigil core');
 return x;
}
export function readSigil(x:SigilCore):SigilState{
 return {...Object.fromEntries(fields.map((k,i)=>[k,x.sigil_get(i)])),target:Array.from({length:13},(_,i)=>x.sigil_get(32+i)),drawing:Array.from({length:13},(_,i)=>x.sigil_get(48+i)),preview:Array.from({length:13},(_,i)=>x.sigil_get(64+i))} as SigilState;
}
