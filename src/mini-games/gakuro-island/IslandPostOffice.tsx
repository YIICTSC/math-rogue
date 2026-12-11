import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {ArrowLeft, Clock3, Inbox, MailCheck, Send} from 'lucide-react';
import {getConditions} from './engine';
import {IslandMailBox} from './IslandMailBox';
import {POST_OFFICE_HOURS,postOfficeOpen,residentMailbox} from './residentMail';
import type {ComponentProps} from 'react';
import './islandBank.css';
import {IslandCounterRoom,type CounterView} from './IslandCounterRoom';

type Props=ComponentProps<typeof IslandMailBox>&{onBack:()=>void}&CounterView;
export function IslandPostOffice({onBack,sound,lowQuality,paused,...mail}:Props){
 const {state,lang}=mail;
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const {hour,minute}=getConditions(state),open=postOfficeOpen(state);
 const records=residentMailbox(state),unread=records.reduce((sum,r)=>sum+r.unread,0);
 const pending=records.reduce((sum,r)=>sum+r.letters.filter(letter=>letter.status==='pending').length,0);
 return <IslandCounterRoom kind="post" state={state} lang={lang} open={open} sound={sound} lowQuality={lowQuality} paused={paused}><section className="island-bank island-post" data-island-post={open?'open':'closed'}>
  <IslandFacilityNotes><div className="island-bank-counter">
   <div>
    <span className="island-bank-badge"><MailCheck size={16}/>{L('島の郵便局','Island post office','しまの ゆうびんきょく')}</span>
    <h3>{L('気持ちを届ける窓口','Send a little hello','きもちを とどける まどぐち')}</h3>
    <p>{L('配達係ツムギ：住民に手紙を届けます。家のポストでも同じ手紙を確認できます。','Tsumugi the courier: Send a letter to a resident. The same letters appear at home.','はいたつの ツムギ：じゅうみんに おてがみを とどけるよ。おうちの ポストでも おなじ てがみが みられるよ。')}</p>
    <p className="island-bank-hours"><Clock3 size={16}/>{POST_OFFICE_HOURS.open}:00–{POST_OFFICE_HOURS.close}:00 · {String(hour).padStart(2,'0')}:{String(minute).padStart(2,'0')}</p>
   </div>

  </div></IslandFacilityNotes>
   <dl className="island-bank-balances"><div><dt><Send size={16}/>{L('返信待ち','Awaiting reply','おへんじ まち')}</dt><dd data-post-pending>{pending}</dd></div>
   <div><dt><Inbox size={17}/>{L('未読の返信','Unread replies','まだ よんでいない')}</dt><dd data-post-unread>{unread}</dd></div></dl>
  <IslandFacilityMenu lang={lang} rows={[{id:'mail',label:L('手紙を送る・受け取る','Send and read letters','てがみを おくる・よむ')}]}>{()=><>{open?<IslandMailBox {...mail}/>:<p role="status">{L('窓口は閉まっています。家のポストはいつでも使えます。','The counter is closed. Your home mailbox is always available.','まどぐちは しまっています。おうちの ポストは いつでも つかえるよ。')}</p>}</>}</IslandFacilityMenu>
   <button type="button" data-post-return onClick={onBack}><ArrowLeft size={16}/>{L('建物の外へ','Go outside','たてものの そとへ')}</button>
 </section></IslandCounterRoom>;
}
