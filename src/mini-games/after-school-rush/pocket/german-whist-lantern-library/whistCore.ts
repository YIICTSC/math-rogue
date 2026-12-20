const fields=['phase','trick','draft','scoring','trump','leader','rivalLead','cursor','cards','rivalCards','stock','prize','player','rival','qualified','committed','chosen','other','winner','shownPrize','gained','event','note','table','brief'] as const;
type TrickValues = Record<typeof fields[number],number>;
export type WhistCore = {
 gw_begin(table:number,brief:number):void; gw_move(amount:number):void;
 gw_commit():void;gw_next():void;gw_get(field:number):number;
 gw_card(side:number,index:number):number;gw_valid(index:number):number;
 gw_duel(lead:number,reply:number,trump:number):number;
};
export type WhistFrame = TrickValues & { hand:readonly number[]; valid:readonly boolean[] };
export const tables=5;
export const whistFrame=(core:WhistCore):WhistFrame=>{
 const v=Object.fromEntries(fields.map((key,i)=>[key,core.gw_get(i)])) as TrickValues;
 return {...v,hand:Array.from({length:v.cards},(_,i)=>core.gw_card(0,i)),valid:Array.from({length:v.cards},(_,i)=>core.gw_valid(i)===1)};
};
export async function openWhist(url:string,signal:AbortSignal):Promise<WhistCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('German Whist: '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const exports=instance.exports as unknown as WhistCore;
 if(typeof exports.gw_get!=='function'||typeof exports.gw_duel!=='function')throw Error('German Whist: incompatible core');
 return exports;
}
export const cardSuit=(card:number)=>Math.floor(card/13);
export const cardRank=(card:number)=>card%13+2;
export const cardNumber=(card:number)=>[...Array(9)].map((_,i)=>String(i+2)).concat('J','Q','K','A')[cardRank(card)-2];
