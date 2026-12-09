import {visitRecord} from './islandVisitWire';
export const EXCHANGE_KINDS=['seed','shell'] as const;
export type ExchangeKind=typeof EXCHANGE_KINDS[number];
export type ExchangeMode='gift'|'swap';
export type ExchangeOfferView=Readonly<{id:number;peer:number;outgoing:boolean;give:ExchangeKind;want:ExchangeKind|null;until:number}>;
export type ExchangeView=Readonly<{rev:number;balance:Readonly<Record<ExchangeKind,number>>|null;peers:readonly number[];offers:readonly ExchangeOfferView[]}>;
export function integer(v:unknown,max:number):v is number{return typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=max;}
export function exchangeKind(v:unknown):v is ExchangeKind{return v==='seed'||v==='shell';}
export function readExchangeView(input:unknown):ExchangeView|null{
 const d=visitRecord(input);
 if(!d||!integer(d.rev,400)||!Array.isArray(d.peers)||d.peers.length>11||!d.peers.every(id=>integer(id,1000))
  ||new Set(d.peers).size!==d.peers.length||!Array.isArray(d.offers)||d.offers.length>12)return null;
 const balance=visitRecord(d.balance);
 if(d.balance!==null&&(!balance||!integer(balance.seed,24)||!integer(balance.shell,12)))return null;
 if(!balance&&(d.peers.length||d.offers.length))return null;
 const offers:ExchangeOfferView[]=[];
 for(const value of d.offers){
  const o=visitRecord(value);
  if(!o||!integer(o.id,d.rev)||o.id===0||!integer(o.peer,1000)||typeof o.outgoing!=='boolean'||!exchangeKind(o.give)
   ||(o.want!==null&&(!exchangeKind(o.want)||o.want===o.give))||!integer(o.until,Number.MAX_SAFE_INTEGER))return null;
  offers.push({id:o.id,peer:o.peer,outgoing:o.outgoing,give:o.give,want:o.want as ExchangeKind|null,until:o.until});
 }
 return {rev:d.rev,balance:balance?{seed:balance.seed as number,shell:balance.shell as number}:null,peers:[...d.peers],offers};
}
