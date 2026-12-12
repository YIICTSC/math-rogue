import {useState} from 'react';
import type {VisitGiftAction,VisitGiftItem,VisitGiftResult,VisitGiftSnapshot} from './islandVisitGiftProtocol';
type Lang=0|1|2;
type Intent={type:'offer';item:VisitGiftItem}|{type:'accept'|'reject'|'cancel';offer:string};
const ITEMS={ 'paper-shell':['かみの貝がら','Paper shell','かみの かいがら'],
 'foam-leaf':['ふわふわの葉','Foam leaf','ふわふわの は'],'chalk-star':['チョークの星','Chalk star','チョークの ほし']} as const;
const label={
 offered:['返事待ち','Waiting for a reply','へんじまち'],accepted:['受け取り済み','Received','うけとりずみ'],
 declined:['見送り','Declined','みおくり'],canceled:['取り消し','Withdrawn','とりけし'],expired:['期限切れ','Expired','きげんぎれ'],
} as const;
function request(){
 const a=crypto.getRandomValues(new Uint32Array(2));return 'r-'+String(((BigInt(a[0])<<32n)|BigInt(a[1]))%10_000_000_000n);
}
export function IslandVisitGiftPanel({lang,state,send}:{
 lang:Lang;state:{snapshot:VisitGiftSnapshot;outcome?:VisitGiftResult|'sending'};send:(action:VisitGiftAction|'retry')=>void;
}){
 const L=(j:string,e:string,h:string)=>[j,e,h][lang];
 const [ask,setAsk]=useState<Intent|null>(null);
 const {items,offers}=state.snapshot;
 const pending=state.outcome==='sending'||state.outcome==='unavailable';
 const held=items.filter(i=>!offers.some(o=>o.item===i&&o.direction==='sent'&&o.status==='offered'));
 const act=()=>{
  if(!ask||pending)return;
  send({...ask,request:request()});setAsk(null);
 };
 const hint=state.outcome==='unavailable'?L('結果が確認できませんでした。同じ操作を再確認できます。','This result is uncertain. You may check the same action again.','けっかが わかりません。おなじ そうさを もういちど たしかめられます。'):
  state.outcome==='sending'?L('確認しています。','Checking…','たしかめています。'):
  state.outcome&&Object.hasOwn(label,state.outcome)?label[state.outcome as keyof typeof label][lang]:
  state.outcome?L('その操作はできませんでした。履歴を確認してください。','This action was not applied. Check the history.','そうさが できませんでした。きろくを みてください。'):'';
 return <details data-island-visit-gift className="island-visit-gift">
  <summary>{L('試験のおみやげ便','Test gift exchange','しけんの おみやげびん')}</summary>
  <p>{L('この訪問専用の試験品だけを使います。通常の島の持ち物には入りません。','These test gifts belong only to this visit, not to your island inventory.','この ほうもんだけの しけんひんです。しまの もちものには はいりません。')}</p>
  <p role="status" data-island-gift-outcome={state.outcome}>{hint}</p>
  {state.outcome==='unavailable'&&<button type="button" onClick={()=>send('retry')}>{L('同じ操作を再確認','Check the same action again','おなじ そうさを もういちど たしかめる')}</button>}
  {ask&&<div className="island-visit-actions" data-island-gift-confirm>
   <p>{ask.type==='accept'?L('おみやげを受け取りますか？','Accept this test gift?','おみやげを うけとりますか？'):
    ask.type==='offer'?L('相手に提示しますか？ 承認までは自分のものです。','Offer this gift? It stays yours until accepted.','あいてに おみやげを みせますか？ うけとるまでは じぶんのものです。'):
    ask.type==='reject'?L('受け取りを見送りますか？','Decline this test gift?','うけとるのを やめますか？'):
    L('提示を取り消しますか？','Withdraw this offer?','おみやげの ていじを とりけしますか？')}</p>
   <button type="button" onClick={()=>setAsk(null)}>{L('戻る','Go back','もどる')}</button>
   <button type="button" disabled={pending} onClick={act}>{L('確定','Confirm','きめる')}</button>
  </div>}
  <h4>{L('試験の持ち物','Test belongings','しけんの もちもの')}</h4>
  <ul>{items.map(i=><li data-island-gift-held={i} key={i}>{ITEMS[i][lang]}</li>)}</ul>
  <div className="island-visit-actions">{held.map(i=><button type="button" key={i} disabled={pending} data-island-gift-send={i} onClick={()=>setAsk({type:'offer',item:i})}>
   {L('提示：','Offer: ','ていじ：')}{ITEMS[i][lang]}</button>)}</div>
  <h4>{L('受け取り・提示の履歴','Gift history','おみやげの きろく')}</h4>
  <ul>{[...offers].reverse().map(o=><li key={o.offer} data-island-gift-item={o.item} data-island-gift-dir={o.direction} data-island-gift-state={o.status}>
   {o.direction==='received'?L('受取','Incoming','うけとり'):L('提示','Offered','ていじ')} · {ITEMS[o.item][lang]} · {label[o.status][lang]}
   {o.status==='offered'&&<div className="island-visit-actions">{o.direction==='received'?<>
    <button type="button" disabled={pending} onClick={()=>setAsk({type:'accept',offer:o.offer})}>{L('受け取る','Accept','うけとる')}</button>
    <button type="button" disabled={pending} onClick={()=>setAsk({type:'reject',offer:o.offer})}>{L('見送る','Decline','みおくる')}</button>
   </>:<button type="button" disabled={pending} onClick={()=>setAsk({type:'cancel',offer:o.offer})}>{L('提示を取り消す','Withdraw offer','ていじを とりけす')}</button>}</div>}
  </li>)}</ul>
 </details>;
}
