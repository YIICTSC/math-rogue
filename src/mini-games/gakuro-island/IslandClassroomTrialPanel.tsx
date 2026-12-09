import React,{useState} from 'react';
import {
 CLASS_CAP,CLASS_TEAMS,CLASS_KITS,CLASS_EXHIBITS,CLASS_SUBJECTS,CLASS_INVITE,
 type ClassroomKit,type ClassroomSubject,type ClassroomExhibit,type ClassroomView,
} from './islandClassroomWire';
import './islandClassroomTrial.css';

type Reply={kind:string;classroom?:ClassroomView};
type Props={role:'teacher'|'learner';lang:0|1|2;request:(body:Record<string,unknown>)=>Promise<Reply>};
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
 'join-policy':['受付設定','Join policy','うけつけ'],
};
export function IslandClassroomTrialPanel({role,lang,request}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [view,setView]=useState<ClassroomView|null>(null),[code,setCode]=useState(''),[roomId,setRoomId]=useState('');
 const [pending,setPending]=useState(false),[result,setResult]=useState(''),[team,setTeam]=useState(0);
 const [tab,setTab]=useState<'plots'|'work'|'tools'>('plots');
 const [kit,setKit]=useState<ClassroomKit>('path'),[exhibit,setExhibit]=useState<ClassroomExhibit>('garden');
 const [subject,setSubject]=useState<ClassroomSubject>('math'),[target,setTarget]=useState('3'),[audience,setAudience]=useState('all');
 const [confirmRestore,setConfirmRestore]=useState<number|null>(null);
 const [swapFrom,setSwapFrom]=useState(1),[swapTo,setSwapTo]=useState(2);
 const activeTeam=view?.role==='learner'?(view.team??0):team;
 const editing=!!view&&(view.role==='teacher'||view.groups[activeTeam]?.edit);
 async function call(action:string,args:Record<string,unknown>={}){
  if(pending)return;setPending(true);setResult('');
  try{
   const r=await request({classroom:view?.id??roomId,rev:view?.rev,op:crypto.randomUUID(),action,...args});
   if(r.classroom){
    setView(r.classroom);setRoomId(r.classroom.id);
   }
   if(r.kind==='denied'&&action==='read')setView(null);
   if(r.kind!=='ok')setResult(r.kind);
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
  </div>:<>
   <div className="island-classroom-meta">{teacher&&<>
    <span>{L('クラスコード','Class code','クラス コード')}: <output data-classroom-code>{view.code}</output></span>
    <button type="button" disabled={pending} data-classroom-join-policy onClick={()=>void call('join-policy',{open:!view.joinOpen})}>
     {view.joinOpen?L('参加受付を閉じる','Close enrolment','うけつけを しめる'):L('参加受付を開く','Open enrolment','うけつけを ひらく')}</button>
   </>}<button type="button" disabled={pending} data-classroom-refresh onClick={()=>void call('read')}>{L('最新の表示','Refresh','さいしんに する')}</button></div>
   <nav aria-label={L('クラス島のメニュー','Class island menu','クラスじまの メニュー')}>
    <button type="button" data-classroom-tab="plots" aria-pressed={tab==='plots'} onClick={()=>setTab('plots')}>{L('班の区画','Team plots','はんの くかく')}</button>
    <button type="button" data-classroom-tab="work" aria-pressed={tab==='work'} onClick={()=>setTab('work')}>{L('課題・展示','Assignments and exhibits','かだい・てんじ')}</button>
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
    {teacher&&<form className="island-classroom-row" onSubmit={e=>{e.preventDefault();void call('assignment',{subject,team:audience==='all'?null:Number(audience),target:Number(target)});}}>
     <label>{L('教科','Subject','きょうか')} <select data-classroom-subject value={subject} onChange={e=>setSubject(e.target.value as ClassroomSubject)}>
      {CLASS_SUBJECTS.map(s=><option value={s} key={s}>{subjects[s][lang]}</option>)}
     </select></label>
     <label>{L('配信先','Audience','はいしんさき')} <select data-classroom-audience value={audience} onChange={e=>setAudience(e.target.value)}>
      <option value="all">{L('クラス全員','Everyone','クラスぜんいん')}</option>{view.groups.map((_,i)=><option value={i} key={i}>{tName(i)}</option>)}
     </select></label>
     <label>{L('目標数','Goal','もくひょう')} <input data-classroom-target type="number" min="1" max="20" value={target} onChange={e=>setTarget(e.target.value)}/></label>
     <button type="submit" disabled={pending} data-classroom-assign>{L('課題を配信','Send assignment','かだいを はいしん')}</button>
    </form>}
    {view.assignments.length?<ul>{view.assignments.map(a=><li key={a.id} data-classroom-assignment={a.id}>
     <b>{subjects[a.subject][lang]}</b> · {a.team===null?L('全員','Everyone','ぜんいん'):tName(a.team)} · {a.target}{L('問が目標',' questions','もんが もくひょう')}
     {teacher&&<button type="button" disabled={pending} onClick={()=>void call('delete-assignment',{id:a.id})}>{L('取り消す','Withdraw','とりけす')}</button>}
    </li>)}</ul>:<p>{L('まだ課題はありません。','No assignments yet.','まだ かだいは ありません。')}</p>}
    <h3>{L('成果展示','Class exhibit','せいか てんじ')}</h3>
    {editing&&<div className="island-classroom-row">
     <label>{tName(activeTeam)} <select data-classroom-exhibit value={exhibit} onChange={e=>setExhibit(e.target.value as ClassroomExhibit)}>
      {CLASS_EXHIBITS.map(x=><option value={x} key={x}>{displays[x][lang]}</option>)}
     </select></label><button type="button" disabled={pending} data-classroom-exhibit-submit onClick={()=>void call('exhibit',{team:activeTeam,item:exhibit})}>
      {L('展示に出す','Add to exhibit','てんじに だす')}</button></div>}
    <ul>{view.exhibits.map(a=><li key={a.team} data-classroom-exhibit-item={a.item}>{tName(a.team)} · {displays[a.item][lang]}</li>)}</ul>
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
