export const twinFields=["phase","age","trial","stage","variant","batch","mode","prev","qual","marks","markcount","score","target","pairsused","supply","pairlive","px","py","orient","pa","pb","id0","id1","fallclock","settleclock","flash","chain","lastchain","bestchain","totalstages","chainmask","chainfalls","fallsince","cascades","clears","lastcount","lastgroups","lasttypes","clear0","clear1","cleargroups","clearcount","cleartypes","maxgroups","removed0","removed1","removed2","removed3","recent0","recent1","recent2","recent3","dupclear","nextid","initialtotal","pairtotal","retired","placements","splitframes","settlemoves","lastmove","contact","lockx0","locky0","lockx1","locky1","rejects","rotations","moves","drops","scans","reason","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","c10","c11","c12","c13","c14","c15","c16","c17","c18","c19","c20","c21","c22","c23","c24","c25","c26","c27","c28","c29","c30","c31","c32","c33","c34","c35","c36","c37","c38","c39","c40","c41","c42","c43","c44","c45","c46","c47"] as const;
export type TwinView=Record<typeof twinFields[number],number>;
export type TwinCore={twin_begin:(trial:number,stage:number,variant:number)=>void;twin_tick:(mask:number,cut:number)=>void;twin_get:(i:number)=>number};
export async function openTwin(url:string,signal?:AbortSignal):Promise<TwinCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Twin WASM unavailable');
 const e=(await WebAssembly.instantiate(await r.arrayBuffer(),{})).instance.exports as unknown as TwinCore;
 for(const f of ['twin_begin','twin_tick','twin_get'] as const)if(typeof e[f]!=='function')throw Error('Twin ABI missing '+f);return e;
}
export function readTwin(c:TwinCore):TwinView{
 const s=Object.fromEntries(twinFields.map((k,i)=>[k,c.twin_get(i)])) as TwinView;
 if(s.batch<0||s.batch>1||s.mode<0||s.mode>3||s.nextid<1||s.supply!==3)throw Error('Invalid twin tray state');return s;
}
