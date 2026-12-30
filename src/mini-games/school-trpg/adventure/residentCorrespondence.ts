import {BIOMES,GOODS,type Good,type Text} from './content';
import {advance,note,spendGoods,type Adventure} from './state';
import {activeShopBuyer} from './homeShop';
import {addressKey,atOffset,dayAt,residentsAt,residentRoutine,townAt,type Address,type Resident} from './world';

/** A small optional friendship exchange across real neighboring settlements.
 * The local product is sealed on acceptance; the reply gift is released once
 * the originating resident personally receives the reply. No price overrides. */
export const CORRESPONDENCE_TRUST=3,CORRESPONDENCE_COOLDOWN=7;
export type LetterRoute={source:Address;target:Address;sender:string;recipient:string;acceptedAt:number;deliveredAt?:number};
export type ClosedLetter=LetterRoute&{closedAt:number;outcome:'returned'|'cancelled'};
export type ResidentCorrespondence={active:LetterRoute|null;completed:number;last?:ClosedLetter};
export type CorrespondenceAction={type:'resident-correspondence';operation:'accept'|'deliver'|'return'|'cancel';id:string;revision:number;target?:string};
type TrustChange=(s:Adventure,resident:Resident,amount:number)=>void;
const integer=(n:unknown,min=0,max=Number.MAX_SAFE_INTEGER):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
const same=(a:Address,b:Address)=>addressKey(a)===addressKey(b);
const localGood=(a:Address):Good=>BIOMES[townAt(a).biome].local;
const townOnly=(s:Adventure)=>s.fallenAt===null&&!s.delve&&!s.regionExpedition&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&!s.riverTrail&&!s.outpostVisit;
const atHome=(s:Adventure,r:Resident)=>!s.followers.includes(r.id)&&residentRoutine(r,s.time).present&&activeShopBuyer(s,s.time)?.buyer.id!==r.id;
const known=(s:Adventure,a:Address)=>{const key=addressKey(a);return !!s.knownTowns?.[key]&&same(s.knownTowns[key],a)};
export const correspondenceGood=localGood;
export const correspondenceDay=(time:number)=>dayAt(time)+1;
export function correspondenceNextDay(s:Adventure){return (s.residentCorrespondence?.last?dayAt(s.residentCorrespondence.last.closedAt)+CORRESPONDENCE_COOLDOWN:1)};
export function correspondenceDestinations(s:Adventure,sender:Resident){
 return [0,1,2,3].map(direction=>({direction,target:atOffset(s.location,direction)})).flatMap(({direction,target})=>{
  if(!integer(target.x,Number.MIN_SAFE_INTEGER)||!integer(target.y,Number.MIN_SAFE_INTEGER)||!known(s,target)||townAt(target).biome===townAt(s.location).biome||localGood(target)===localGood(s.location))return [];
  const recipient=residentsAt(target).find(r=>r.role===sender.role);
  return recipient&&!s.followers.includes(recipient.id)?[{direction,target,recipient,cost:localGood(s.location),reward:localGood(target)}]:[];
 });
}
export function correspondenceCanAccept(s:Adventure,sender:Resident){
 return townOnly(s)&&known(s,s.location)&&!s.residentCorrespondence?.active&&atHome(s,sender)&&(s.friends[sender.id]?.trust??0)>=CORRESPONDENCE_TRUST&&dayAt(s.time)>=correspondenceNextDay(s)&&s.goods[localGood(s.location)]>=1;
}
export function correspondenceTarget(route:LetterRoute){
 const returning=route.deliveredAt!==undefined,place=returning?route.source:route.target;
 return {returning,place,person:residentsAt(place).find(r=>r.id===(returning?route.sender:route.recipient))!,readyDay:correspondenceDay(route.deliveredAt??route.acceptedAt)};
}
export function correspondenceCanHand(s:Adventure,route:LetterRoute,person:Resident){
 const target=correspondenceTarget(route);
 return townOnly(s)&&same(s.location,target.place)&&person.id===target.person.id&&atHome(s,person)&&dayAt(s.time)>=target.readyDay;
}
export function correspondenceCanCancel(s:Adventure,route:LetterRoute,person:Resident){
 return townOnly(s)&&same(s.location,route.source)&&person.id===route.sender&&atHome(s,person);
}
const words=(person:Resident,good:Good,op:'accept'|'deliver'|'return'|'cancel',refund=false):Text=>{
 const n=person.name,g=GOODS[good].name;
 if(op==='accept')return [n[0]+'から手紙と'+g[0]+'を預かった。翌日以降、隣町の相手に届けよう。','Accepted a letter and '+g[1]+' from '+n[1]+'. Deliver them from tomorrow.',(n[2]??n[0])+'から てがみと '+(g[2]??g[0])+'を あずかった。あしたから とどけよう。'];
 if(op==='deliver')return [n[0]+'に手渡した。返書を預かった。親しさ＋1。','Delivered the letter to '+n[1]+' and accepted a reply. Trust +1.',(n[2]??n[0])+'に てわたした。へんじを あずかった。したしさ＋1。'];
 if(op==='return')return [n[0]+'へ返書を届けた。お礼：'+g[0]+'1個・親しさ＋1。','Returned the reply to '+n[1]+'. Gift: '+g[1]+' ×1 · Trust +1.',(n[2]??n[0])+'へ へんじを とどけた。おれい：'+(g[2]??g[0])+'1こ・したしさ＋1。'];
 return refund?['書簡便を取りやめ、預けた品を受け取った。','Cancelled the letter exchange and reclaimed the sealed gift.','てがみびんを やめて、あずけた しなを うけとった。']:['書簡便を取りやめた。渡した品と未受取のお礼は戻らない。','Cancelled the exchange. The delivered gift and unclaimed reward are not returned.','てがみびんを やめた。わたした しなと おれいは もどらない。'];
};
export function applyResidentCorrespondence(s:Adventure,a:CorrespondenceAction,trust:TrustChange){
 if(a.revision!==s.revision||!townOnly(s))return false;
 const person=residentsAt(s.location).find(r=>r.id===a.id);
 if(!person||!atHome(s,person))return false;
 const ledger=s.residentCorrespondence,route=ledger?.active;
 if(a.operation==='accept'){
  if(typeof a.target!=='string'||!correspondenceCanAccept(s,person))return false;
  const choice=correspondenceDestinations(s,person).find(c=>addressKey(c.target)===a.target);
  if(!choice||!spendGoods(s,{[choice.cost]:1}))return false;
  const active:LetterRoute={source:{...s.location},target:{...choice.target},sender:person.id,recipient:choice.recipient.id,acceptedAt:s.time};
  s.residentCorrespondence={...(ledger??{completed:0}),active};
  note(s,words(person,choice.cost,'accept'));advance(s,1);return true;
 }
 if(!ledger||!route||a.target!==undefined)return false;
 if(a.operation==='cancel'){
  if(!correspondenceCanCancel(s,route,person))return false;
  const refund=route.deliveredAt===undefined;
  if(refund)s.goods[localGood(route.source)]++;
  s.residentCorrespondence={completed:ledger.completed,active:null,last:{...route,closedAt:s.time,outcome:'cancelled'}};
  note(s,words(person,localGood(route.source),'cancel',refund));advance(s,1);return true;
 }
 const target=correspondenceTarget(route);
 if(!correspondenceCanHand(s,route,person)||a.operation!==(target.returning?'return':'deliver'))return false;
 if(a.operation==='deliver'){
  route.deliveredAt=s.time;trust(s,person,1);note(s,words(person,localGood(route.source),'deliver'),'good');advance(s,1);return true;
 }
 const reward=localGood(route.target);
 s.goods[reward]++;trust(s,person,1);
 s.residentCorrespondence={completed:ledger.completed+1,active:null,last:{...route,closedAt:s.time,outcome:'returned'}};
 note(s,words(person,reward,'return'),'good');advance(s,1);return true;
}
function validRoute(s:Adventure,r:LetterRoute,validAddress:(a:Address)=>boolean){
 if(!r||typeof r!=='object'||Array.isArray(r)||!validAddress(r.source)||!validAddress(r.target)||!known(s,r.source)||!known(s,r.target)||r.source.world!==r.target.world||Math.abs(r.source.x-r.target.x)+Math.abs(r.source.y-r.target.y)!==1||townAt(r.source).biome===townAt(r.target).biome||localGood(r.source)===localGood(r.target)||!integer(r.acceptedAt,0,s.time-1))return false;
 const sender=residentsAt(r.source).find(x=>x.id===r.sender),person=residentsAt(r.target).find(x=>x.id===r.recipient);
 if(!sender||!person||sender.role!==person.role||!s.friends[r.sender]||!residentRoutine(sender,r.acceptedAt).present)return false;
 return r.deliveredAt===undefined||integer(r.deliveredAt,r.acceptedAt+1,s.time-1)&&dayAt(r.deliveredAt)>dayAt(r.acceptedAt)&&!!s.friends[r.recipient]&&residentRoutine(person,r.deliveredAt).present;
}
export function validResidentCorrespondence(s:Adventure,validAddress:(a:Address)=>boolean){
 const w=s.residentCorrespondence;
 if(w===undefined)return true;
 if(!w||typeof w!=='object'||Array.isArray(w)||!integer(w.completed,0,dayAt(s.time))||w.active!==null&&!validRoute(s,w.active,validAddress))return false;
 const last=w.last;
 if(last===undefined)return w.completed===0&&w.active!==null;
 if(!validRoute(s,last,validAddress)||!integer(last.closedAt,(last.deliveredAt??last.acceptedAt)+1,s.time-1)||!['returned','cancelled'].includes(last.outcome))return false;
 const sender=residentsAt(last.source).find(x=>x.id===last.sender)!;
 if(!residentRoutine(sender,last.closedAt).present)return false;
 if(last.outcome==='returned'&&(last.deliveredAt===undefined||dayAt(last.closedAt)<=dayAt(last.deliveredAt)||w.completed<1))return false;
 if(w.active&&dayAt(w.active.acceptedAt)<dayAt(last.closedAt)+CORRESPONDENCE_COOLDOWN)return false;
 return true;
}
