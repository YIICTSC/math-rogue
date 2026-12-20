export const BALANCE_STAGES=9;
export type BalanceInk='original'|'pocket';
export type BalanceCore={br_begin:(stage:number,trial:number)=>number;br_tick:(keys:number)=>number;br_get:(field:number)=>number};
export const balanceSnapshot=(s:BalanceCore)=>Array.from({length:28},(_,i)=>s.br_get(i));
export async function balanceCore(url:string,signal:AbortSignal):Promise<BalanceCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Could not load workshop rules');
 const mod=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as BalanceCore;
 if(![mod.br_begin,mod.br_tick,mod.br_get].every(v=>typeof v==='function'))throw Error('Invalid workshop rules');
 return mod;
}
