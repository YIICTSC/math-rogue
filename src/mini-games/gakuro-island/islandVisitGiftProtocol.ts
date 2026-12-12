// A distinct, development-only protocol; never shares normal save or visit projection fields.
export const VISIT_GIFT_ITEMS=['paper-shell','foam-leaf','chalk-star'] as const;
export type VisitGiftItem=typeof VISIT_GIFT_ITEMS[number];
export type VisitGiftAction={type:'offer';request:string;item:VisitGiftItem}|{type:'accept'|'reject'|'cancel';request:string;offer:string};
export const VISIT_GIFT_STATES=['offered','accepted','declined','canceled','expired'] as const;
export const VISIT_GIFT_RESULTS=['offered','accepted','declined','canceled','expired','request-conflict','already-final','already-offered','not-owner','not-authorized','invalid-command','unavailable'] as const;
export type VisitGiftResult=typeof VISIT_GIFT_RESULTS[number];
export type VisitGiftSnapshot={items:VisitGiftItem[];offers:{offer:string;item:VisitGiftItem;direction:'sent'|'received';status:typeof VISIT_GIFT_STATES[number];until:number}[]};
export type VisitGiftPacket={type:'gift-off'}|{type:'gift-view';snapshot:VisitGiftSnapshot}|{type:'gift-result';request:string;status:VisitGiftResult};
const exact=(x:unknown,...keys:string[]):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys.sort().join(',');
const id=(x:unknown):x is string=>typeof x==='string'&&/^r-[0-9]{1,10}$/.test(x);
const offerID=(x:unknown):x is string=>typeof x==='string'&&/^g-[ab]-[0-9]{1,10}$/.test(x);
const one=<T extends string>(x:unknown,values:readonly T[]):x is T=>typeof x==='string'&&values.includes(x as T);
export function readVisitGiftAction(x:unknown):VisitGiftAction|null{
 if(!exact(x,'type','action')||x.type!=='gift-command')return null;const a=x.action;
 if(exact(a,'type','request','item')&&a.type==='offer'&&id(a.request)&&one(a.item,VISIT_GIFT_ITEMS))return {type:a.type,request:a.request,item:a.item};
 if(exact(a,'type','request','offer')&&one(a.type,['accept','reject','cancel'] as const)&&id(a.request)&&offerID(a.offer))return {type:a.type,request:a.request,offer:a.offer};
 return null;
}
export function readVisitGiftPacket(x:unknown):VisitGiftPacket|null{
 if(exact(x,'type')&&x.type==='gift-off')return {type:'gift-off'};
 if(exact(x,'type','request','status')&&x.type==='gift-result'&&id(x.request)&&one(x.status,VISIT_GIFT_RESULTS))return {type:x.type,request:x.request,status:x.status};
 if(!exact(x,'type','snapshot')||x.type!=='gift-view')return null;
 const s=x.snapshot;
 if(!exact(s,'items','offers')||!Array.isArray(s.items)||s.items.length>VISIT_GIFT_ITEMS.length||!s.items.every(i=>one(i,VISIT_GIFT_ITEMS))||new Set(s.items).size!==s.items.length||!Array.isArray(s.offers)||s.offers.length>32)return null;
 const offers:VisitGiftSnapshot['offers']=[];
 for(const y of s.offers){
  if(!exact(y,'offer','item','direction','status','until')||!offerID(y.offer)||!one(y.item,VISIT_GIFT_ITEMS)||!one(y.direction,['sent','received'] as const)||!one(y.status,VISIT_GIFT_STATES)||typeof y.until!=='number'||!Number.isSafeInteger(y.until)||y.until<0||offers.some(o=>o.offer===y.offer))return null;
  offers.push({offer:y.offer,item:y.item,direction:y.direction,status:y.status,until:y.until});
 }
 return {type:'gift-view',snapshot:{items:[...s.items],offers}};
}
