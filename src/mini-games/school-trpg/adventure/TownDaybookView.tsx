import React,{useState} from 'react';
import {GOODS,RESIDENT_ROLES,type Text} from './content';
import {VISIT_NAMES} from './homeVisits';
import {MOMENT_NAMES} from './residentJournal';
import type {Adventure} from './state';
import {daybookWhen,townDaybook,type GuideDestination,type LifeDestination,type DaybookPerson} from './townDaybook';
import {ResidentPortrait,type Local} from './ui';
import {addressKey,dayAt,hourAt,realmName,townAt,residentRoutine,type Address} from './world';
const actions:Record<DaybookPerson['priority'],Text>={
 deliver:['願いの品を届ける','Deliver the promised goods','ねがいの しなを とどける'],
 tour:['見学に招待する','Open the visitor album','けんがくに しょうたいする'],
 moment:['未記録の交流をする','Record this everyday moment','まだの こうりゅうを する'],
 promise:['願いを聞きに行く','Hear their wish','ねがいを ききに いく'],
 talk:['会話へ進む','Go to conversation','かいわへ すすむ'],
 prepare:['必要な品を用意する','Prepare the needed goods','ひつような しなを よういする'],
 project:['共同プロジェクトを進める','Continue the community project','きょうどう プロジェクトを すすめる'],
 profile:['住民の詳細を見る','View resident details','じゅうみんの くわしい じょうほう'],
};
const wishLabels:Record<DaybookPerson['wish'],Text>={
 locked:['まだ打ち明けていない','Not shared yet','まだ はなしていない'],
 possible:['願いを聞ける','Ready to share a wish','ねがいを きける'],
 pending:['約束中','Promise in progress','やくそくちゅう'],
 complete:['達成済み','Fulfilled','たっせいずみ'],
};
export function TownDaybook({s,t,go,showMap}:{s:Adventure;t:Local;go:(target:GuideDestination)=>void;showMap?:(address:Address)=>void}){
 const key=addressKey(s.location);
 const [selected,setSelected]=useState(key);
 const [chosenResident,setChosenResident]=useState('');
 const address=s.knownTowns[selected]??s.location;
 const chosen=addressKey(address);
 const guide=townDaybook(s,address),active=guide.local&&!s.delve;
 const focused=guide.residents.find(r=>r.resident.id===chosenResident)??guide.residents[0];
 const goLife=(target:LifeDestination)=>go({type:'life',target});
 const now=dayAt(s.time)+' / '+String(hourAt(s.time)).padStart(2,'0')+':00';
 const when=(time:number)=>t(daybookWhen(s.time,time));
 return <div data-town-daybook className="sa-memory" style={{margin:0}}>
  <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:6,justifyContent:'space-between'}}>
   <h2 style={{margin:0}}>{t(['町の手帳','Town daybook','まちの てちょう'])}</h2>
   <b className="sa-gold">{t(['日 / 時刻','Day / Time','ひ / じこく'])} {now}</b>
  </div>
  <label className="sa-field" style={{minWidth:0}}>
   <span>{t(['訪ねた町','Known towns','たずねた まち'])}</span>
   <select data-daybook-town value={chosen} onChange={e=>{setSelected(e.target.value);setChosenResident('');}}>
    {[s.location,...Object.values(s.knownTowns).filter(a=>addressKey(a)!==key)].map(a=><option key={addressKey(a)} value={addressKey(a)}>
      {t(townAt(a).name)} · {t(realmName(a.world))}{addressKey(a)===key?' · '+t(['現在地','Here','いま ここ']):''}
    </option>)}
   </select>
  </label>
  {!active&&<div data-daybook-remote className="sa-hint">
    {t(guide.local?['探索中はここから交流できません。','Interactions are unavailable during exploration.','たんさくちゅうは こうりゅう できません。']:['他の町の記録です。実際に移動してから交流できます。','Records for another town. Travel there before interacting.','ほかの まちの きろくです。いどうしてから こうりゅう できます。'])}
    {!guide.local&&showMap&&<button type="button" data-daybook-map onClick={()=>showMap(address)}>{t(['地図で移動先を確認','Open travel map','ちずで いどうさきを みる'])}</button>}
  </div>}
  <div className="sa-daybook-totals">
   <div style={summary}><small>{t(['会える住民','Available','あえる じゅうみん'])}</small><strong data-daybook-present>{guide.residents.filter(r=>r.routine.present||r.follower).length}/6</strong></div>
   <div style={summary}><small>{t(['願い達成','Wishes fulfilled','ねがい たっせい'])}</small><strong data-daybook-wishes>{guide.fulfilled}/6</strong></div>
   <div style={summary}><small>{t(['見学記念札','Tour stamps','けんがく きねんふだ'])}</small><strong data-daybook-visits>{guide.stamps}/3</strong></div>
   <div style={summary}><small>{t(['施設の差引収支','Facility net','しせつの さしひき'])}</small><strong data-daybook-net>{guide.net>0?'+':''}{guide.net} G</strong></div>
  </div>
  {active&&<div className="sa-inline" style={{flexWrap:'wrap'}}>
   <button type="button" data-daybook-home disabled={!s.workshop[key]} onClick={()=>goLife('home-visits')}>{t(['見学記念帳','Visitor album','けんがく きねんちょう'])}</button>
   <button type="button" data-daybook-ledger onClick={()=>goLife('ledger')}>{t(['施設の帳簿','Facility ledger','しせつの ちょうぼ'])}</button>
  </div>}
  <p className="sa-hint" style={{margin:'2px 0'}}>{t(['住民の今いる場所と次の交流を確認しよう。ボタンから実際の操作画面へ進めます。','See where residents are now and which activity comes next. Open the real interaction screen from a card.','じゅうみんの いばしょと つぎの こうりゅうを みよう。ボタンで こうりゅうの がめんへ。'])}</p>
  <div className="sa-daybook-roster" aria-label={t(['住民の予定一覧','Resident schedules','じゅうみんの よてい いちらん'])}>
   {guide.residents.map(r=><button key={r.resident.id} type="button" data-daybook-person={r.resident.role} data-daybook-present={r.routine.present||r.follower} data-daybook-priority={r.priority}
    aria-pressed={focused.resident.id===r.resident.id} onClick={()=>setChosenResident(r.resident.id)} className="sa-daybook-person">
     <ResidentPortrait role={r.resident.role} residentId={r.resident.id}/>
     <div className="sa-daybook-mini-copy">
      <b>{t(r.resident.name)}</b>
      <small className={r.routine.present||r.follower?'sa-gold':''}>{r.follower?t(['旅に同行中','Traveling with you','たびに どうこうちゅう']):t(r.routine.activity)}</small>
      <small>{when(r.nextPhase)} <span aria-hidden="true">›</span></small>
     </div>
   </button>)}
  </div>
  {(()=>{
    const r=focused,next=residentRoutine(r.resident,r.nextPhase).activity;
    return <article data-daybook-detail={r.resident.role}
      style={{border:'1px solid var(--sa-line)',borderRadius:8,padding:8,display:'grid',gap:5,minWidth:0}}>
     <div className="sa-npc-head" style={{gap:8}}>
      <ResidentPortrait role={r.resident.role} residentId={r.resident.id}/>
      <div style={{minWidth:0}}>
       <b>{t(r.resident.name)}</b><br/><small>{t(RESIDENT_ROLES[r.resident.role].job)}</small>
       <small style={{display:'block'}}>{t(['親しさ','Trust','したしさ'])} {r.trust}/8</small>
      </div>
     </div>
     <div data-daybook-location className={r.routine.present||r.follower?'sa-gold':''}>{r.follower?t(['旅に同行中','Traveling with you','たびに どうこうちゅう']):t(r.routine.activity)}</div>
     <small data-daybook-next>{t(['次の予定','Next routine','つぎの よてい'])} · {when(r.nextPhase)} · {t(next)}</small>
     <div style={{borderTop:'1px solid var(--sa-line)',paddingTop:5}}>
      <small style={{display:'block'}}>{t(['日々のひとこま','Everyday moments','ひびの ひとこま'])} {r.moments}/3 · {r.talkNow?t(['会話できる','Talk now','いま はなせる']):r.nextTalk!==undefined?t(['次の会話','Next chat','つぎの かいわ'])+' '+when(r.nextTalk):t(['会話待ち','Chat later','あとで はなす'])}</small>
      {r.nextMoment&&<small style={{display:'block'}} data-daybook-moment>{t(MOMENT_NAMES[r.nextMoment.moment])} · {when(r.nextMoment.time)}</small>}
      <small style={{display:'block'}} data-daybook-wish>{t(wishLabels[r.wish])}{r.wish!=='locked'?' · '+t(r.wishTitle):''}
       {r.nextWish!==undefined?' · '+when(r.nextWish):''}</small>
      {r.project&&<small data-daybook-project style={{display:'block'}}>{t(r.project.title)} · {r.project.stage}/3{r.project.next!==undefined?' · '+when(r.project.next):''}{r.project.missing.length?' · '+t(['不足：','Needed: ','たりない：'])+r.project.missing.map(([g,n])=>t(GOODS[g].name)+' ×'+n).join(' / '):''}</small>}
      {!!r.missing.length&&<small style={{display:'block',color:'#f0c38e'}} data-daybook-missing>{t(['不足','Needed','たりない もの'])}: {r.missing.map(([g,n])=>t(GOODS[g].name)+' ×'+n).join(' / ')}</small>}
      {r.tour&&<small style={{display:'block'}} data-daybook-tour>{t(VISIT_NAMES[r.tour.kind])} · {r.tour.recorded?t(['記念札あり','Recorded','きろくずみ']):r.tour.ready?t(['招待できる','Invite now','しょうたい できる']):r.tour.missing?t(['不足','Needed','たりない'])+' '+t(GOODS[r.tour.missing].name):r.tour.next!==undefined?when(r.tour.next):t(['条件を確認','Check requirements','じょうけんを みる'])}</small>}
     </div>
     {active&&<button type="button" data-daybook-route={r.resident.role} onClick={()=>go(r.action)} style={{width:'100%',minHeight:42,whiteSpace:'normal',marginTop:'auto'}}>
       {t(actions[r.priority])}
     </button>}
    </article>;
   })()}
 </div>;
}
const summary:React.CSSProperties={border:'1px solid var(--sa-line)',borderRadius:6,padding:6,display:'grid',gap:2,minWidth:0};
