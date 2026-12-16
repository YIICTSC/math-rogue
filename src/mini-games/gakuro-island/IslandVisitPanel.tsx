import {Users,Link2} from 'lucide-react';
import type {IslandVisitPreview} from './islandVisitPreview';
import {IslandVisitCottagesPanel} from './IslandVisitCottagesPanel';
import {IslandVisitCottagePersistence,type IslandVisitCottagePersistenceProps} from './IslandVisitCottagePersistence';
import {IslandVisitKitchen} from './IslandVisitKitchen';
import {IslandVisitFarmExercise} from './IslandVisitFarmExercise';
import {IslandVisitGiftPanel} from './IslandVisitGiftPanel';
import {IslandVisitPondExercise} from './IslandVisitPondExercise';
import {IslandVisitBuildExercise} from './IslandVisitBuildExercise';
import {IslandVisitTreasureExercise} from './IslandVisitTreasureExercise';
import {IslandVisitCooperativeExercise} from './IslandVisitCooperativeExercise';
import {IslandVisitGuestWalk,type IslandVisitGuestPoint} from './IslandVisitGuestWalk';
import {useEffect,useId,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react';
import {
 currentIslandVisitPanelSnapshot,ISLAND_VISIT_IDLE,islandVisitTerrainPaths,VISIT_TERRAIN_COLORS,
 type IslandVisitPanelAdapter,type IslandVisitPanelSnapshot,type VisitViewMap,
} from './islandVisitPanelState';
import type {IslandVisitHostScope} from './islandVisitPreview';
import {normalizeIslandVisitCode} from './islandVisitWire';
import './islandVisitPanel.css';

type Lang=0|1|2;
type HostDraft=Readonly<{
 opened?:()=>IslandVisitPreview|null;
 preview:(scope:IslandVisitHostScope)=>VisitViewMap|null;
 open:(preview:VisitViewMap,scope:IslandVisitHostScope,selected?:IslandVisitPanelAdapter)=>void;
 persistence?:Pick<IslandVisitCottagePersistenceProps,'island'|'layout'|'session'>;
}>;
type Actions=Pick<IslandVisitPanelAdapter,'open'|'request'|'decide'|'resume'|'clear'|'cooperate'|'treasure'|'building'|'pond'|'gift'|'farm'|'cook'>;
type VisitIntent='combined'|'host'|'guest';
type VisitSurface='board'|'title'|'picker';
type TransportKind='host'|'server';
type InviteFormat={read:(value:string)=>string|null;display:(value:string)=>string;maxLength:number;help:readonly [string,string,string]};
export type IslandVisitTransportChoices=Readonly<Record<TransportKind,{adapter?:IslandVisitPanelAdapter;invite:InviteFormat}>>;
const transportNames={host:['ホスト通信','Host connection','ホストつうしん'],server:['サーバー通信','Server connection','サーバーつうしん']} as const;
type VisitTransportPicker={choice:TransportKind;options:IslandVisitTransportChoices;select:(kind:TransportKind)=>void};
const noActions:Actions={open:()=>{},request:()=>{},decide:()=>{},resume:()=>{},clear:()=>{}};
function TerrainMap({map,lang,draft=false}:{map:VisitViewMap;lang:Lang;draft?:boolean}){
 const rendered=islandVisitTerrainPaths(map);
 const label=draft?['相手に見せる地形のプレビュー','Preview of the terrain guests will see','あいてに みせる ちけいの みほん'][lang]:['共有された地形だけの地図','Shared terrain-only map','ちけいだけの ちず'][lang];
 if(!rendered)return <p>{['地形を表示できません。','Terrain cannot be displayed.','ちけいを ひょうじ できないよ。'][lang]}</p>;
 const {paths,map:publicMap}=rendered;
 const terrainNames={
  grass:['草地','Grass','くさち'],sand:['砂地','Sand','すなち'],sea:['海','Sea','うみ'],river:['川','River','かわ'],
  bridge:['橋','Bridge','はし'],plaza:['広場','Plaza','ひろば'],path:['道','Path','みち'],
 } as const;
 return <figure data-island-visit-map={draft?undefined:''} data-island-visit-host-preview={draft?'':undefined}>
  <svg viewBox={`0 0 ${publicMap.width} ${publicMap.height}`} role="img" aria-label={label}>
   {Object.entries(paths).map(([tag,d])=><path key={tag} d={d} fill={VISIT_TERRAIN_COLORS[tag as keyof typeof VISIT_TERRAIN_COLORS]}/>)}
  </svg>
  <figcaption>{label} · {publicMap.width} × {publicMap.height}</figcaption>
  <ul className="island-visit-legend">
   {Object.entries(terrainNames).filter(([tag])=>Object.hasOwn(paths,tag)).map(([tag,names])=><li key={tag}>
    <span aria-hidden="true" style={{background:VISIT_TERRAIN_COLORS[tag as keyof typeof VISIT_TERRAIN_COLORS]}}/>{names[lang]}</li>)}
  </ul>
 </figure>;
}

/** View unit can render from synthetic snapshots without creating a session or contacting anything. */
export function IslandVisitPanelView({lang,snapshot,now,actions=noActions,hostDraft,cottages,cottagePersistence,intent='combined',hostingAvailable=true,onStartIsland,transportPicker}:{
 lang:Lang;snapshot:IslandVisitPanelSnapshot;now:number;actions?:Actions;hostDraft?:HostDraft;cottages?:React.ReactNode;cottagePersistence?:React.ReactNode;intent?:VisitIntent;hostingAvailable?:boolean;onStartIsland?:()=>void;transportPicker?:VisitTransportPicker;
}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const id=useId(),notice=useRef<HTMLParagraphElement>(null),[confirmed,setConfirmed]=useState(false),[typed,setTyped]=useState('');
 const [draft,setDraft]=useState<{scope:IslandVisitHostScope;map:VisitViewMap|null}|null>(null);
 const state=currentIslandVisitPanelSnapshot(snapshot,now),phase=state.phase;
 const [walking,setWalking]=useState(false);
 const walkButton=useRef<HTMLButtonElement>(null),returnToMapFocus=useRef(false);
 const walkPosition=useRef<IslandVisitGuestPoint|null>(null);
 useLayoutEffect(()=>{
  if(phase!=='viewing'){
   walkPosition.current=null;returnToMapFocus.current=false;setWalking(false);return;
  }
  if(!walking&&returnToMapFocus.current){
   returnToMapFocus.current=false;
   walkButton.current?.focus();
  }
 },[phase,walking]);
 const invite=transportPicker?.options[transportPicker.choice].invite;
 const code=invite?invite.read(typed):normalizeIslandVisitCode(typed);
 const scopeSelect=useRef<HTMLSelectElement>(null),restartHost=useRef(false),lastRole=useRef<'host'|'guest'|null>(null);
 const decisionFocus=useRef<{seat:number;kind:'approve'|'decline'|'revoke';source:HTMLButtonElement;previous:Element|null}|null>(null);
 const guests=state.phase==='hosting'?state.guests:[];
 const pending=guests.filter(guest=>!guest.approved).length;
 const decide=(kind:'approve'|'decline'|'revoke',seat:number,source:HTMLButtonElement)=>{
  decisionFocus.current={seat,kind,source,previous:document.activeElement};
  actions.decide(kind,seat);
 };
 useLayoutEffect(()=>{
  const live=notice.current,modal=live?.closest('dialog');
  const decision=decisionFocus.current;
  if(state.phase==='hosting'||state.phase==='opening')lastRole.current='host';
  else if(state.phase==='paused')lastRole.current=state.role;
  else if(state.phase==='waiting'||state.phase==='viewing'||state.phase==='requesting')lastRole.current='guest';
  else if(state.phase==='idle')lastRole.current=null;
  if(phase!=='hosting')decisionFocus.current=null;
  if(phase==='idle'&&restartHost.current){
   restartHost.current=false;
   if(modal?.open&&scopeSelect.current){scopeSelect.current.focus();return;}
  }
  if(modal?.open&&phase==='hosting'&&decision){
   const changed=guests.find(guest=>guest.seat===decision.seat);
   const active=document.activeElement;
   const stillOnDecision=active===decision.source||active===decision.previous||!modal.contains(active);
   if(!stillOnDecision)decisionFocus.current=null;
   else if(decision.kind==='approve'?changed?.approved||!changed:!changed){
    decisionFocus.current=null;
    const waiting=guests.filter(guest=>guest.seat!==decision.seat&&!guest.approved&&guest.connected);
    const next=waiting.find(guest=>guest.seat>decision.seat)??waiting[0];
    const row=next&&modal.querySelector<HTMLElement>(`[data-island-visit-waiting-seat="${next.seat}"]`);
    // Focus the row instead of arming another decision on a repeated Enter/Space.
    (row||live)?.focus();
    return;
   }
  }
  if(modal?.open&&!modal.contains(document.activeElement))live?.focus({preventScroll:true});
 });
 const statuses={
  idle:intent==='host'?L('招待する前に、相手に見せる範囲を選びます。','Choose what visitors can see before inviting them.','しょうたいする まえに、みせる はんいを えらぼう。')
   :intent==='guest'?L('相手から受け取った招待番号を入力してください。','Enter the code you received from the host.','もらった しょうたいばんごうを いれてね。')
   :L('招待を用意するか、招待番号で申し込みます。','Open an invitation or request a visit with a code.','しょうたいを つくるか、ばんごうで もうしこもう。'),
  opening:L('招待を準備しています。','Preparing the invitation.','しょうたいを じゅんび しています。'),
  requesting:L('見学を申し込んでいます。','Requesting a visit.','けんがくを もうしこんで います。'),
  hosting:L('招待中です。承認した人だけが見学できます。','Invitation open. Only guests you approve can view.','しょうたいちゅう。ゆるした ひとだけが みられるよ。'),
  waiting:L('島の人が承認するまで地形は表示されません。','Terrain stays hidden until the host approves.','しまの ひとが ゆるすまで、ちけいは みえないよ。'),
  viewing:L('見学中です。地形の変更はできません。','Viewing only. You cannot edit the terrain.','けんがくちゅう。ちけいは かえられないよ。'),
  paused:state.phase==='paused'&&state.reconnect==='connecting'
   ?L('再接続しています。地形はまだ表示しません。','Reconnecting. Terrain is still hidden.','つなぎなおして います。まだ ちけいは みえないよ。')
   :state.phase==='paused'&&state.reconnect==='retry'
   ?L('まだ接続できませんでした。地形を隠したまま、再接続をもう一度試せます。','Could not reconnect yet. Terrain stays hidden. You can try again.','まだ つながらなかったよ。ちけいは かくしたまま、もういちど つなげるよ。')
   :L('接続が止まったため地形を非表示にしました。','Connection paused. Terrain is hidden.','せつぞくが とまったので、ちけいは みえないよ。'),
  denied:L('見学は許可されませんでした。','The visit was not approved.','けんがくは ゆるされなかったよ。'),
  ended:L('招待・見学は終了しました。','The invitation or visit has ended.','しょうたい・けんがくは おわったよ。'),
  expired:L('有効時間が過ぎ、見学は終了しました。','The visit expired.','じかんが すぎて、けんがくは おわったよ。'),
 };
 const reset=()=>{
  restartHost.current=Boolean(hostDraft&&(phase==='hosting'||state.phase==='paused'&&state.role==='host'||phase==='expired'&&lastRole.current==='host'));
  setConfirmed(false);setTyped('');setDraft(null);actions.clear();};
 const cookActive=(phase==='viewing'||phase==='hosting')&&!!state.cook&&state.cook.type!=='cook-status';
 const farmActive=(phase==='viewing'||phase==='hosting')&&!!state.farm&&state.farm.type!=='farm-status';
 const pondActive=(phase==='viewing'||phase==='hosting')&&!!state.pond&&state.pond.type!=='pond-status';
 const buildingActive=(phase==='viewing'||phase==='hosting')&&!!state.building&&state.building.type!=='build-status';
 const treasureActive=(phase==='viewing'||phase==='hosting')&&!!state.treasure&&state.treasure.type!=='treasure-status';
 const observationActive=(phase==='viewing'||phase==='hosting')&&(state.cooperative?.type==='coop-progress'||
   state.cooperative?.type==='coop-status'&&state.cooperative.status==='offered');
 const guestPondLayout=phase==='viewing'&&state.pond?.type==='pond-board'?'board':
  phase==='viewing'&&state.pond?.type==='pond-offer'?'offer':undefined;
 const compactCoopWalk=phase==='viewing'&&walking&&state.cooperative?.type==='coop-progress';
 return <div className="island-visit-body" data-island-visit-phase={phase} data-island-visit-coop-walking={compactCoopWalk||undefined} data-island-visit-pond-layout={guestPondLayout}>
  <p id={id+'-privacy'} data-island-visit-overview-note>{L('見せるのは地形だけです。名前、課題、持ち物、島の保存データは共有しません。','Only terrain is shared. Names, assignments, belongings and island saves are not shared.','みせるのは ちけいだけ。なまえ、かだい、もちもの、しまの ほぞんデータは みせないよ。')}</p>
  <p ref={notice} tabIndex={-1} data-island-visit-overview-note role="status" aria-live="polite" aria-atomic="true">{statuses[phase]}{phase==='hosting'&&
   <> {L(`承認待ち：${pending}人。承認済み：${guests.length-pending}人。`,`Pending requests: ${pending}. Approved guests: ${guests.length-pending}.`,`まっている ひと：${pending}にん。ゆるした ひと：${guests.length-pending}にん。`)}</>}</p>
  {'expiresAt' in state&&<p data-island-visit-overview-note>{L('招待の残り時間','Invitation time left','しょうたいの のこりじかん')}: {Math.ceil((state.expiresAt-now)/1000)} {L('秒','s','びょう')}</p>}
  {transportPicker&&<fieldset className="island-visit-transports" data-island-visit-transports disabled={phase!=='idle'}>
   <legend>{L('通信方式','Connection type','つうしんの しかた')}</legend>
   {(['host','server'] as const).map(kind=>{
    const available=Boolean(transportPicker.options[kind].adapter);
    const hint=!available?(kind==='server'?L('専用サーバーが利用できません','Dedicated server unavailable','せんようサーバーは つかえません'):L('ホスト接続を利用できません','Host connection unavailable','ホストつうしんは つかえません')):
     kind==='host'?L('少人数向け。部屋を作った人は画面を開いたままにします。','For small groups. The host keeps this screen open.','すくない にんずうむけ。へやを つくった ひとは がめんを ひらいたまま。'):
     L('専用サーバーを通して接続します。','Connect through the dedicated server.','せんようサーバーで つなぎます。');
    return <label key={kind} data-island-transport={kind} data-available={String(available)}>
     <input type="radio" name={id+'-transport'} value={kind} checked={kind===transportPicker.choice} disabled={!available}
      aria-describedby={id+'-'+kind+'-hint'} onChange={()=>{setTyped('');setDraft(null);setConfirmed(false);transportPicker.select(kind);}}/>
     <span><b>{transportNames[kind][lang]}</b><small id={id+'-'+kind+'-hint'}>{hint}</small></span>
    </label>;
   })}
  </fieldset>}
  {phase==='idle'&&<>
   {intent!=='guest'&&!hostingAvailable&&<div data-island-online-no-save>
    <p>{L('部屋を作るには、先に自分の島を作ってください。招待への参加は、島がなくてもできます。','Set up your own island before hosting. You can join an invitation without an island.','へやを つくるには、さきに じぶんの しまを つくってね。しまが なくても さんかは できるよ。')}</p>
    {onStartIsland&&<button type="button" onClick={onStartIsland}>{L('島づくりへ進む','Set up my island','しまづくりへ')}</button>}
   </div>}
   {intent!=='guest'&&hostingAvailable&&<fieldset aria-describedby={id+'-privacy'}>
    <legend>{L('自分の島に招待する','Invite someone to your island','じぶんの しまに しょうたいする')}</legend>
    {hostDraft&&<>
     <label htmlFor={id+'-scope'}>{L('見学できる範囲','Terrain to share','けんがく できる はんい')}</label>
     <select data-island-visit-focus-host ref={scopeSelect} id={id+'-scope'} value={draft?.scope??''} onChange={e=>{
      const scope=e.currentTarget.value;
      setConfirmed(false);
      setDraft(scope==='near'||scope==='around'||scope==='whole'?{scope,map:hostDraft.preview(scope)}:null);
     }}>
      <option value="">{L('範囲を選んでください','Choose an area','はんいを えらんでね')}</option>
      <option value="near">{L('近くの地形だけ（最大7×7）','Nearby terrain (up to 7 × 7)','ちかくの ちけい（さいだい 7×7）')}</option>
      <option value="around">{L('周辺の地形だけ（最大13×13）','Surrounding terrain (up to 13 × 13)','まわりの ちけい（さいだい 13×13）')}</option>
      <option value="whole">{L('島全体の地形','Whole island terrain','しま ぜんたいの ちけい')}</option>
     </select>
     {draft?.map?<TerrainMap map={draft.map} lang={lang} draft/>:draft?<p role="alert">{L('この範囲の地形を用意できません。','This area cannot be prepared.','この はんいは じゅんび できないよ。')}</p>:null}
    </>}
    <label className="island-visit-check"><input type="checkbox" checked={confirmed} disabled={Boolean(hostDraft&&!draft?.map)} onChange={e=>setConfirmed(e.currentTarget.checked)}/>
     {L('承認した相手にだけ、ここで確認した地形を見せることに同意します。','I agree to show this terrain only to guests I approve.','ゆるした ひとだけに、たしかめた ちけいを みせることに さんせいします。')}</label>
    <button type="button" disabled={!confirmed||Boolean(hostDraft&&!draft?.map)} onClick={()=>{
     if(!confirmed||(hostDraft&&!draft?.map))return;
     setConfirmed(false);setTyped('');
     if(hostDraft&&draft?.map){hostDraft.open(draft.map,draft.scope);setDraft(null);}
     else actions.open({confirmed:true});
    }}>{L('招待を開く','Open invitation','しょうたいを ひらく')}</button>
   </fieldset>}
   {intent!=='host'&&<form onSubmit={e=>{e.preventDefault();if(code){setTyped('');setConfirmed(false);setDraft(null);actions.request(code);}}}>
    <label htmlFor={id+'-code'}>{L('招待番号','Invitation code','しょうたいばんごう')}</label>
    <input data-island-visit-focus-guest id={id+'-code'} value={typed} maxLength={invite?.maxLength??16} onChange={e=>setTyped(e.currentTarget.value)} autoComplete="off"
     autoCapitalize="characters" spellCheck={false} aria-describedby={id+'-code-help'}/>
    <small id={id+'-code-help'}>{invite?.help[lang]??L('半角の 0–9・A–F を16文字','16 characters, using 0–9 and A–F','0〜9 と A〜F を 16もじ')}</small>
    <button type="submit" disabled={!code}>{L('見学を申し込む','Request a visit','けんがくを もうしこむ')}</button>
   </form>}
  </>}
  {phase==='hosting'&&<>
   <p><strong>{L('招待番号','Invitation code','しょうたいばんごう')}:</strong>{' '}
    <code className="island-visit-code">{invite?.display(state.code)??state.code}</code></p>
   <p>{L('番号は見学してほしい人にだけ教えてください。','Give the code only to the people you want to invite.','きてほしい ひとにだけ、ばんごうを おしえてね。')}</p>
   <ul className="island-visit-guests">{state.guests.map(({seat,approved,connected})=>{
    const guest=L(`見学者 ${seat}`,`Guest ${seat}`,`けんがく ${seat}ばん`);
    return <li key={seat} tabIndex={approved?undefined:-1} data-island-visit-waiting-seat={approved?undefined:seat} aria-labelledby={id+'-guest-'+seat}><span id={id+'-guest-'+seat}>{guest} · {approved?connected?L('見学中','Viewing','けんがくちゅう'):L('一時停止','Paused','おやすみちゅう'):L('承認待ち','Waiting','まっています')}</span>
     {approved?<button type="button" onClick={e=>decide('revoke',seat,e.currentTarget)}
      aria-label={L(`${guest}の許可を取り消す`,`Revoke access for ${guest}`,`${guest}の ゆるしを とりけす`)}>{L('許可を取消','Revoke access','ゆるしを とりけす')}</button>:<>
      <button type="button" disabled={!connected} onClick={e=>decide('approve',seat,e.currentTarget)}
       aria-label={L(`${guest}を承認`,`Approve ${guest}`,`${guest}を ゆるす`)}>{L('承認','Approve','ゆるす')}</button>
      <button type="button" onClick={e=>decide('decline',seat,e.currentTarget)}
       aria-label={L(`${guest}の申請を断る`,`Decline ${guest}`,`${guest}を ことわる`)}>{L('断る','Decline','ことわる')}</button>
     </>}
    </li>;
   })}</ul>
   <button type="button" onClick={reset}>{L('招待を終了','End invitation','しょうたいを おわる')}</button>
  </>}
  {actions.cook&&(phase==='hosting'||phase==='viewing')&&!farmActive&&!observationActive&&!treasureActive&&!buildingActive&&!pondActive&&!walking&&
   <IslandVisitKitchen lang={lang} role={phase==='hosting'?'host':'guest'} game={state.cook} act={actions.cook}/>}
  {actions.farm&&(phase==='hosting'||phase==='viewing')&&!cookActive&&!observationActive&&!treasureActive&&!buildingActive&&!pondActive&&!walking&&
   <IslandVisitFarmExercise lang={lang} role={phase==='hosting'?'host':'guest'} game={state.farm} act={actions.farm}/>}
  {actions.gift&&(phase==='hosting'||phase==='viewing')&&!cookActive&&state.gift&&!farmActive&&!observationActive&&!treasureActive&&!buildingActive&&!pondActive&&!walking&&
   <IslandVisitGiftPanel lang={lang} state={state.gift} send={actions.gift}/>}
  {actions.pond&&(phase==='hosting'||phase==='viewing')&&!cookActive&&!farmActive&&!observationActive&&!treasureActive&&!buildingActive&&
   <IslandVisitPondExercise lang={lang} role={phase==='hosting'?'host':'guest'} game={state.pond} act={actions.pond}/>}
  {actions.building&&(phase==='hosting'||phase==='viewing')&&!cookActive&&!farmActive&&!observationActive&&!treasureActive&&!pondActive&&
   <IslandVisitBuildExercise key={state.building&&'round' in state.building?state.building.round:'no-building'}
    lang={lang} role={phase==='hosting'?'host':'guest'} game={state.building} act={actions.building}/>}
  {actions.treasure&&(phase==='hosting'||phase==='viewing')&&!cookActive&&!farmActive&&!buildingActive&&!pondActive&&state.cooperative?.type!=='coop-progress'&&
   <IslandVisitTreasureExercise key={state.treasure&&'round' in state.treasure?state.treasure.round:'no-treasure'}
    lang={lang} role={phase==='hosting'?'host':'guest'} game={state.treasure} map={phase==='viewing'?state.map:undefined} act={actions.treasure}/>}
  {phase==='viewing'&&(walking?<IslandVisitGuestWalk lang={lang} approvedMap={state.map} startAt={walkPosition.current} onLeave={reset}
   checkpoints={state.cooperative?.type==='coop-progress'?state.cooperative.checkpoints:undefined}
   onObserve={actions.cooperate?(checkpoint=>actions.cooperate?.({type:'coop-observe',checkpoint})):undefined}
   onBackToMap={point=>{walkPosition.current=point;returnToMapFocus.current=true;setWalking(false);}}/>:<>
   <TerrainMap map={state.map} lang={lang}/>
   <button type="button" data-island-visit-start-walk ref={walkButton} onClick={()=>setWalking(true)}>{L('地形を散策する','Walk around the terrain','ちけいを さんさくする')}</button>
  </>)}
  {actions.cooperate&&(phase==='hosting'||phase==='viewing')&&!cookActive&&!farmActive&&!buildingActive&&!treasureActive&&!pondActive&&
   <IslandVisitCooperativeExercise lang={lang} role={phase==='hosting'?'host':'guest'} exercise={state.cooperative} act={actions.cooperate}/>}
  {!walking&&cottages}
  {!walking&&cottagePersistence}
  {phase==='paused'&&state.canResume&&<button type="button" onClick={actions.resume}>{L('この画面で再接続','Reconnect in this tab','この がめんで つなぎなおす')}</button>}
  {(phase==='viewing'&&!walking||phase==='waiting'||phase==='paused'||phase==='requesting'||phase==='opening')&&<button type="button" onClick={reset}>
   {phase==='viewing'||phase==='waiting'||phase==='paused'&&state.role==='guest'?L('見学をやめる','Leave visit','けんがくを やめる')
    :phase==='paused'?L('招待を終了','End invitation','しょうたいを おわる'):L('取り消す','Cancel','とりけす')}</button>}
  {(phase==='ended'||phase==='denied'||phase==='expired')&&<button type="button" onClick={reset}>{L('最初に戻る','Start over','さいしょに もどる')}</button>}
 </div>;
}

const timeNow=()=>Date.now();
function ConnectedIslandVisitPanel({lang,adapter,now,onClose,hostDraft,publicVisit,intent,surface,hostingAvailable,onStartIsland,transportPicker}:{intent:VisitIntent;surface:VisitSurface;hostingAvailable:boolean;onStartIsland?:()=>void;transportPicker?:VisitTransportPicker;lang:Lang;publicVisit:boolean;adapter:IslandVisitPanelAdapter;now:()=>number;onClose:()=>void;hostDraft?:(HostDraft&{opened?:()=>IslandVisitPreview|null})}){
 const dialog=useRef<HTMLDialogElement>(null),heading=useId();
 const snapshot=useSyncExternalStore(adapter.subscribe,adapter.getSnapshot,()=>ISLAND_VISIT_IDLE);
 const [clock,refresh]=useState(now);
 useLayoutEffect(()=>{
  const el=dialog.current;if(!el)return;
  if(!el.open)el.showModal();
  const control=el.querySelector<HTMLElement>(intent==='guest'?'[data-island-visit-focus-guest]':intent==='host'?'[data-island-visit-focus-host]':'[data-island-visit-exit]');
  control?.focus({preventScroll:true});
  return()=>{if(el.open)el.close();};
 },[intent]);
 useEffect(()=>{
  if(!('expiresAt' in snapshot)||!Number.isSafeInteger(snapshot.expiresAt))return;
  const tick=()=>refresh(now());
  const id=setInterval(tick,1000);
  const deadline=setTimeout(tick,Math.max(0,snapshot.expiresAt-now()));
  return()=>{clearInterval(id);clearTimeout(deadline);};
 },[snapshot,now]);
 // Clear locally at the same deadline as the service, even if the expiry packet is lost.
 const expired=currentIslandVisitPanelSnapshot(snapshot,Math.max(clock,now())).phase==='expired'&&'expiresAt' in snapshot;
 const [locallyExpired,setLocallyExpired]=useState(false);
 useEffect(()=>{if(expired){setLocallyExpired(true);adapter.clear();}},[adapter,expired]);
 const close=()=>{adapter.clear();onClose();};
 const labels=intent==='guest'?['招待に参加する','Join an invitation','しょうたいに さんかする']:
  intent==='host'?['オンラインの部屋を作る','Create an online room','オンラインの へやを つくる']:
  publicVisit?['島の見学','Island visit','しまの けんがく']:['島の見学（開発試験）','Island visit (development trial)','しまの けんがく（おためし）'];
 const back=surface==='board'?['掲示板に戻る','Back to bulletin board','けいじばんに もどる']:
  surface==='title'?['タイトルへ戻る','Back to Island title','タイトルへ もどる']:['問題選択へ戻る','Back to subject selection','もんだいえらびへ もどる'];
 return <dialog ref={dialog} aria-labelledby={heading} className="island-visit-dialog" data-island-visit-panel
  onCancel={e=>{e.preventDefault();e.stopPropagation();close();}}
  onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();if(!e.repeat)close();}}}>
  <header><h3 id={heading}>{labels[lang]}</h3>
   <button type="button" data-island-visit-exit autoFocus onClick={close} aria-label={back[lang]}>
    <span data-island-visit-full-exit aria-hidden="true">{back[lang]}</span>
    <span data-island-visit-compact-exit aria-hidden="true">{surface==='board'?['‹ 掲示板','‹ Board','‹ けいじばん'][lang]:['‹ 戻る','‹ Back','‹ もどる'][lang]}</span>
   </button>
  </header>
  <IslandVisitPanelView lang={lang} hostDraft={intent==='guest'||!hostDraft?undefined:{...hostDraft,open:(preview,scope)=>hostDraft.open(preview,scope,adapter)}} snapshot={locallyExpired?{phase:'expired'}:snapshot} now={Math.max(clock,now())}
   intent={intent} transportPicker={transportPicker} hostingAvailable={hostingAvailable} onStartIsland={onStartIsland?()=>{close();onStartIsland();}:undefined}
   actions={{...adapter,clear:()=>{setLocallyExpired(false);adapter.clear();}}}
   cottages={!locallyExpired&&!expired&&adapter.cottages&&(snapshot.phase==='hosting'||snapshot.phase==='viewing')&&snapshot.cottages&&
    (snapshot.phase==='hosting'?hostDraft?.opened?.():snapshot.map)&&
    <IslandVisitCottagesPanel lang={lang} map={(snapshot.phase==='hosting'?hostDraft?.opened?.():snapshot.map)!}
     state={snapshot.cottages} command={adapter.cottages}/>}
   cottagePersistence={intent!=='guest'&&hostDraft?.persistence&&<IslandVisitCottagePersistence lang={lang} {...hostDraft.persistence} now={now}
   snapshot={locallyExpired?{phase:'expired'}:snapshot} fresh={adapter.getSnapshot}/>}/>
 </dialog>;
}

type EntryProps={lang:Lang;surface?:VisitSurface;hostingAvailable?:boolean;onStartIsland?:()=>void;publicVisit?:boolean;
 enabled?:boolean;adapter?:IslandVisitPanelAdapter;transports?:IslandVisitTransportChoices;now?:()=>number;hostDraft?:HostDraft};

/** Share the invitation adapter across role-specific launch buttons and the combined bulletin-board entry. */
export function IslandVisitPanel({lang,enabled,adapter,now=timeNow,hostDraft,publicVisit=false,surface='board',hostingAvailable=true,onStartIsland,transports}:EntryProps){
 if(!(import.meta.env.DEV||publicVisit&&import.meta.env.VITE_ISLAND_VISIT_PUBLIC==='1'||transports&&import.meta.env.VITE_ISLAND_VISIT_PEER==='1')||enabled!==true||
  (!adapter&&!transports?.host.adapter&&!transports?.server.adapter))return null;
 return <IslandVisitPanelEntry lang={lang} adapter={adapter} now={now} hostDraft={hostDraft} publicVisit={publicVisit}
  surface={surface} hostingAvailable={hostingAvailable} onStartIsland={onStartIsland} transports={transports}/>;
}
function IslandVisitPanelEntry({lang,adapter,now,hostDraft,publicVisit,surface,hostingAvailable,onStartIsland,transports}:
 Required<Pick<EntryProps,'lang'|'now'|'surface'|'publicVisit'|'hostingAvailable'>>&Pick<EntryProps,'hostDraft'|'onStartIsland'|'adapter'|'transports'>){
 const [open,setOpen]=useState<VisitIntent|null>(null),opener=useRef<HTMLButtonElement|null>(null);
 const [selected,choose]=useState<TransportKind|null>(null);
 const choice=selected??(transports?.host.adapter?'host':'server');
 const active=transports?transports[choice].adapter:adapter;
 useEffect(()=>()=>active?.clear(),[active]);
 const launch=(intent:VisitIntent,button:HTMLButtonElement)=>{opener.current=button;if(transports)choose(choice);setOpen(intent);};
 const returnFocus=()=>{
  setOpen(null);const button=opener.current;
  requestAnimationFrame(()=>{if(button?.isConnected)button.focus({preventScroll:true});});
 };
 return <>
  {surface==='board'?<button type="button" className="island-visit-entry" aria-haspopup="dialog" data-island-visit-entry onClick={e=>launch('combined',e.currentTarget)}>
   {(publicVisit?['友だちと島を見学','Visit an island with friends','ともだちと しまを けんがく']:['島の見学を試す','Try an island visit','しまの けんがくを ためす'])[lang]}
  </button>:<div role="group" aria-label={['オンライン','Online','オンライン'][lang]} className="island-online-launch" data-island-online-launch={surface}>
   <span className="island-online-label">{['オンライン','Online','オンライン'][lang]}</span>
   <button type="button" aria-haspopup="dialog" data-island-online-create onClick={e=>launch('host',e.currentTarget)}>
    <Users aria-hidden="true" size={17}/>{['オンラインの部屋を作る','Create an online room','オンラインの へやを つくる'][lang]}
   </button>
   <button type="button" aria-haspopup="dialog" data-island-online-join onClick={e=>launch('guest',e.currentTarget)}>
    <Link2 aria-hidden="true" size={17}/>{['招待に参加する','Join an invitation','しょうたいに さんかする'][lang]}
   </button>
  </div>}
  {open&&active&&<ConnectedIslandVisitPanel key={choice} lang={lang} publicVisit={publicVisit} adapter={active}
   transportPicker={transports?{choice,options:transports,select:choose}:undefined} now={now} hostDraft={hostDraft}
   surface={surface} intent={open} hostingAvailable={hostingAvailable} onStartIsland={onStartIsland} onClose={returnFocus}/>}
 </>;
}
