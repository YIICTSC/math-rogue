
export const LEDGER_ROOMS=8;
export type LedgerPalette='original'|'pocket';
export type LedgerCore={ledger_begin:(stage:number,trial:number)=>number;ledger_tick:(key:number)=>number;ledger_get:(field:number)=>number;ledger_card:(index:number)=>number};
export type LedgerFrame={phase:number;tick:number;time:number;cursor:number;bay:number;low:number;high:number;lowUsed:number;highUsed:number;lowMax:number;highMax:number;used:number;placed:number;cardsCount:number;seals:number;mark:number;undo:number;lastSum:number;last:number;event:number;note:number;score:number;cards:number[]};
export async function openLedger(url:string,signal:AbortSignal):Promise<LedgerCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('Orbit Ledger core: '+r.status);
 const bytes=await r.arrayBuffer();if(signal.aborted)throw new Error('aborted');
 const result=await WebAssembly.instantiate(bytes);const core=result.instance.exports as unknown as LedgerCore;
 if(!['ledger_begin','ledger_tick','ledger_get','ledger_card'].every(k=>typeof core[k as keyof LedgerCore]==='function'))throw new Error('Ledger ABI');
 return core;
}
export function readLedger(core:LedgerCore):LedgerFrame{
 const g=(i:number)=>core.ledger_get(i);
 return {phase:g(0),tick:g(1),time:g(2),cursor:g(3),bay:g(4),low:g(5),high:g(6),lowUsed:g(7),highUsed:g(8),lowMax:g(9),highMax:g(10),used:g(11),
 placed:g(12),cardsCount:g(13),seals:g(14),mark:g(15),undo:g(16),lastSum:g(17),last:g(18),event:g(19),note:g(20),score:g(21),cards:Array.from({length:g(13)},(_,i)=>core.ledger_card(i))};
}
