import React,{lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {
 CLASS_CAP,CLASS_TEAMS,CLASS_KITS,CLASS_EXHIBITS,CLASS_SUBJECTS,CLASS_INVITE,
 readClassroomWalk,type ClassroomWalk,type ClassroomKit,type ClassroomSubject,type ClassroomExhibit,type ClassroomView,type ClassroomQuestion,type ClassroomSummary,
} from './islandClassroomWire';
import {CLASSROOM_MAIN_UNITS,readClassroomUnit} from './islandClassroomCatalog';
import {nextGardenAction} from './islandSharedGarden';
import {ISLAND_HEROES,islandAvatar,islandHeroName} from './islandHeroes';
import {classroomMap,classNearbyDoors} from './islandClassroomMap';
import './islandClassroomTrial.css';
import './islandCreativeStudio.css';
import './islandVisitPanel.css';

const IslandWalk=lazy(()=>import('./IslandCreativeStudioPreview'));
const CampusRoom=lazy(()=>import('./IslandPlazaRoom'));

type Reply={kind:string;classroom?:ClassroomView;question?:ClassroomQuestion;summary?:ClassroomSummary};
type Live={kind:'snapshot';classroom:ClassroomView}|{kind:'denied'|'offline'|'walk-exited'}|{kind:'walkers';walk:ClassroomWalk};
type Channel={stop:()=>void;send:(data:Record<string,unknown>)=>void};
type Props={role:'teacher'|'learner';lang:0|1|2;request:(body:Record<string,unknown>)=>Promise<Reply>;
 resumeRoom?:string;onClassroom?:(id:string)=>void;
 subscribe?:(classroom:string,receive:(event:Live)=>void)=>Channel};
const icons:Record<ClassroomKit,string>={grass:'🌱',path:'🟫',flower:'🌷',pond:'💧',bench:'🪑',lantern:'💡',house:'🏡'};
const kitNames:Record<ClassroomKit,readonly [string,string,string]>={
 grass:['草地','Grass','くさち'],path:['道','Path','みち'],flower:['花','Flowers','はな'],pond:['池','Pond','いけ'],bench:['ベンチ','Bench','ベンチ'],lantern:['灯り','Lamp','あかり'],house:['家','Home','いえ'],
};
const subjects:Record<ClassroomSubject,readonly [string,string,string]>={
 math:['算数','Math','さんすう'],language:['ことば','Language','ことば'],science:['理科','Science','りか'],society:['社会','Society','しゃかい'],code:['プログラミング','Coding','プログラミング'],
};
const displays:Record<ClassroomExhibit,readonly [string,string,string]>={
 garden:['農園','Garden','のうえん'],museum:['博物館','Museum','はくぶつかん'],path:['道づくり','Path building','みちづくり'],pond:['水辺','Pond','みずべ'],study:['学び','Learning','まなび'],
};
const events:Record<string,readonly [string,string,string]>={
 join:['参加','Joined','さんか'],paint:['配置','Placed a tile','おいた'],exhibit:['展示','Exhibit','てんじ'],lock:['編集の許可','Edit access','きょか'],
 assignment:['課題配信','Assignment','かだい'],backup:['バックアップ','Backup','バックアップ'],restore:['復元','Restored','ふくげん'],
 'move-team':['班の移動','Moved between teams','はんを いどう'],'swap-teams':['班の交換','Swapped teams','はんを こうかん'],
 'delete-assignment':['課題の取り消し','Removed assignment','かだいを とりけし'],enable:['参加許可','Membership access','さんかきょか'],
 farm:['共同農園の作業','Garden work','のうえんの さぎょう'],
 archive:['クラスを閉じた','Class archived','クラスを とじた'],
 answer:['課題の正解','Correct answer','せいかい'],
 'join-policy':['受付設定','Join policy','うけつけ'],
};
export function IslandClassroomTrialPanel({role,lang,request,subscribe,resumeRoom,onClassroom}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [view,setView]=useState<ClassroomView|null>(null),[code,setCode]=useState(''),[roomId,setRoomId]=useState(resumeRoom??'');
 const [pending,setPending]=useState(false),[result,setResult]=useState(''),[team,setTeam]=useState(0);
 // Appearance is local to this browser session; never sent with class requests or presence.
 const [selfAvatar,setSelfAvatar]=useState(islandAvatar(undefined));
 const [tab,setTab]=useState<'plots'|'work'|'tools'|'walk'|'farm'>('plots');
 const map=useMemo(()=>view?classroomMap(view.groups):null,[view?.groups]);
 const landmarks=useMemo(()=>[
  {x:5,z:10,label:['博物館','Museum','はくぶつかん'][lang]},
  {x:12,z:10,label:['学校','School','がっこう'][lang]},
  {x:18,z:10,label:['商店','Shop','しょうてん'][lang]},
 ],[lang]);
 const [kit,setKit]=useState<ClassroomKit>('path'),[exhibit,setExhibit]=useState<ClassroomExhibit>('garden');
 const [subject,setSubject]=useState<ClassroomSubject>('math'),[target,setTarget]=useState('3'),[audience,setAudience]=useState('all'),[unit,setUnit]=useState('');
 const [question,setQuestion]=useState<ClassroomQuestion|null>(null),[answerNote,setAnswerNote]=useState('');
 const [confirmRestore,setConfirmRestore]=useState<number|null>(null);
 const [archiveConfirm,setArchiveConfirm]=useState(false),[purgeConfirm,setPurgeConfirm]=useState(false),[purgeCode,setPurgeCode]=useState('');
 const [swapFrom,setSwapFrom]=useState(1),[swapTo,setSwapTo]=useState(2);
 const [live,setLive]=useState(false),[walk,setWalk]=useState<ClassroomWalk|null>(null);
 const stream=useRef<Channel|null>(null);
 const currentId=view?.id;
 useEffect(()=>{
  if(!currentId||!subscribe)return;
  const channel=subscribe(currentId,event=>{
   if(event.kind==='snapshot'&&event.classroom.id===currentId){
    setLive(true);setView(current=>current&&event.classroom.rev>=current.rev?event.classroom:current);
   }else if(event.kind==='walkers'){setWalk(readClassroomWalk(event.walk));}
   else if(event.kind==='walk-exited')setWalk(null);
   else if(event.kind==='denied'){setLive(false);setWalk(null);setView(null);setQuestion(null);setResult('denied');}
   else if(event.kind==='offline'){setLive(false);setWalk(null);}
  });
  stream.current=channel;
  return ()=>{if(stream.current===channel)stream.current=null;channel.stop();};
 },[currentId,subscribe]);
 useEffect(()=>{
  if(tab!=='walk'||!live||!currentId||view?.archived)return;
  stream.current?.send({type:'walk-enter'});
  return ()=>{stream.current?.send({type:'walk-exit'});setWalk(null);};
 },[tab,live,currentId,view?.archived]);
 const self=walk?.walkers.find(w=>w.seat===walk.self);
 const doors=walk&&!walk.facility&&self?classNearbyDoors(self):[];
 const activeTeam=view?.role==='learner'?(view.team??0):team;
 const editing=!!view&&(view.role==='teacher'||view.groups[activeTeam]?.edit);
 async function call(action:string,args:Record<string,unknown>={}){
  if(pending)return;setPending(true);setResult('');
  try{
   const r=await request({classroom:view?.id??roomId,rev:view?.rev,op:crypto.randomUUID(),action,...args});
   if(r.classroom){
    const next=r.classroom;setView(current=>!current||current.id!==next.id||next.rev>=current.rev?next:current);setRoomId(next.id);onClassroom?.(next.id);
   }
   if(r.kind==='denied'&&action==='read'){setView(null);setQuestion(null);}
   if(action==='export-summary'&&r.summary&&r.kind==='ok'){
    const blob=new Blob([JSON.stringify(r.summary,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
    const link=document.createElement('a');link.href=url;link.download='class-island-summary.json';link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
   }
   if(action==='purge'&&r.kind==='ok'){setView(null);setRoomId('');onClassroom?.('');setPurgeConfirm(false);setPurgeCode('');}
   if(action==='question'&&r.question){setQuestion(r.question);setAnswerNote('');}
   if(action==='answer'){
    if(r.kind==='correct'){setQuestion(null);setAnswerNote('correct');}
    else if(r.kind==='retry')setAnswerNote('retry');
    else if(r.kind==='stale'||r.kind==='denied')setQuestion(null);
   }
   if(r.kind!=='ok'&&r.kind!=='correct'&&r.kind!=='retry')setResult(r.kind);
  }catch{setResult('storage');}
  finally{setPending(false);}
 }
 const tName=(i:number)=>L(i+1+'班','Team '+(i+1),(i+1)+'はん');
 const teacher=view?.role==='teacher';
 return <section className="island-classroom-trial" data-classroom-view={view?.role??'closed'} aria-label={L('学ロ・クラス島','Gakuro Class Island','がくロ・クラスじま')}>
  <header><div><p>{L('学ロアイランド · 隔離試験','Gakuro Island · isolated trial','がくロアイランド · おためし')}</p>
   <h2>{L('クラス島','Class Island','クラスじま')}</h2></div>
   {view&&<strong data-classroom-seats={view.active}>{L('参加中','Joined','さんかちゅう')} {view.active}/{CLASS_CAP}</strong>}</header>
  {!view?<div className="island-classroom-card">
   {role==='teacher'?<button type="button" data-classroom-create disabled={pending} onClick={()=>void call('create')}>
    {L('クラス島を開く','Create a class island','クラスじまを ひらく')}</button>:
    <form onSubmit={e=>{e.preventDefault();if(CLASS_INVITE.test(code.trim().toUpperCase()))void call('join',{code:code.trim().toUpperCase()});}}>
     <label>{L('クラスコード','Class code','クラス コード')}<input data-classroom-code-input value={code} autoComplete="off" maxLength={12} onChange={e=>setCode(e.target.value)}/></label>
     <button type="submit" disabled={pending||!CLASS_INVITE.test(code.trim().toUpperCase())} data-classroom-join>{L('クラスに参加','Join class','クラスに さんか')}</button>
    </form>}
   {roomId&&<button type="button" disabled={pending} onClick={()=>void call('read')}>{L('再接続','Reconnect','つなぎなおす')}</button>}
  </div>:view.archived?<div className="island-classroom-card" data-classroom-archived>
   <h3>{L('このクラス島は閉じています','This Class Island is archived','この クラスじまは とじています')}</h3>
   <p>{L('新規参加と学習者の利用は停止済みです。教員は個人情報を含まない集計を保存できます。','Enrolment and learner access are closed. Teachers can download a summary without individual records.','さんかと りようは おわりました。せんせいは まとめを ほぞんできます。')}</p>
   <button type="button" data-classroom-export disabled={pending} onClick={()=>void call('export-summary')}>{L('集計を保存','Save summary','まとめを ほぞん')}</button>
   <button type="button" data-classroom-purge onClick={()=>setPurgeConfirm(true)}>{L('記録の完全削除…','Permanently delete…','きろくを ぜんぶ けす…')}</button>
   {purgeConfirm&&<form className="island-classroom-row" onSubmit={e=>{
    e.preventDefault();if(purgeCode.trim().toUpperCase()===view.code)void call('purge',{confirm:view.code});
   }}>
    <p role="alert">{L('このクラスの区画・進捗・履歴とバックアップを削除します。元に戻せません。','Plots, progress, history and backups will be deleted. This cannot be undone.','くかく・きろく・バックアップが なくなります。もとに もどせません。')}</p>
    <label>{L('確認コード','Confirmation code','かくにん コード')} <code>{view.code}</code><input data-classroom-purge-code value={purgeCode} onChange={e=>setPurgeCode(e.target.value)} maxLength={12}/></label>
    <button type="submit" data-classroom-purge-confirm disabled={pending||purgeCode.trim().toUpperCase()!==view.code}>{L('完全に削除','Delete permanently','ぜんぶ けす')}</button>
    <button type="button" onClick={()=>{setPurgeConfirm(false);setPurgeCode('');}}>{L('やめる','Cancel','やめる')}</button>
   </form>}
  </div>:<>
   <div className="island-classroom-meta">{teacher&&<>
    <span>{L('クラスコード','Class code','クラス コード')}: <output data-classroom-code>{view.code}</output></span>
    <button type="button" disabled={pending} data-classroom-join-policy onClick={()=>void call('join-policy',{open:!view.joinOpen})}>
     {view.joinOpen?L('参加受付を閉じる','Close enrolment','うけつけを しめる'):L('参加受付を開く','Open enrolment','うけつけを ひらく')}</button>
   </>}{live&&<span data-classroom-live>{L('同期中','Live updates','どうきちゅう')}</span>}
    <button type="button" disabled={pending} data-classroom-refresh onClick={()=>void call('read')}>{L('最新の表示','Refresh','さいしんに する')}</button></div>
   <nav aria-label={L('クラス島のメニュー','Class island menu','クラスじまの メニュー')}>
    <button type="button" data-classroom-tab="plots" aria-pressed={tab==='plots'} onClick={()=>{setTab('plots');setQuestion(null);setAnswerNote('');}}>{L('班の区画','Team plots','はんの くかく')}</button>
    <button type="button" data-classroom-tab="work" aria-pressed={tab==='work'} onClick={()=>setTab('work')}>{L('課題・展示','Assignments and exhibits','かだい・てんじ')}</button>
    <button type="button" data-classroom-tab="farm" aria-pressed={tab==='farm'} onClick={()=>{setTab('farm');setQuestion(null);}}>
     {L('共同農園','Class garden','きょうどう のうえん')}</button>
    <button type="button" data-classroom-tab="walk" aria-pressed={tab==='walk'} onClick={()=>{setTab('walk');setQuestion(null);setAnswerNote('');}}>
     {L('3Dで散策','Walk in 3D','3Dで さんさく')}</button>
    {teacher&&<button type="button" data-classroom-tab="tools" aria-pressed={tab==='tools'} onClick={()=>setTab('tools')}>{L('教員ツール','Teacher tools','せんせいの ツール')}</button>}
   </nav>
   {tab==='plots'&&<div className="island-classroom-card">
    <h3>{tName(activeTeam)} · {L('区画づくり','Build your plot','くかく づくり')}</h3>
    {teacher&&<div className="island-classroom-row"><label>{L('区画','Plot','くかく')} <select data-classroom-team value={team} onChange={e=>setTeam(Number(e.target.value))}>
     {Array.from({length:CLASS_TEAMS},(_,i)=><option key={i} value={i}>{tName(i)}</option>)}
    </select></label><button type="button" data-classroom-lock disabled={pending} onClick={()=>void call('lock',{team,edit:!view.groups[team].edit})}>
     {view.groups[team].edit?L('班の編集を止める','Lock team editing','はんの へんしゅうを とめる'):L('班に編集を許可','Allow team editing','はんの へんしゅうを きょか')}</button></div>}
    {!editing&&<p>{L('教員が編集を許可すると、この班の区画を編集できます。','Your teacher can unlock editing for your team.','せんせいが きょかすると、この はんの くかくを へんしゅうできます。')}</p>}
    {editing&&<label className="island-classroom-select">{L('置くもの','Build with','おく もの')}<select data-classroom-kit value={kit} onChange={e=>setKit(e.target.value as ClassroomKit)}>
     {CLASS_KITS.map(item=><option value={item} key={item}>{icons[item]} {kitNames[item][lang]}</option>)}
    </select></label>}
    <div className="island-classroom-grid">{view.groups[activeTeam].tiles.map((item,i)=><button key={i} type="button"
     data-classroom-cell={i} data-classroom-item={item} disabled={!editing||pending}
     aria-label={(i+1)+' '+kitNames[item][lang]} onClick={()=>void call('paint',{team:activeTeam,i,kit})}>{icons[item]}</button>)}</div>
   </div>}
   {tab==='work'&&<div className="island-classroom-card">
    <h3>{L('学びの課題','Learning assignments','まなびの かだい')}</h3>
    {teacher&&<form className="island-classroom-row" onSubmit={e=>{e.preventDefault();void call('assignment',{subject,team:audience==='all'?null:Number(audience),target:Number(target),...(unit?{unit}:{})});}}>
     <label>{L('教科','Subject','きょうか')} <select data-classroom-subject value={subject} onChange={e=>{setSubject(e.target.value as ClassroomSubject);setUnit('');}}>
      {CLASS_SUBJECTS.map(s=><option value={s} key={s}>{subjects[s][lang]}</option>)}
     </select></label>
     <label>{L('単元','Unit','たんげん')} <select data-classroom-unit value={unit} onChange={e=>{const selected=e.target.value;setUnit(selected);setTarget(current=>String(Math.min(Number(current)||1,readClassroomUnit(selected,subject)?.max??20)));}}>
      <option value="">{L('試験問題セット','Trial practice','おためし もんだい')}</option>
      {CLASSROOM_MAIN_UNITS.filter(x=>x.subject===subject).map(x=><option key={x.id} value={x.id}>{x.label[lang]}</option>)}
     </select></label>
     <label>{L('配信先','Audience','はいしんさき')} <select data-classroom-audience value={audience} onChange={e=>setAudience(e.target.value)}>
      <option value="all">{L('クラス全員','Everyone','クラスぜんいん')}</option>{view.groups.map((_,i)=><option value={i} key={i}>{tName(i)}</option>)}
     </select></label>
     <label>{L('目標数','Goal','もくひょう')} <input data-classroom-target type="number" min="1" max={readClassroomUnit(unit,subject)?.max??20} value={target} onChange={e=>setTarget(e.target.value)}/></label>
     <button type="submit" disabled={pending} data-classroom-assign>{L('課題を配信','Send assignment','かだいを はいしん')}</button>
    </form>}
    {question&&view.assignments.some(a=>a.id===question.id)&&<section className="island-classroom-question" data-classroom-question={question.id}>
     <h4>{(question.unit?readClassroomUnit(question.unit)?.label[lang]:null)??subjects[question.subject][lang]} · {L('問題','Question','もんだい')} {question.turn+1}</h4>
     {question.unit&&<small data-classroom-bank-label>{L('学習ローグ本編の問題（日本語）','Main-game question (Japanese)','がくしゅうローグの もんだい（にほんご）')}</small>}
     <p>{question.prompt[lang]}</p>
     <div>{question.choices.map((choice,i)=><button key={i} type="button" disabled={pending} data-classroom-answer={i}
      onClick={()=>void call('answer',{id:question.id,turn:question.turn,choice:i})}>{choice[lang]}</button>)}</div>
     <button type="button" onClick={()=>{setQuestion(null);setAnswerNote('');}}>{L('課題一覧に戻る','Back to assignments','かだいの いちらんに もどる')}</button>
    </section>}
    {answerNote&&<p role="status" data-classroom-answer-note={answerNote}>{answerNote==='correct'?L('正解！ 進み具合を保存しました。','Correct! Your progress was saved.','せいかい！ すすみぐあいを ほぞんしたよ。'):
     L('もう一度考えてみよう。','Try another answer.','もういちど かんがえてみよう。')}</p>}
    {view.assignments.length?<ul>{view.assignments.map(a=><li key={a.id} data-classroom-assignment={a.id}>
     <b>{(a.unit?readClassroomUnit(a.unit)?.label[lang]:null)??subjects[a.subject][lang]}</b> · {a.team===null?L('全員','Everyone','ぜんいん'):tName(a.team)} · {a.target}{L('問が目標',' questions','もんが もくひょう')}
     {teacher?<><span data-classroom-report={a.id}> · {L('達成','Completed','たっせい')} {view.reports?.find(r=>r.id===a.id)?.done??0}/{view.reports?.find(r=>r.id===a.id)?.total??0}</span>
      <button type="button" disabled={pending} onClick={()=>void call('delete-assignment',{id:a.id})}>{L('取り消す','Withdraw','とりけす')}</button></>:
      <><span data-classroom-progress={a.id}> · {view.progress?.find(p=>p.id===a.id)?.correct??0}/{a.target}</span>
       {(view.progress?.find(p=>p.id===a.id)?.correct??0)<a.target?
        <button type="button" disabled={pending} data-classroom-question-start={a.id} onClick={()=>void call('question',{id:a.id})}>{L('問題を解く','Start practice','もんだいを とく')}</button>:
        <strong> · {L('達成！','Complete!','たっせい！')}</strong>}</>}
    </li>)}</ul>:<p>{L('まだ課題はありません。','No assignments yet.','まだ かだいは ありません。')}</p>}
    <h3>{L('成果展示','Class exhibit','せいか てんじ')}</h3>
    {editing&&<div className="island-classroom-row">
     <label>{tName(activeTeam)} <select data-classroom-exhibit value={exhibit} onChange={e=>setExhibit(e.target.value as ClassroomExhibit)}>
      {CLASS_EXHIBITS.map(x=><option value={x} key={x}>{displays[x][lang]}</option>)}
     </select></label><button type="button" disabled={pending} data-classroom-exhibit-submit onClick={()=>void call('exhibit',{team:activeTeam,item:exhibit})}>
      {L('展示に出す','Add to exhibit','てんじに だす')}</button></div>}
    <ul>{view.exhibits.map(a=><li key={a.team} data-classroom-exhibit-item={a.item}>{tName(a.team)} · {displays[a.item][lang]}</li>)}</ul>
   </div>}
   {tab==='farm'&&view.farm&&<div className="island-classroom-card" data-classroom-farm={view.farm.rev}>
    <h3>{L('みんなの共同農園','Our shared garden','みんなの のうえん')}</h3>
    <p>{L('種まき、水やり、収穫を班を越えて分担できます。収穫した数はクラスだけの記録です。','Teams can take turns planting, watering and harvesting. The harvest belongs to this class only.','はんを こえて たねまき、みずやり、しゅうかくを しよう。')}</p>
    <p data-classroom-harvest={view.farm.harvest} aria-live="polite">🥕 {L('クラスの収穫','Class harvest','クラスの しゅうかく')} <b>{view.farm.harvest}</b></p>
    <div className="island-classroom-farm-grid">{view.farm.plots.map((plot,i)=><div key={i} data-classroom-farm-plot={i} data-classroom-farm-state={plot}>
     <span aria-hidden="true">{plot==='empty'?'🟫':plot==='planted'?'🌱':'🥕'}</span> <b>{L('畑','Plot','はたけ')} {i+1}</b>
     <button type="button" data-classroom-farm-act disabled={pending} onClick={()=>void call('farm',{plot:i,step:nextGardenAction(plot)})}>
      {plot==='empty'?L('種をまく','Plant seed','たねを まく'):plot==='planted'?L('水をやる','Water','みずを やる'):L('収穫する','Harvest','しゅうかく する')}</button>
    </div>)}</div>
    <h4>{L('班ごとの収穫','Team harvest totals','はんごとの しゅうかく')}</h4>
    <ul className="island-classroom-farm-counts">{view.farmTeams?.map((n,j)=><li key={j} data-classroom-team-harvest={j}>{tName(j)} <b>{n}</b></li>)}</ul>
   </div>}
   {tab==='walk'&&map&&<div className="island-classroom-card" data-classroom-walk>
    <h3>{L('みんなのクラス島','Our Class Island','みんなの クラスじま')}</h3>
    <p>{L('各班の区画と、学校・博物館・商店の目印を見て回れます。','Walk around the team plots and spot the school, museum and shop.','はんの くかくや、がっこう・はくぶつかん・しょうてんを みて まわろう。')}</p>
    <label>{L('自分の主人公','Your protagonist','じぶんの しゅじんこう')}
     <select data-classroom-avatar={selfAvatar} value={selfAvatar} onChange={e=>setSelfAvatar(islandAvatar(e.target.value))}>
      <option value="islander">{L('島の住人','Islander','しまの じゅうにん')}</option>
      {ISLAND_HEROES.map(h=><option value={h.id} key={h.id}>{islandHeroName(h.id,lang)}</option>)}
     </select>
    </label>
    {walk&&<p data-classroom-walkers={walk.walkers.length}>{L('いっしょに散策','Walking together','いっしょに さんさく')} <b>{walk.walkers.length}</b></p>}
    <Suspense fallback={<p role="status">{L('島を準備中…','Preparing the island…','しまを じゅんびちゅう…')}</p>}>
     {walk?.facility?<><CampusRoom avatar={selfAvatar} facility={{kind:walk.facility}} presence={{walkers:walk.walkers,self:walk.self}} lang={lang} capacity={CLASS_CAP+1}
      step={(dx,dz)=>stream.current?.send({type:'walk-step',dx,dz})} exit={()=>stream.current?.send({type:'class-out'})}/>
      {walk.facility==='school'&&<button type="button" data-classroom-open-schoolwork onClick={()=>setTab('work')}>{L('教室の課題を見る','Open classroom assignments','きょうしつの かだいを みる')}</button>}
      {walk.facility==='museum'&&<ul data-classroom-museum-exhibits>{view.exhibits.map(r=><li key={r.team}>{tName(r.team)} · {displays[r.item][lang]}</li>)}</ul>}
     </>:<><IslandWalk avatar={selfAvatar} island={map} lang={lang} landmarks={landmarks}
      party={subscribe?{position:self??null,walkers:walk?.walkers.filter(w=>w.seat!==walk.self)??[],
       maxPeers:CLASS_CAP,step:(x,z)=>stream.current?.send({type:'walk-step',dx:x,dz:z})}:undefined} onBack={()=>setTab('plots')}/>
      {doors.map(kind=><button key={kind} data-classroom-door={kind} onClick={()=>stream.current?.send({type:'class-door',facility:kind})} type="button">
       {kind==='school'?L('学校に入る','Enter school','がっこうに はいる'):kind==='museum'?L('博物館に入る','Enter museum','はくぶつかんに はいる'):L('商店に入る','Enter shop','しょうてんに はいる')}
      </button>)}
     </>}
    </Suspense>
   </div>}
   {tab==='tools'&&teacher&&<div className="island-classroom-card">
    <h3>{L('参加者と班','Participants and teams','さんかしゃと はん')}</h3>
    {(view.roster?.length??0)>1&&<div className="island-classroom-row">
     <label>{L('参加者','Participant','さんかしゃ')} <select value={swapFrom} onChange={e=>setSwapFrom(Number(e.target.value))}>{view.roster?.map(r=><option value={r.seat} key={r.seat}>{r.seat} · {tName(r.team)}</option>)}</select></label>
     <label>{L('入れ替え先','Swap with','いれかえさき')} <select value={swapTo} onChange={e=>setSwapTo(Number(e.target.value))}>{view.roster?.map(r=><option value={r.seat} key={r.seat}>{r.seat} · {tName(r.team)}</option>)}</select></label>
     <button type="button" disabled={pending||swapFrom===swapTo} onClick={()=>void call('swap-teams',{seat:swapFrom,other:swapTo})}>{L('班を入れ替える','Swap teams','はんを いれかえる')}</button>
    </div>}
    <ul className="island-classroom-roster">{view.roster?.map(r=><li key={r.seat} data-classroom-member={r.seat}>{L('参加者','Participant','さんかしゃ')} {r.seat} · {tName(r.team)}
     <button type="button" disabled={pending} onClick={()=>void call('enable',{seat:r.seat,enabled:!r.enabled})}>
      {r.enabled?L('参加を停止','Suspend','さんかを とめる'):L('参加を再開','Reinstate','さんかを さいかい')}</button>
    </li>)}</ul>
    <h3>{L('バックアップと履歴','Backups and history','バックアップと きろく')}</h3>
    <button type="button" data-classroom-backup disabled={pending||(view.backups?.length??0)>=4} onClick={()=>void call('backup')}>
     {L('現在の状態を保存','Save a backup','いまの じょうたいを ほぞん')}</button>
    <ul>{view.backups?.map(id=><li key={id}>#{id} {confirmRestore===id?<>
     <button type="button" data-classroom-restore-confirm disabled={pending} onClick={()=>{setConfirmRestore(null);void call('restore',{id});}}>{L('区画・課題・展示を復元','Restore plots, assignments and exhibits','くかく・かだい・てんじを もどす')}</button>
     <button type="button" onClick={()=>setConfirmRestore(null)}>{L('やめる','Cancel','やめる')}</button></>:<button type="button" data-classroom-restore={id} onClick={()=>setConfirmRestore(id)}>{L('復元…','Restore…','もとに もどす…')}</button>}</li>)}</ul>
    <button type="button" data-classroom-export disabled={pending} onClick={()=>void call('export-summary')}>{L('集計を保存','Save summary','まとめを ほぞん')}</button>
    {!archiveConfirm?<button type="button" data-classroom-archive onClick={()=>setArchiveConfirm(true)}>{L('クラス島を閉じる…','Archive class…','クラスじまを とじる…')}</button>:
     <div><p>{L('学習者のアクセスを終了し、教員だけが記録を確認できるようにします。','Learner access will end. Only the teacher can view this class afterward.','がくしゅうしゃの りようを おわります。')}</p>
      <button type="button" data-classroom-archive-confirm disabled={pending} onClick={()=>{setArchiveConfirm(false);void call('archive',{confirm:'ARCHIVE'});}}>{L('クラスを閉じる','Archive this class','クラスを とじる')}</button>
      <button type="button" onClick={()=>setArchiveConfirm(false)}>{L('やめる','Cancel','やめる')}</button></div>}
    <ol className="island-classroom-history" data-classroom-history>{view.events?.slice(-12).reverse().map(e=><li key={e.rev}>
     #{e.rev} · {e.seat===0?L('教員','Teacher','せんせい'):L('参加者 ','Participant ','さんかしゃ ')+e.seat} · {events[e.kind]?.[lang]??e.kind}
    </li>)}</ol>
   </div>}
  </>}
  {result&&<p role="status">{result==='stale'?L('先に別の更新が入りました。最新の状態を読み込みました。','Changes arrived first. The latest state is shown.','さきに べつの へんこうが はいりました。'):
   result==='storage'?L('保存できませんでした。変更は確定していません。','Could not save. No changes were committed.','ほぞんできず、へんこうは きまりませんでした。'):
   result==='denied'?L('クラスコードまたは権限を確認してください。','Check the class code or your access.','クラス コードか きょかを かくにんしてね。'):
   L('その操作はできませんでした。','That action could not be completed.','その そうさは できませんでした。')}</p>}
 </section>;
}
