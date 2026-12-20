export const enum KlonPhase {Cover,Deal,Play,Pause,Won,Time}
export type KlonPalette='original'|'pocket';
export type KlonCore={memory:WebAssembly.Memory;kc_reset:(deal:number,trial:number,variant:number)=>void;kc_cmd:(b:number)=>void;kc_read:(i:number)=>number;
 kc_len:(p:number)=>number;kc_card:(p:number,i:number)=>number;kc_hidden:(i:number)=>number;kc_legal:(p:number)=>number;
 kc_saved:()=>number;kc_data:()=>number;kc_dump:()=>number;kc_restore:()=>number;};
export type KlonView={phase:number;deal:number;x:number;lane:number;depth:number;src:number;start:number;
 trial:boolean;qualified:boolean;event:number;seq:number;turns:number;moves:number;seen:number;home:number;count:number;cursor:number;variant:number;
 piles:number[][];hidden:number[];targets:number[];};
export function readKlon(c:KlonCore):KlonView{
 const r=c.kc_read,src=r(5),phase=r(0);
 return {phase,deal:r(1),x:r(2),lane:r(3),depth:r(4),src,start:r(6),trial:!!r(7),qualified:!!r(8),event:r(9),seq:r(10),turns:r(11),moves:r(12),seen:r(13),home:r(14),count:r(15),cursor:r(16),variant:r(17),
  piles:Array.from({length:13},(_,i)=>Array.from({length:c.kc_len(i)},(_,j)=>c.kc_card(i,j))),
  hidden:Array.from({length:7},(_,i)=>c.kc_hidden(i)),
  targets:src>=0&&phase===KlonPhase.Play?Array.from({length:13},(_,i)=>i).filter(i=>c.kc_legal(i)):[]};
}
const hex=(u:Uint8Array)=>Array.from(u,x=>x.toString(16).padStart(2,'0')).join('');
export function dumpKlon(c:KlonCore){
 return c.kc_dump()?hex(new Uint8Array(c.memory.buffer,c.kc_data(),c.kc_saved())):null;
}
export function restoreKlon(c:KlonCore,s:string|null){
 if(!s||s.length!==c.kc_saved()*2||!/^[a-f0-9]+$/.test(s))return false;
 const bytes=new Uint8Array(c.memory.buffer,c.kc_data(),c.kc_saved());
 for(let i=0;i<bytes.length;i++)bytes[i]=parseInt(s.slice(i*2,i*2+2),16);
 return !!c.kc_restore();
}
export async function loadKlon(url:string,signal:AbortSignal):Promise<KlonCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Klondike '+r.status);
 const c=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as KlonCore;
 if(!(c.memory instanceof WebAssembly.Memory)||[c.kc_reset,c.kc_cmd,c.kc_read,c.kc_len,c.kc_card,c.kc_hidden,c.kc_legal,c.kc_saved,c.kc_data,c.kc_dump,c.kc_restore].some(f=>typeof f!=='function'))throw Error('Invalid Klondike core');
 return c;
}
