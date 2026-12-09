import React,{useEffect,useId,useRef,useState} from 'react';
import type {LanguageMode} from '../../types';
import {copy} from '../town/catalog';
import type {OnlinePublicationV1} from './onlinePublication';
import './hostProjectConfirmation.css';

type Publication=Pick<OnlinePublicationV1,'title'|'materials'|'actionPolicy'|'seating'>;
type Props={
 open:boolean;publication:Publication;languageMode:LanguageMode;
 pending?:boolean;error?:string;
 onConfirm:()=>void;onCancel:()=>void;
};

export default function HostProjectConfirmation({open,publication,languageMode,pending=false,error,onConfirm,onCancel}:Props){
 const L=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
 const dialog=useRef<HTMLDialogElement>(null),sent=useRef(false),heading=useId(),summary=useId();
 const [agreement,setAgreement]=useState(false);
 const {title,materials,seating:{minimum,maximum,lateJoin},actionPolicy:{actions}}=publication;
 const {blockPlace,blockBreak,itemGather}=actions;
 useEffect(()=>{
  const el=dialog.current;
  if(el&&open&&!el.open)el.showModal();
  if(el&&!open&&el.open)el.close();
 },[open]);
 useEffect(()=>{setAgreement(false);sent.current=false;},[open,title,materials,minimum,maximum,blockPlace,blockBreak,itemGather]);
 useEffect(()=>{if(error)sent.current=false;},[error]);
 const materialsLabel={
  infinite:L('無限素材','Unlimited materials','むげんの そざい'),
  gather:L('現地で採取','Gather in the world','そのばで あつめる'),
  starter:L('初期配布','Starting supplies','はじめに うけとる'),
 }[materials];
 const capabilities=[
  [blockPlace,L('ブロック設置','Place blocks','ブロックを おく')],
  [blockBreak,L('ブロック破壊','Break blocks','ブロックを こわす')],
  [itemGather,L('アイテム採取','Gather items','アイテムを あつめる')],
 ] as const;
 const cancel=()=>{if(!pending&&!sent.current)onCancel();};
 return <dialog ref={dialog} className="rpg-host-confirmation" aria-labelledby={heading} aria-describedby={summary}
   onKeyDown={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();cancel();}}>
  <form onSubmit={e=>{e.preventDefault();if(!open||!agreement||pending||sent.current)return;sent.current=true;onConfirm();}}>
   <header><span>CREATE MODE · ONLINE</span><h2 id={heading}>{L('作品をオンラインで開催','Host this project online','さくひんを オンラインで ひらく')}</h2></header>
   <p id={summary} className="rpg-host-project-name">{title}</p>
   <dl>
    <div><dt>{L('素材','Materials','そざい')}</dt><dd>{materialsLabel}</dd></div>
    <div><dt>{L('開始に必要な人数','Players to start','はじめる ための にんずう')}</dt><dd>{minimum}{L('人',' players','にん')}</dd></div>
    <div><dt>{L('定員（ホスト込み）','Capacity (host included)','ていいん（ホストも ふくむ）')}</dt><dd>{maximum}{L('人',' players','にん')}</dd></div>
   </dl>
   <section>
    <h3>{L('この部屋でできること','Available in this room','この へやで できること')}</h3>
    <ul>{capabilities.map(([enabled,label])=><li key={label} data-enabled={enabled}>{label} <span>{enabled?L('あり','On','できる'):L('なし','Off','できない')}</span></li>)}</ul>
    <p>{L('オンラインでの勝敗判定はまだありません。','Online win/loss scoring is not available yet.','オンラインでの かちまけは まだ ありません。')}</p>
    {lateJoin==='closed'&&<p>{L('ゲーム開始後は、新規参加の受付を終了します。','New players cannot join after the game starts.','ゲームが はじまると、あたらしく さんかできません。')}</p>}
   </section>
   <section className="rpg-host-sharing">
    <h3>{L('部屋に共有するもの','What is shared','へやで きょうゆうする もの')}</h3>
    <p>{L('作品の地形と対応するルールを新しい部屋にコピーします。作成者の元データは変更しません。','The room gets a copy of this project’s terrain and supported rules. The original project is unchanged.','さくひんの ちけいと つかえる ルールを あたらしい へやに うつします。もとの さくひんは かわりません。')}</p>
    <p>{L('元のセーブにある個人データ・学習記録・所持品は送信しません。','Personal data, learning records and inventory from your original save are not sent.','もとの セーブの こじんデータ・がくしゅうきろく・もちものは おくりません。')}</p>
   </section>
   <label className="rpg-host-agreement"><input type="checkbox" checked={agreement} disabled={pending}
    onChange={e=>setAgreement(e.currentTarget.checked)}/>{L('共有内容を確認しました','I understand what will be shared','きょうゆうする ものを たしかめました')}</label>
   {error&&<p className="rpg-host-error" role="alert">{error}</p>}
   <footer>
    <button type="button" disabled={pending} onClick={cancel}>{L('キャンセル','Cancel','キャンセル')}</button>
    <button type="submit" disabled={!agreement||pending}>{pending?L('部屋を準備中…','Preparing room…','へやを じゅんびちゅう…'):L('部屋を作る','Create room','へやを つくる')}</button>
   </footer>
  </form>
 </dialog>;
}
