import React,{useState} from 'react';
import {Clock3,Inbox,Mail,MailOpen,Send} from 'lucide-react';
import type {IslandState} from './engine';
import {MAIL_TEMPLATE_IDS,residentMailbox,type ResidentMailLetter} from './residentMail';
import './islandMailBox.css';

type Lang=0|1|2;
type Template=ResidentMailLetter['template'];
const titles={
 greeting:['あいさつ','Hello','あいさつ'],
 thanks:['ありがとう','Thank you','ありがとう'],
 islandNews:['島だより','Island news','しま だより'],
} satisfies Record<Template,[string,string,string]>;
const outgoing={
 greeting:['こんにちは！ 島で会えたらお話ししようね。','Hello! Let’s catch up when we meet on the island.','こんにちは！ しまに あえたら おはなし しようね。'],
 thanks:['いつもありがとう。いっしょに島で過ごせてうれしいよ。','Thanks for everything. I’m glad we share this island.','いつも ありがとう。いっしょに すごせて うれしいよ。'],
 islandNews:['今日も島に新しい発見があったよ。次は一緒に見てみよう。','I found something new today. Let’s take a look together next time.','きょうも あたらしい はっけんが あったよ。つぎは いっしょに みよう。'],
} satisfies Record<Template,[string,string,string]>;
const replies={
 greeting:[['手紙をありがとう！ 次に会ったら、島の話をしようね。','Thanks for writing! Let’s talk about the island next time.','おてがみ ありがとう！ つぎに あったら しまの はなしを しようね。'],['お返事を書きました。こんど広場で会えるとうれしいな。','Here’s my reply. I hope we meet in the plaza soon.','おへんじを かいたよ。こんど ひろばで あえると うれしいな。']],
 thanks:[['お礼の手紙、うれしかったよ。こちらこそありがとう。','Your thank-you made me smile. Thank you, too.','おれいの てがみ、うれしかったよ。こちらこそ ありがとう。'],['温かい手紙を読んで元気が出ました。ありがとう！','Your kind note brightened my day. Thanks!','やさしい てがみで げんきが でたよ。ありがとう！']],
 islandNews:[['島の便りをありがとう。わたしも新しい場所を探してみます。','Thanks for the island news. I’ll look for a new spot, too.','しまの たより ありがとう。わたしも あたらしい ばしょを さがすね。'],['楽しそうな発見だね。次はどこを探検しようかな？','What a nice discovery. Where should we explore next?','たのしそうな はっけんだね。つぎは どこへ いこうかな？']],
} satisfies Record<Template,[[string,string,string],[string,string,string]]>;
type Props={state:IslandState;lang:Lang;names:Readonly<Record<string,string>>;notice:string;onSend:(resident:string,template:Template)=>void;onRead:(resident:string,sentDay:number)=>boolean;onStudy:()=>void};
export function IslandMailBox({state,lang,names,notice,onSend,onRead,onStudy}:Props){
 const records=residentMailbox(state),[selected,select]=useState(records[0]?.residentId??''),[template,setTemplate]=useState<Template>('greeting');
 const [open,setOpen]=useState<number|null>(null);
 const entry=records.find(r=>r.residentId===selected)??records[0];
 if(!entry)return null;
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const openLetter=(letter:ResidentMailLetter)=>{if(letter.status==='unread'&&!onRead(entry.residentId,letter.sentDay))return;setOpen(old=>old===letter.sentDay?null:letter.sentDay);};
 return <div className="island-mailbox">
  <div className="island-mailbox-intro"><div aria-hidden><Mail size={23}/></div><p>{L('島の住民に定型の手紙を送れます。返事は翌日から。手紙はゲームの外には送られません。','Send preset letters to island residents. Replies arrive from the next day. Nothing is sent outside the game.','しまの じゅうみんに おてがみを おくれるよ。おへんじは あしたから。ゲームの そとには おくられないよ。')}</p></div>
  <div role="group" aria-label={L('手紙を送る相手','Letter recipient','てがみを おくる あいて')} className="island-mailbox-recipients">
   {records.map(r=><button type="button" key={r.residentId} data-mail-resident={r.residentId} aria-pressed={r.residentId===entry.residentId} onClick={()=>{select(r.residentId);setOpen(null);}}>{names[r.residentId]??r.residentId}{r.unread>0&&<span aria-label={L('未読 '+r.unread,r.unread+' unread','まだ よんでいない '+r.unread)}>{r.unread}</span>}</button>)}
  </div>
  <p role="status" className="island-mailbox-notice">{notice}</p>
  <section>
   <h3><Send size={16} aria-hidden/>{L('手紙を書く','Write a letter','てがみを かく')}</h3>
   <div className="island-mailbox-templates" role="group" aria-label={L('手紙の種類','Letter template','てがみの しゅるい')}>{MAIL_TEMPLATE_IDS.map(id=><button type="button" key={id} data-mail-template={id} aria-pressed={template===id} onClick={()=>setTemplate(id)}>{titles[id][lang]}</button>)}</div>
   <blockquote>{outgoing[template][lang]}</blockquote>
   <button type="button" data-mail-send onClick={()=>onSend(entry.residentId,template)} disabled={!entry.canSend||state.energy<1}><Send size={15}/>{L('手紙を送る','Send letter','てがみを おくる')} · 1</button>
   {!entry.canSend&&<small>{L('今日はもう送ったか、返信を読む必要があります。','You’ve sent a letter today or need to read replies first.','きょうは もう おくったか、さきに おへんじを よもう。')}</small>}
   {entry.canSend&&state.energy<1&&<button type="button" onClick={onStudy}>{L('問題でエネルギーを補充','Study to restore energy','もんだいで エネルギーを ふやす')}</button>}
  </section>
  <section>
   <h3><Inbox size={17} aria-hidden/>{L('返信箱','Replies','おへんじばこ')}</h3>
   {entry.letters.length===0&&<p>{L('まだ手紙はありません。','No letters yet.','まだ てがみは ないよ。')}</p>}
   <ul className="island-mailbox-letters">{[...entry.letters].reverse().map(letter=><li key={letter.sentDay} data-mail-status={letter.status}>
    {letter.status==='pending'?<><Clock3 size={15} aria-hidden/>{titles[letter.template][lang]}<span>{L('返信待ち','Awaiting reply','おへんじ まち')}</span></>:
     <><button type="button" data-mail-open={letter.sentDay} aria-expanded={open===letter.sentDay} onClick={()=>openLetter(letter)}><MailOpen size={16}/>{titles[letter.template][lang]}<small>{letter.status==='unread'?L('未読','Unread','まだ よんでいない'):L('既読','Read','よんだ')}</small></button>
      {open===letter.sentDay&&letter.reply&&<blockquote data-mail-reply>{replies[letter.reply][letter.variant][lang]}</blockquote>}</>}
   </li>)}</ul>
  </section>
 </div>;
}
