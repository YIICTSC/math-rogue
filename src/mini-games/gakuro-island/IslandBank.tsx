import {useState} from 'react';
import {ArrowDownToLine, ArrowLeft, ArrowUpFromLine, BookOpen, Clock3, Coins, Landmark} from 'lucide-react';
import type {IslandState} from './engine';
import {islandBankLimit,islandBankWindow,prepareIslandBankTransfer,type BankFailure,type BankTicket} from './islandBankActions';
import {ISLAND_BANK_HOURS,type BankAction} from './islandBankData';
import './islandBank.css';

const title=['島の銀行','Island bank','しまの ぎんこう'] as const;
const verbs={deposit:['預ける','Deposit','あずける'],withdraw:['引き出す','Withdraw','ひきだす']} as const;
const message={
 unavailable:['いまは取引できません。島の時計と窓口の場所を確認してください。','No transfer is available now. Check the island clock and where you are.','いまは つかえないよ。しまの とけいと ばしょを たしかめてね。'],
 closed:['窓口は閉まっています。通帳はいつでも見られます。','The teller is closed. You can still read your passbook.','まどぐちは しまっています。つうちょうは いつでも みられるよ。'],
 amount:['残高と金額を確認してください。','Check your balance and the amount.','のこりの コインと かずを たしかめてね。'],
 stale:['別の操作で記録が変わりました。島を開き直してからお試しください。','The island record changed. Reopen the island before trying again.','しまの きろくが かわったよ。しまを ひらきなおしてね。'],
 'save-failed':['保存できませんでした。コインは移していません。','Could not save. No coins were moved.','ほぞん できなかったよ。コインは そのままです。'],
 done:['通帳に記録しました。','Your passbook has been updated.','つうちょうに きろくしたよ。'],
} as const;

export function IslandBank({state,lang,onApply,onBack}:{state:IslandState;lang:0|1|2;onApply:(t:BankTicket)=>BankFailure|'done';onBack:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [action,choose]=useState<BankAction>('deposit'),[raw,input]=useState(''),[ticket,confirm]=useState<BankTicket>();
 const [status,setStatus]=useState<keyof typeof message>();
 const {open,minute}=islandBankWindow(state),limit=islandBankLimit(state,action);
 const amount=/^[0-9]{1,6}$/.test(raw)?Number(raw):0;
 const time=(mins:number)=>String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
 const number=(value:number)=>value.toLocaleString(lang===1?'en-US':'ja-JP');
 const begin=()=>{
  const result=prepareIslandBankTransfer(state,action,amount);
  if('code' in result){setStatus(result.code);return;}
  confirm(result.ticket);setStatus(undefined);
 };
 return <section className="island-bank" data-island-bank={open?'open':'closed'}>
  <div className="island-bank-counter">
   <div>
    <span className="island-bank-badge"><Landmark size={16}/>{title[lang]}</span>
    <h3>{L('コインをしまう場所','A safe place for your coins','コインを しまう ばしょ')}</h3>
    <p>{L('窓口係ノノ：島コインだけをお預かりします。手数料・利息はありません。','Nono the teller: Island coins only. No fees or interest.','まどぐちの ノノ：しまコインだけ あずかるよ。へったり ふえたり しないよ。')}</p>
    <p className="island-bank-hours"><Clock3 size={16}/>{ISLAND_BANK_HOURS.open}:00–{ISLAND_BANK_HOURS.close}:00 · {time(minute)} · {open?L('営業中','Open','あいています'):L('窓口終了','Closed','しまっています')}</p>
   </div>
   <svg viewBox="0 0 170 112" aria-hidden="true" className="island-bank-art">
    <rect x="12" y="12" width="146" height="90" rx="19" fill="#d4eddd"/>
    <path d="M23 75h124v21H23z" fill="#afd2bc"/><rect x="105" y="27" width="34" height="48" rx="6" fill="#649389"/>
    <rect x="111" y="34" width="22" height="33" rx="4" fill="#bfded0"/>
    <path d="M115 50h14m-7-7v14" stroke="#447569" strokeWidth="3" strokeLinecap="round"/>
    <path d="M54 64L39 46q-3-11 7-10l16 11h9l15-11q10-1 7 10L79 65" fill="#c2784f"/>
    <ellipse cx="66" cy="61" rx="23" ry="19" fill="#e2a96d"/><path d="M47 62q10-2 19 11 10-12 19-11-6 16-19 16-14 0-19-16" fill="#fff3d4"/>
    <circle cx="58" cy="59" r="2" fill="#403632"/><circle cx="74" cy="59" r="2" fill="#403632"/><circle cx="66" cy="67" r="2.5" fill="#403632"/>
    <rect x="30" y="75" width="99" height="17" rx="5" fill="#a97855"/><path d="M35 78h90" stroke="#f1c498" strokeWidth="3" strokeLinecap="round"/>
    <ellipse cx="137" cy="78" rx="10" ry="6" fill="#b68130"/><ellipse cx="137" cy="76" rx="10" ry="6" fill="#f6cc65"/>
   </svg>
  </div>
  <dl className="island-bank-balances"><div><dt><Coins size={17}/>{L('手持ち','Wallet','もっている コイン')}</dt><dd data-bank-wallet>{number(state.coins)}</dd></div>
   <div><dt><Landmark size={17}/>{L('預けたコイン','Savings','あずけた コイン')}</dt><dd data-bank-balance>{number(state.bank?.balance??0)}</dd></div></dl>
  {!open?<p>{message.closed[lang]}</p>:ticket?<div className="island-bank-review">
    <p>{verbs[ticket.action][lang]} · <strong>{number(ticket.amount)}</strong></p>
    <button type="button" data-bank-confirm onClick={()=>{const result=onApply(ticket);setStatus(result);if(result==='done'){confirm(undefined);input('');}else if(result!=='save-failed')confirm(undefined);}}>{L('確定する','Confirm transfer','この かずで きめる')}</button>
    <button type="button" data-bank-cancel onClick={()=>{confirm(undefined);setStatus(undefined);}}>{L('やめる','Cancel','やめる')}</button>
   </div>:<form className="island-bank-transfer" onSubmit={event=>{event.preventDefault();begin();}}>
    <div className="island-bank-tabs" role="group" aria-label={L('取引の種類','Transfer type','とりひきの しゅるい')}>
     {(['deposit','withdraw'] as const).map(type=><button type="button" key={type} data-bank-action={type} aria-pressed={action===type} onClick={()=>{choose(type);input('');setStatus(undefined);}}>
      {type==='deposit'?<ArrowDownToLine size={16}/>:<ArrowUpFromLine size={16}/>} {verbs[type][lang]}</button>)}
    </div>
    <label>{L('コインの数','Number of coins','コインの かず')}<input data-bank-amount inputMode="numeric" autoComplete="off" maxLength={6} value={raw}
     onChange={event=>input(event.currentTarget.value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,6))}/></label>
    <button type="button" data-bank-max disabled={!limit} onClick={()=>input(String(limit))}>{L('上限まで','Maximum','いちばん おおく')} · {number(limit)}</button>
    <button type="submit" data-bank-review disabled={!amount||amount>limit}>{L('内容を確認','Review','かくにんする')}</button>
   </form>}
  <p className="island-bank-status" data-bank-status role="status">{status?message[status][lang]:''}</p>
  <section className="island-bank-passbook">
   <h3><BookOpen size={18}/>{L('通帳','Passbook','つうちょう')}</h3>
   {state.bank?<ol>{[...state.bank.receipts].reverse().map((receipt,index)=><li data-bank-receipt key={state.bank!.revision-index}>
    <span>{L(receipt.day+'日目','Day '+receipt.day,receipt.day+'にちめ')} · {time(receipt.minute)}</span>
    <span>{verbs[receipt.action][lang]}</span>
    <strong>{receipt.action==='deposit'?'+':'−'}{number(receipt.amount)}</strong>
    <small>{L('残高','Balance','のこり')} {number(receipt.balance)}</small>
   </li>)}</ol>:<p>{L('取引するたびに、ここに記録されます。','Transfers will appear here.','コインを あずけたり ひきだしたり すると、ここに のるよ。')}</p>}
  </section>
  <button type="button" data-bank-return onClick={onBack}><ArrowLeft size={16}/>{L('工作台へ戻る','Back to the workshop','こうさくだいへ もどる')}</button>
 </section>;
}
