import {ArrowLeft, Clock3, Inbox, MailCheck, Send} from 'lucide-react';
import {getConditions} from './engine';
import {IslandMailBox} from './IslandMailBox';
import {POST_OFFICE_HOURS,postOfficeOpen,residentMailbox} from './residentMail';
import type {ComponentProps} from 'react';
import './islandBank.css';

type Props=ComponentProps<typeof IslandMailBox>&{onBack:()=>void};
export function IslandPostOffice({onBack,...mail}:Props){
 const {state,lang}=mail;
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const {hour,minute}=getConditions(state),open=postOfficeOpen(state);
 const records=residentMailbox(state),unread=records.reduce((sum,r)=>sum+r.unread,0);
 const pending=records.reduce((sum,r)=>sum+r.letters.filter(letter=>letter.status==='pending').length,0);
 return <section className="island-bank island-post" data-island-post={open?'open':'closed'}>
  <div className="island-bank-counter">
   <div>
    <span className="island-bank-badge"><MailCheck size={16}/>{L('島の郵便局','Island post office','しまの ゆうびんきょく')}</span>
    <h3>{L('気持ちを届ける窓口','Send a little hello','きもちを とどける まどぐち')}</h3>
    <p>{L('配達係ツムギ：住民に手紙を届けます。家のポストでも同じ手紙を確認できます。','Tsumugi the courier: Send a letter to a resident. The same letters appear at home.','はいたつの ツムギ：じゅうみんに おてがみを とどけるよ。おうちの ポストでも おなじ てがみが みられるよ。')}</p>
    <p className="island-bank-hours"><Clock3 size={16}/>{POST_OFFICE_HOURS.open}:00–{POST_OFFICE_HOURS.close}:00 · {String(hour).padStart(2,'0')}:{String(minute).padStart(2,'0')}</p>
   </div>
   <svg viewBox="0 0 170 112" aria-hidden="true" className="island-bank-art">
    <rect x="12" y="12" width="146" height="90" rx="19" fill="#f7e0d5"/>
    <rect x="111" y="51" width="22" height="34" rx="4" fill="#b64f52"/>
    <rect x="103" y="38" width="39" height="27" rx="8" fill="#ce6261"/>
    <rect x="110" y="47" width="25" height="5" rx="2.5" fill="#fff8e6"/>
    <path d="M39 67c-5-24 4-35 19-35 16 0 25 10 21 35l-8 9H49z" fill="#8a9bac"/>
    <circle cx="59" cy="57" r="18" fill="#f6ead6"/>
    <path d="M38 46q6-20 24-17 15 2 18 14l-17-3z" fill="#826276"/>
    <circle cx="52" cy="55" r="2" fill="#48333f"/><circle cx="65" cy="55" r="2" fill="#48333f"/>
    <path d="M58 60l7 2-7 3-6-3z" fill="#c98e59"/>
    <rect x="32" y="75" width="115" height="17" rx="4" fill="#aa7e62"/>
    <rect x="70" y="68" width="29" height="16" rx="3" fill="#fff8e4"/><path d="M71 70l13 8 14-8" fill="none" stroke="#c48172" strokeWidth="2"/>
   </svg>
  </div>
  <dl className="island-bank-balances"><div><dt><Send size={16}/>{L('返信待ち','Awaiting reply','おへんじ まち')}</dt><dd data-post-pending>{pending}</dd></div>
   <div><dt><Inbox size={17}/>{L('未読の返信','Unread replies','まだ よんでいない')}</dt><dd data-post-unread>{unread}</dd></div></dl>
  {open?<IslandMailBox {...mail}/>:<p role="status">{L('窓口は閉まっています。家のポストはいつでも使えます。','The counter is closed. Your home mailbox is always available.','まどぐちは しまっています。おうちの ポストは いつでも つかえるよ。')}</p>}
  <button type="button" data-post-return onClick={onBack}><ArrowLeft size={16}/>{L('工作台へ戻る','Back to the workshop','こうさくだいへ もどる')}</button>
 </section>;
}
