import React,{useState} from 'react';
import {EXCHANGE_KINDS,type ExchangeKind,type ExchangeMode,type ExchangeView} from './islandExchangeWire';
type Command={action:'join'}|{action:'offer';to:number;give:ExchangeKind;want:ExchangeKind|null}
 |{action:'answer';id:number;accept:boolean}|{action:'cancel';id:number};
type Props={view:ExchangeView;lang:0|1|2;pending:boolean;result:string;act:(cmd:Command)=>void};
export function IslandVisitExchange({view,lang,pending,result,act}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [mode,setMode]=useState<ExchangeMode>('swap'),[give,setGive]=useState<ExchangeKind>('seed'),[target,setTarget]=useState<number|null>(null);
 const peer=view.peers.includes(target??-1)?target:view.peers[0]??null;
 const other= give==='seed'?'shell':'seed';
 const names={seed:L('種','Seed','たね'),shell:L('貝がら','Shell','かいがら')};
 const participant=(i:number)=>i===0?L('ホスト','Host','ホスト'):L('訪問者 '+i,'Guest '+i,'ほうもんしゃ '+i);
 return <section className="island-visit-exchange" data-visit-exchange={view.rev} aria-label={L('広場の交換所','Plaza exchange kiosk','ひろばの こうかんじょ')}>
  <h3>{L('広場の交換所','Plaza exchange kiosk','ひろばの こうかんじょ')}</h3>
  <p>{L('同じ練習広場に戻ると、成立済みの交換が残ります。自分の島の持ち物は使いません。','Completed trades stay with this practice plaza. Your own island items are never used.','おなじ れんしゅうひろばなら、こうかんした ものが のこるよ。じぶんの しまの もちものは つかわないよ。')}</p>
  {!view.balance?<button type="button" data-visit-exchange-join disabled={pending} onClick={()=>act({action:'join'})}>
   {L('交換所を使う','Join the exchange','こうかんじょを つかう')}</button>:<>
   <div className="island-visit-exchange-wallet" aria-live="polite">
    <span data-visit-exchange-seed={view.balance.seed}>🌱 {names.seed} <b>{view.balance.seed}</b></span>
    <span data-visit-exchange-shell={view.balance.shell}>🐚 {names.shell} <b>{view.balance.shell}</b></span>
   </div>
   {peer===null?<p>{L('交換所を使う仲間を待っています。','Waiting for another visitor to join the exchange.','こうかんじょを つかう なかまを まっています。')}</p>:
    <form className="island-visit-exchange-compose" onSubmit={e=>{e.preventDefault();if(!pending&&view.balance?.[give]&&peer!==null&&!view.offers.some(o=>o.outgoing))act({action:'offer',to:peer,give,want:mode==='gift'?null:other});}}>
     <label>{L('相手','To','あいて')} <select data-visit-exchange-peer value={peer} onChange={e=>setTarget(Number(e.target.value))}>
      {view.peers.map(id=><option key={id} value={id}>{participant(id)}</option>)}</select></label>
     <label>{L('方法','Type','ほうほう')} <select data-visit-exchange-mode value={mode} onChange={e=>setMode(e.target.value==='gift'?'gift':'swap')}>
      <option value="swap">{L('交換する','Swap','こうかんする')}</option><option value="gift">{L('贈る','Gift','おくる')}</option></select></label>
     <label>{L('渡すもの','Give','わたす もの')} <select data-visit-exchange-give value={give} onChange={e=>setGive(e.target.value==='seed'?'seed':'shell')}>
      {EXCHANGE_KINDS.map(kind=><option key={kind} value={kind}>{names[kind]} ×1</option>)}</select></label>
     {mode==='swap'&&<span>{L('もらう：','Receive: ','もらう：')}{names[other]} ×1</span>}
     <button type="submit" data-visit-exchange-send disabled={pending||!view.balance[give]||view.offers.some(o=>o.outgoing)}>
      {L('相手に申し込む','Send offer','あいてに もうしこむ')}</button>
    </form>}
   {view.offers.length>0&&<ul aria-label={L('申し込み中','Open offers','もうしこみちゅう')}>
    {view.offers.map(o=><li key={o.id} data-visit-exchange-offer={o.outgoing?'out':'in'}>
     <strong>{participant(o.peer)}</strong> {o.outgoing?L('に渡す：','You give: ','に わたす：'):L('から受け取る：','You get: ','から うけとる：')}{names[o.give]} ×1
     {o.want&&<> · {o.outgoing?L('受け取る：','You get: ','うけとる：'):L('渡す：','You give: ','わたす：')}{names[o.want]} ×1</>}
     <span>{o.outgoing?<button type="button" data-visit-exchange-cancel disabled={pending} onClick={()=>act({action:'cancel',id:o.id})}>
      {L('取り消す','Cancel','とりけす')}</button>:<>
      <button type="button" data-visit-exchange-accept disabled={pending||(o.want!==null&&view.balance![o.want]===0)} onClick={()=>act({action:'answer',id:o.id,accept:true})}>{L('同意する','Accept offer','どういする')}</button>
      <button type="button" data-visit-exchange-decline disabled={pending} onClick={()=>act({action:'answer',id:o.id,accept:false})}>{L('見送る','Decline','みおくる')}</button>
     </>}</span>
    </li>)}</ul>}
  </>}
  {result==='storage'&&<p role="status">{L('保存できませんでした。持ち物は移動していません。','Could not save. No items moved.','ほぞんできず、もちものは うごいていません。')}</p>}
  {result==='missing-stock'&&<p role="status">{L('交換に必要な品が足りません。','The trade items are no longer available.','こうかんに ひつような ものが たりません。')}</p>}
  {result==='stale'&&<p role="status">{L('先に別の手続きが入りました。最新の内容でお試しください。','Another change came first. Please check the updated exchange.','べつの てつづきが さきでした。あたらしい ないようを かくにんしてね。')}</p>}
  {(result==='invalid'||result==='unavailable'||result==='limit')&&<p role="status">{L('この申し込みは処理できませんでした。相手と内容を確認してください。','This offer could not be processed. Check the recipient and items.','この もうしこみは できませんでした。あいてと もちものを かくにんしてね。')}</p>}
 </section>;
}
