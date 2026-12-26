export const fields=['phase','ticks','level','trial','untimed','x','y','safex','safey','timer','duration','used','found','lastmark','seals','spent','moves','budget','started','blocked','forced','reason','event','hint','activated','left','score','sampley1','sampley2','sx0','sy0','sx1','sy1','sx2','sy2','count','switches','fixed0','fixed1','fixed2','fixed3','fixed4','fixed5','fixed6','fold0','fold1','fold2','fold3','fold4','fold5','fold6','pass0','pass1','pass2','pass3','pass4','pass5','pass6'] as const;
export type FoldState=Record<typeof fields[number],number>;
export type FoldCore={fold_begin:(stage:number,trial:number,untimed:number)=>void;fold_tick:(mask:number)=>number;fold_get:(field:number)=>number};
export type FoldPalette='original'|'pocket';
export type FoldScene='title'|'guide'|'levels'|'field'|'complete';
export type FoldSave={stage:number;history:number[]};
export async function openFold(url:string,signal:AbortSignal):Promise<FoldCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Missing folding exhibition core');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const e=instance.exports as unknown as FoldCore;
 if(typeof e.fold_begin!=='function'||typeof e.fold_tick!=='function'||typeof e.fold_get!=='function')throw new Error('Invalid folding exhibition core');return e;
}
export function readFold(c:FoldCore):FoldState{return Object.fromEntries(fields.map((k,i)=>[k,c.fold_get(i)])) as FoldState;}
export function restoreFold(c:FoldCore,s:FoldSave,stage:number){
 if(s.stage!==stage||!Array.isArray(s.history)||s.history.length>680||!s.history.every(k=>Number.isInteger(k)&&[0,1,2,4,8,16,32].includes(k)))return false;
 c.fold_begin(stage,0,1);for(const k of s.history)if(c.fold_tick(k))return false;return true;
}
