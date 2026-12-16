import {useEffect,useRef,useState,type ComponentProps,type PointerEvent} from 'react';
import {GROUNDS,OBJECTS,type Island,type Point} from './islandCreativeStudioData';
import {normalizeWorkshopInvite,type Brush} from './islandCreativeStudioSession';
import {WorkshopPeer,type WorkshopView} from './islandCreativeStudioPeer';
import type {WorkshopMap} from './IslandCreativeStudio';

type Lang=0|1|2;
type Props={lang:Lang;island?:Island;canCopy:boolean;labels:(key:typeof GROUNDS[number]|typeof OBJECTS[number])=>string;
 onCopy:(island:Island,name:string)=>void;Map:React.ComponentType<ComponentProps<typeof WorkshopMap>>};

export default function IslandCreativeStudioCoedit({lang,island,canCopy,onCopy,labels,Map}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [view,setView]=useState<WorkshopView>(),[code,setCode]=useState(''),[hostPrompt,setHostPrompt]=useState(false);
 const [name,setName]=useState(''),[notice,setNotice]=useState('');
 const [cursor,setCursor]=useState<Point>({x:0,z:0}),[brush,setBrush]=useState<Brush>({layer:'ground',value:'path'});
 const connection=useRef<WorkshopPeer|null>(null);
 useEffect(()=>()=>connection.current?.close(false),[]);
 const running=view&&['connecting','waiting','approval','active'].includes(view.phase);
 const snap=view?.snapshot,guest=view?.role==='guest';
 const editable=view?.phase==='active'&&(!guest||snap?.access==='editor')&&!view.pending;
 const launch=(as:'host'|'guest')=>{
  connection.current?.close(false);setNotice('');setHostPrompt(false);setName('');setCursor({x:0,z:0});
  const client=new WorkshopPeer(setView);connection.current=client;
  if(as==='host'&&island)client.host(island);else if(as==='guest')client.join(code);
 };
 const copyCode=async()=>{
  if(!view?.code)return;
  try{await navigator.clipboard.writeText(view.code);setNotice(L('招待コードをコピーしました。','Invitation copied.','しょうたいを コピーしたよ。'));}
  catch{setNotice(L('下のコードを選択してコピーしてください。','Select and copy the code below.','コードを えらんで コピーしてね。'));}
 };
 const mapTap=(e:PointerEvent<HTMLCanvasElement>)=>{
  if(!snap||e.button!==0)return;
  const bounds=e.currentTarget.getBoundingClientRect(),n=snap.island.size;
  if(!bounds.width||!bounds.height)return;
  const axis=(v:number)=>Math.max(0,Math.min(n-1,Math.floor(v*n)));
  e.preventDefault();e.currentTarget.focus();
  const p={x:axis((e.clientX-bounds.left)/bounds.width),z:axis((e.clientY-bounds.top)/bounds.height)};
  setCursor(p);
  if(editable)connection.current?.edit({revision:snap.revision,point:p,brush});
 };
 const phaseText=view&&{
  connecting:L('接続中…','Connecting…','つないでいるよ…'),
  waiting:L('招待した相手を待っています。','Waiting for the invited person.','しょうたいした ひとを まっているよ。'),
  approval:guest?L('ホストの承認を待っています。','Waiting for the host to approve you.','ホストの かくにんを まっているよ。'):
   L('参加希望が1人届きました。コードを渡した相手か確認してください。','One person is requesting access. Confirm it is the person you invited.','ひとり きたよ。しょうたいした ひとか たしかめてね。'),
  active:L('共同制作中','Workshop connected','いっしょに つくっているよ。'),
  declined:L('ホストが参加を承認しませんでした。','The host did not approve this request.','ホストは さんかを みとめなかったよ。'),
  bumped:L('すでに参加者がいます。','This room already has a guest.','すでに さんかしゃが いるよ。'),
  closed:L('共同制作を終了しました。','Workshop session closed.','きょうどう せいさくを おえたよ。'),
  error:L('接続が切れました。もう一度招待から始めてください。','Connection unavailable. Start again from an invitation.','せつぞくが きれたよ。もういちど しょうたいしてね。'),
 }[view.phase];
 const outcome=view?.notice;
 return <section className="workshop-coedit" data-workshop-coedit-phase={view?.phase??'idle'} data-workshop-role={view?.role} data-workshop-access={snap?.access} data-workshop-revision={snap?.revision}>
  <h3>{L('招待で共同制作','Build together by invitation','しょうたいで いっしょに つくる')}</h3>
  <p>{L('ホスト1人と招待した相手1人。接続の承認後、選んだ島案だけを共有します。通常の島・コイン・持ち物には触れません。変更を残すには、それぞれ別コピーとして保存してください。',
     'One host and one invited guest. Only the selected island plan is shared after approval. Regular islands and their items/coins stay private. Save a separate copy to keep changes.',
     'ホストと しょうたいした ひとで つくるよ。えらんだ しまの あんだけを みせるよ。のこすには べつの しまに ほぞんしてね。')}</p>
  {!running&&<div className="workshop-buttons">
   <button data-workshop-host disabled={!island} onClick={()=>setHostPrompt(true)}>{L('招待を作る','Create invitation','しょうたいを つくる')}</button>
   <label>{L('招待コード','Invitation code','しょうたい コード')}<input data-workshop-join-code value={code} maxLength={30} autoComplete="off" spellCheck={false} onChange={e=>setCode(e.target.value)}/></label>
   <button data-workshop-join disabled={!normalizeWorkshopInvite(code)} onClick={()=>launch('guest')}>{L('参加を申し込む','Request to join','さんかを もうしこむ')}</button>
  </div>}
  {hostPrompt&&<div className="workshop-note">
   <p>{L('「'+island?.name+'」の見た目と島名を、承認した相手に送ります。招待コードは相手に直接渡してください。',
      'After approval, the invited person will receive the layout and name of “'+island?.name+'”. Give the code only to that person.',
      'えらんだ しまの なまえと かたちを しょうたいした ひとに おくるよ。')}</p>
   <div className="workshop-buttons"><button data-workshop-confirm-host disabled={!island} onClick={()=>launch('host')}>{L('この島で招待を開始','Start invitation for this island','この しまで しょうたい')}</button>
    <button onClick={()=>setHostPrompt(false)}>{L('キャンセル','Cancel','やめる')}</button></div>
  </div>}
  {view&&<p className="workshop-note" role="status">{phaseText}</p>}
  {outcome&&['stale','timeout','slow','denied','guest-left'].includes(outcome)&&<p role="status">{
   outcome==='stale'?L('相手の変更が先に入りました。最新の地図で場所を選び直してください。','Another change arrived first. Select a tile again on the latest plan.','あいての へんしゅうが さきだったよ。もういちど えらんでね。'):
   outcome==='guest-left'?L('参加者が退出しました。島案はこの画面に残っています。','The guest left. The draft remains here.','あいてが でたよ。あんは のこるよ。'):
   outcome==='denied'?L('ホストの編集許可が必要です。','This change needs editing permission from the host.','ホストの きょかが ひつようだよ。'):
   L('変更を確定できませんでした。最新の状態でお試しください。','The change was not confirmed. Try again on the latest plan.','へんこうを かくていできなかったよ。')}</p>}
  {notice&&<p role="status">{notice}</p>}
  {running&&view?.role==='host'&&view.code&&<div className="workshop-buttons">
   <label>{L('招待コード','Invitation code','しょうたい コード')}<input data-workshop-invite-code readOnly value={view.code} onFocus={e=>e.currentTarget.select()}/></label>
   <button onClick={()=>void copyCode()}>{L('コードをコピー','Copy code','コードを コピー')}</button>
  </div>}
  {view?.phase==='approval'&&!guest&&<div className="workshop-buttons">
   <button data-workshop-admit onClick={()=>connection.current?.admit(true)}>{L('閲覧で承認','Approve as viewer','みる きょか')}</button>
   <button data-workshop-reject onClick={()=>connection.current?.admit(false)}>{L('承認しない','Decline','きょか しない')}</button>
  </div>}
  {view?.phase==='active'&&!guest&&snap&&<div className="workshop-buttons">
   <label>{L('参加者の権限','Guest access','あいての きょか')}<select data-workshop-permission value={snap.access} onChange={e=>{
    if(e.target.value==='viewer'||e.target.value==='editor')connection.current?.grant(e.target.value);
   }}><option value="viewer">{L('閲覧のみ','View only','みるだけ')}</option><option value="editor">{L('編集できる','Can edit','へんしゅう OK')}</option></select></label>
  </div>}
  {snap&&(!guest||view?.phase==='active'||view?.phase==='error'||view?.phase==='closed')&&<div className="workshop-layout">
   <div className="workshop-board"><Map island={snap.island} cursor={cursor} onStart={mapTap} onKey={e=>{
    const d=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]} as Record<string,number[]>)[e.key];
    if(d){e.preventDefault();setCursor(p=>({x:Math.max(0,Math.min(snap.island.size-1,p.x+d[0])),z:Math.max(0,Math.min(snap.island.size-1,p.z+d[1]))}));}
    if(e.key==='Enter'||e.key===' '){e.preventDefault();if(editable)connection.current?.edit({revision:snap.revision,point:cursor,brush});}
   }}/><small>{snap.island.name} · {cursor.x+1}, {cursor.z+1} · v{snap.revision}</small></div>
   <aside className="workshop-tools">
    <p>{view?.pending?L('変更を確認中…','Waiting for confirmation…','へんこうを かくにんちゅう…'):
     editable?L('地形か物を選び、地図のマスを押して配置。','Pick terrain or an object, then select a tile.','ちけいか ものを えらび、ちずの マスを おしてね。'):
     L('地図は閲覧のみです。','You can view this plan.','ちずは みるだけ だよ。')}</p>
    <div className="workshop-buttons">
     <label>{L('地形','Terrain','ちけい')}<select data-workshop-live-ground value={brush.layer==='ground'?brush.value:''} disabled={!editable} onChange={e=>{
      const value=GROUNDS.find(v=>v===e.target.value);if(value)setBrush({layer:'ground',value});
     }}><option value="" disabled>—</option>{GROUNDS.map(v=><option key={v} value={v}>{labels(v)}</option>)}</select></label>
     <label>{L('建物・住人','Objects','たてもの・じゅうにん')}<select data-workshop-live-object value={brush.layer==='prop'?brush.value:''} disabled={!editable} onChange={e=>{
      const value=OBJECTS.find(v=>v===e.target.value);if(value)setBrush({layer:'prop',value});
     }}><option value="" disabled>—</option>{OBJECTS.map(v=><option key={v} value={v}>{labels(v)}</option>)}</select></label>
    </div>
    <label>{L('コピーの名前','Copy name','うつしの なまえ')}<input data-workshop-live-copy-name value={name} maxLength={28} onChange={e=>setName(e.target.value)}/></label>
    <button data-workshop-live-copy disabled={!canCopy||!name.trim()} onClick={()=>onCopy(snap.island,name)}>{L('別の島として残す','Keep as separate island','べつの しまに のこす')}</button>
   </aside>
  </div>}
  {running&&<div className="workshop-buttons"><button data-workshop-leave onClick={()=>connection.current?.close()}>{L('共同制作を終了','End my connection','きょうどうを おえる')}</button></div>}
 </section>;
}
