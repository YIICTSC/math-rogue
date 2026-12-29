import {BIOMES} from './content';
import {lodgingAction,lodgingView} from './homeLodging';
import {QuarterResidentSvg} from './quarterActors';
import type {Adventure,Garden} from './state';
import type {Local,Send} from './ui';
import {dayAt} from './world';
import {useState} from 'react';

export function HomeLodgingPanel({s,home,t,send}:{s:Adventure;home:Garden;t:Local;send:Send}){
 const v=lodgingView(s,home),[confirm,setConfirm]=useState(false);
 const act=(operation:'reserve'|'collect'|'cancel')=>{const a=lodgingAction(s,home,operation);if(a)send(a);setConfirm(false);};
 return <details className="sa-memory" data-home-lodging-panel>
  <summary style={{cursor:'pointer',color:'var(--sa-gold)',fontWeight:700}}>{t(['旅人宿・宿帳','Traveler lodging · Register','たびびとの やど・やどちょう'])} · {v.served}</summary>
  <p className="sa-hint">{t(['客室の見学を済ませ、床材・閉じた扉・利用できる寝台を整えたら、今日市場で交流した行商人に一晩泊まってもらえます。弁当1個を最初に用意し、翌朝8時に会計。照明があれば宿泊料が増えます。','After the guest-room visit, prepare a finished floor, closed door and accessible bed. Host a merchant you met at today’s market. Provide one ration up front, then collect at 8 tomorrow. Lighting earns a higher rate.','きゃくしつの けんがくを すませ、ゆかざい・しめた とびら・ベッドを ととのえよう。きょう いちばで はなした たびびとが いっぱくするよ。べんとう1こ、あしたの あさ8じに かいけい。あかりで りょうきんが あがるよ。'])}</p>
  <small data-lodging-ledger="" style={{display:'block'}}>{t(['宿泊の実績','Completed stays','しゅくはくの じっせき'])} {v.served} · {t(['売上','Revenue','うりあげ'])} {v.revenue} G</small>
  {v.guest&&<div className="sa-npc-head" style={{gap:8,margin:'8px 0'}}><svg viewBox="-34 -65 68 75" width={58} height={65} aria-hidden="true"><ellipse rx={16} ry={5} fill="#132c2899"/><QuarterResidentSvg role={v.guest.resident.role} residentId={v.guest.id} direction={0} carrier={65}/></svg><div style={{minWidth:0}}><strong>{t(v.guest.resident.name)}</strong><small style={{display:'block'}}>{t(v.guest.profession)} · {t(BIOMES[v.guest.origin].name)}</small></div></div>}
  {v.record?<div style={{display:'grid',gap:6}} data-lodging-status={v.ready?'ready':'occupied'}>
   <strong className="sa-gold">{v.ready?t(['会計待ち','Ready for checkout','かいけい まち']):t(['宿泊中','Guest staying','しゅくはくちゅう'])} · {v.record.roomName||t(['客室','Guest room','きゃくしつ'])}</strong>
   <small>{t([dayAt(v.due)+'日目 8:00','Day '+dayAt(v.due)+' 8:00',dayAt(v.due)+'にちめ あさ8じ'])} · {v.ready?'':Math.max(0,v.due-s.time)+'h · '}{v.price} G</small>
   <small>{t(['会計・取消まで客室の建替えはできません。宿泊中はその寝台を自分で使えません。','Finish checkout or cancel before remodeling the room. The reserved bed cannot be used while occupied.','かいけい・とりけしまで きゃくしつを こわさないでね。しゅくはくちゅうは ベッドを つかえないよ。'])}</small>
   {v.ready&&!v.spot&&<small>{t(['客室の扉を閉めてから会計しよう。','Close the room door before checkout.','とびらを しめてから かいけいしよう。'])}</small>}
   <button type="button" data-lodging-collect="" disabled={!v.canCollect} onClick={()=>act('collect')}>{t(['会計を済ませる','Complete checkout','かいけいする'])} · +{v.price} G</button>
   <button type="button" data-lodging-cancel="" disabled={!v.canCancel} onClick={()=>setConfirm(!confirm)}>{t(['宿泊を取り消す','Cancel stay','しゅくはくを とりけす'])}</button>
   {confirm&&<div style={{display:'grid',gap:4}}><small>{t(['弁当は返りません。宿泊料も受け取れません。','The meal will not be returned and no fee is paid.','べんとうも りょうきんも もどらないよ。'])}</small><button data-lodging-confirm="" type="button" onClick={()=>act('cancel')}>{t(['取消を確定','Confirm cancellation','とりけす'])}</button></div>}
  </div>:<div style={{display:'grid',gap:6}}>
   <small data-lodging-requirements="">{!home.visits?.guest?t(['まず客室の見学記念札を得よう。','Complete the guest-room visit first.','まず きゃくしつの けんがくを しよう。']):!v.guest?t(['行商人は2日目以降、別の町を訪ねた後の市場営業時間に来ます。','Merchants arrive during market hours from day 2 after visiting another town.','たびびとは2にちめから、べつの まちを たずねたあとに いちばに くるよ。']):!v.met?t(['今日の行商人と市場で会話か取引をしよう。','Talk or trade with today’s merchant at the market.','きょうの たびびとと いちばで はなすか かいものを しよう。']):!v.spot?t(['客室の床・入口・寝台と閉じた扉が必要です。','A finished guest-room floor, entrance, bed and closed door are required.','きゃくしつの ゆか・いりぐち・ベッド・しめた とびらが ひつよう。']):s.goods.ration<1?t(['弁当を1個用意しよう。','Prepare one ration.','べんとうを1こ よういしよう。']):t(['今日の予約は1件まで。','One reservation per day.','きょうの よやくは1けんまで。'])}</small>
   {v.spot&&<small>{v.spot.name||t(['客室','Guest room','きゃくしつ'])} · {v.lit?t(['照明あり','With lighting','あかりあり']):t(['標準','Standard','ひょうじゅん'])} · {v.price} G</small>}
   <button type="button" data-lodging-reserve="" disabled={!v.canReserve} onClick={()=>act('reserve')}>{t(['旅人を宿に迎える','Welcome traveler','たびびとを むかえる'])} · {t(['弁当1個','1 ration','べんとう1こ'])}</button>
  </div>}
 </details>;
}
