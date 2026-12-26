export type CaravanPalette='original'|'pocket';
export type CaravanScene='title'|'levels'|'field'|'complete';
export type CaravanCore={caravan_begin:(stage:number,trial:number,untimed:number)=>void;caravan_step:(edge:number)=>number;caravan_get:(i:number)=>number};
export const caravanFields=['phase','cursor','width','height','couriers','blocks','hills','target','selected','kind','moves','blockmoves','knightmoves','actions','score','left','untimed','level','trial','reason','feedback','budget','par','arrived','goal','legal','remaining','invalid','lastfrom','lastto','anylegal'] as const;
export type CaravanState=Record<typeof caravanFields[number],number>;
export async function openCaravan(url:string,signal:AbortSignal):Promise<CaravanCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Caravan core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{}),c=w.instance.exports as unknown as CaravanCore;
 if(typeof c.caravan_begin!=='function'||typeof c.caravan_step!=='function'||typeof c.caravan_get!=='function')throw Error('Caravan core invalid');
 return c;
}
export function readCaravan(c:CaravanCore):CaravanState{
 return Object.fromEntries(caravanFields.map((key,i)=>[key,c.caravan_get(i)])) as CaravanState;
}
