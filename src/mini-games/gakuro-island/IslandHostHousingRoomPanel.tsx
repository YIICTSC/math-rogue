import {lazy,Suspense,useEffect,useId,useState,useSyncExternalStore} from 'react';
import {IslandVisitCooperativeExercise} from './IslandVisitCooperativeExercise';
import {IslandVisitLiveWalkPanel} from './IslandVisitLiveWalkPanel';
import {IslandVisitGuestWalk,type IslandVisitGuestPoint} from './IslandVisitGuestWalk';
import {ISLAND_VISIT_IDLE,islandVisitTerrainPaths,VISIT_TERRAIN_COLORS,currentIslandVisitPanelSnapshot} from './islandVisitPanelState';
import {islandVisitPeerCode,type createIslandVisitPeerAdapter} from './islandVisitPeerTransport';
import './islandVisitPanel.css';
import './islandHostHousingRoomPanel.css';

const IslandHousingPreview3d=lazy(()=>import('./IslandHousingPreview3d'));

type Adapter=ReturnType<typeof createIslandVisitPeerAdapter>;
type Change=Parameters<Adapter['housing']['edit']>[0];
type Style=Extract<Change,{kind:'place'}>['style'];
type Props={lang:0|1|2;adapter:Adapter;mode?:'host'|'join'|'both';onClose?:()=>void;selectedPlot?:IslandVisitGuestPoint;housingUpdate?:number;housingStatus?:string};

export function IslandHostHousingRoomPanel({lang,adapter,mode='both',onClose,selectedPlot,housingUpdate,housingStatus}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const title=useId();
 const raw=useSyncExternalStore(adapter.subscribe,adapter.getSnapshot,()=>ISLAND_VISIT_IDLE);
 const live=useSyncExternalStore(adapter.live.subscribe,adapter.live.getSnapshot,()=>null);
 const liveMap=live?adapter.live.getMap():null;
 const [sharedWalk,setSharedWalk]=useState(false);
 const [clock,setClock]=useState(()=>Date.now());
 const [code,setCode]=useState(''),[confirm,setConfirm]=useState(false);
 const [point,setPoint]=useState<IslandVisitGuestPoint|null>(null),[style,setStyle]=useState<Style>('mint');
 const [walking,setWalking]=useState(false),[notice,setNotice]=useState(''),[deleteConfirm,setDeleteConfirm]=useState(false);
 const [hostPlots,setHostPlots]=useState<Awaited<ReturnType<Adapter['housing']['hostPlots']>>>([]);
 const state=currentIslandVisitPanelSnapshot(raw,clock);
 const phase=state.phase;
 useEffect(()=>{
  setClock(Date.now());
  if(!('expiresAt' in raw))return;
  let active=true;
  const id=window.setInterval(()=>{
   setClock(Date.now());
   if(raw.phase==='hosting')void adapter.housing.hostPlots().then(value=>{if(active)setHostPlots(value);}).catch(()=>{if(active)setHostPlots([]);});
  },500);
  return()=>{active=false;window.clearInterval(id);};
 },[adapter,raw]);
 useEffect(()=>{
  if(phase==='viewing')return;
  if(phase!=='hosting')setSharedWalk(false);
  setPoint(null);setWalking(false);setDeleteConfirm(false);setNotice('');
 },[phase]);
 const normalized=islandVisitPeerCode(code);
 const inactive=['idle','denied','ended','expired'].includes(phase);
 const housing=phase==='viewing'?adapter.housing.own():null;
 const target=selectedPlot??point;
 const map=phase==='viewing'?islandVisitTerrainPaths(state.map):null;
 const pickable=(p:IslandVisitGuestPoint|undefined|null)=>!!p&&!!map&&Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<map.map.width&&p.z<map.map.height&&['grass','sand'].includes(map.map.terrain[p.z*map.map.width+p.x]??'');
 const edit=(change:Change)=>{setDeleteConfirm(false);setNotice(adapter.housing.edit(change)?'sent':'unavailable');};
 const messages:Record<string,string>={
  saved:L('家を保存しました。','Home saved.','いえを ほぞんしたよ。'),
  same:L('家に変更はありません。','Home unchanged.','いえは そのまま。'),
  stale:L('島の状態が更新されました。配置を確認して、もう一度お試しください。','The island changed. Check the plot and retry.','しまが かわったよ。ばしょを たしかめてね。'),
  'invalid-site':L('ここには建てられません。','You cannot build on this plot.','ここには たてられないよ。'),
  'storage-error':L('家を保存できませんでした。','Could not save the home.','いえを ほぞん できなかったよ。'),
  'not-approved':L('ホストの承認が必要です。','Host approval is required.','ホストの きょかが いるよ。'),
  sent:L('ホストに保存を頼みました。','Save requested from the host.','ホストに ほぞんを たのんだよ。'),
  unavailable:L('いまは家を変更できません。','The home cannot be changed right now.','いまは いえを かえられないよ。'),
 };
 const connectIssue=phase==='denied'?adapter.getConnectIssue():null;
 const issueText=connectIssue==='signal'?L('通信を開始できませんでした。時間をおいて、もう一度お試しください。','Could not connect. Wait a moment and try again.','つうしんを はじめられませんでした。すこし まって もういちど ためしてね。'):
  connectIssue==='invite'?L('部屋が見つかりません。ホストから新しい招待コードを受け取ってください。','Room not found. Ask the host for a new invite.','へやが みつかりません。あたらしい しょうたいコードを もらってね。'):'';
 const statuses={idle:'',opening:L('部屋を作成中…','Creating room…','へやを つくっているよ…'),requesting:L('接続中…','Connecting…','つないでいるよ…'),waiting:L('ホストの承認待ち','Waiting for host approval','ホストの きょかを まっているよ'),hosting:'',viewing:'',paused:L('通信が中断しました。','Connection interrupted.','つうしんが とまったよ。'),ended:L('通信が終了しました。','Connection ended.','つうしんが おわったよ。'),denied:L('参加が承認されませんでした。','Request was not approved.','さんか できなかったよ。'),expired:L('招待の有効期限が切れました。','Invite expired.','しょうたいの きげんが きれたよ。')};
 return <section className="island-visit-body island-host-housing" aria-labelledby={title} data-island-housing-phase={phase} data-housing-update={housingUpdate}>
  <header><h2 id={title}>{L('島の共同生活','Shared island living','しまの きょうどう せいかつ')}</h2>{onClose&&<button type="button" onClick={()=>{adapter.clear();onClose();}}>{L('閉じる','Close','とじる')}</button>}</header>
  <p role="status">{issueText||statuses[phase]}</p>
  {inactive&&mode!=='join'&&<div>
   <label><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.currentTarget.checked)}/>{L('承認した参加者に、島の地形・家の外観・散策中の位置を共有します。','Share island terrain, homes and current walk positions with approved guests.','きょかした ひとと、しまの ちけい・いえ・いまの ばしょを きょうゆうするよ。')}</label>
   <button type="button" disabled={!confirm} data-island-housing-open="" onClick={()=>{setConfirm(false);adapter.open({confirmed:true});}}>{L('部屋を作る','Create room','へやを つくる')}</button>
  </div>}
  {inactive&&mode!=='host'&&<form onSubmit={e=>{e.preventDefault();if(normalized){adapter.request(normalized);setCode('');}}}>
   <label>{L('ホストの招待コード','Host invite code','ホストの しょうたい コード')} <input value={code} maxLength={32} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="H-…" onChange={e=>setCode(e.currentTarget.value)}/></label>
   <button type="submit" disabled={!normalized}>{L('参加を申し込む','Request to join','さんかを もうしこむ')}</button>
  </form>}
  {state.phase==='hosting'&&<div>
   <p>{L('招待コード','Invite code','しょうたい コード')} <code data-island-housing-invite="">H-{islandVisitPeerCode(state.code)}</code></p>
   <p>{L('保存された参加者の家','Saved guest homes','ほぞんされた いえ')}：{hostPlots.length}</p>
   <ul>{state.guests.map(guest=><li key={guest.seat}>{L('参加者','Guest','さんかしゃ')} {guest.seat} {guest.approved?L('承認済み','Approved','きょか ずみ'):L('承認待ち','Pending','きょかまち')}
   {' '}{guest.approved?<button type="button" onClick={()=>adapter.decide('revoke',guest.seat)}>{L('承認を取り消す','Revoke approval','きょかを とりけす')}</button>:<>
    <button type="button" onClick={()=>adapter.decide('approve',guest.seat)}>{L('承認','Approve','きょか')}</button>{' '}
    <button type="button" onClick={()=>adapter.decide('decline',guest.seat)}>{L('断る','Decline','ことわる')}</button>
   </>}</li>)}</ul>
  </div>}
  {(state.phase==='hosting'||state.phase==='viewing')&&live&&liveMap&&(
    sharedWalk?<IslandVisitLiveWalkPanel lang={lang} view={live} map={liveMap} move={adapter.live.move}
     onBack={p=>{if(p&&state.phase==='viewing')setPoint(p);setSharedWalk(false);}}/>:
    <button type="button" data-island-live-start="" onClick={()=>setSharedWalk(true)}>{L('いっしょに島を歩く','Walk the island together','いっしょに しまを あるく')}</button>)}
  {!sharedWalk&&adapter.cooperate&&(state.phase==='hosting'||state.phase==='viewing')&&
   <IslandVisitCooperativeExercise lang={lang} role={state.phase==='hosting'?'host':'guest'} exercise={state.cooperative} act={adapter.cooperate}/>}
  {state.phase==='viewing'&&!sharedWalk&&(walking?<IslandVisitGuestWalk lang={lang} approvedMap={state.map} startAt={point}
    checkpoints={state.cooperative?.type==='coop-progress'?state.cooperative.checkpoints:undefined}
    onObserve={adapter.cooperate?(checkpoint=>adapter.cooperate?.({type:'coop-observe',checkpoint})):undefined} onLeave={()=>adapter.clear()} onBackToMap={p=>{setPoint(p);setWalking(false);}}/>:<>
   {map&&<svg className="island-housing-map" viewBox={`0 0 ${map.map.width} ${map.map.height}`} tabIndex={0} aria-label={L('地形図を押すか矢印キーで場所を選ぶ','Select a plot using the map or arrow keys','ちずを おすか やじるしキーで ばしょを えらぶ')}
    onClick={e=>{const matrix=e.currentTarget.getScreenCTM();if(!matrix)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());if(p.x>=0&&p.y>=0&&p.x<map.map.width&&p.y<map.map.height)setPoint({x:Math.floor(p.x),z:Math.floor(p.y)});}}
    onKeyDown={e=>{const directions:Record<string,[number,number]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};const d=directions[e.key];if(!d)return;e.preventDefault();setPoint(p=>({x:Math.min(map.map.width-1,Math.max(0,(p?.x??Math.floor(map.map.width/2))+d[0])),z:Math.min(map.map.height-1,Math.max(0,(p?.z??Math.floor(map.map.height/2))+d[1]))}));}}>
    {Object.entries(map.paths).map(([tag,d])=><path key={tag} d={d} fill={VISIT_TERRAIN_COLORS[tag as keyof typeof VISIT_TERRAIN_COLORS]}/>)}
    {housing?.plots.map(p=><path key={p.x+','+p.z} d={`M${p.x} ${p.z+.48}l.5-.4.5.4v.48h-1z`} fill={p.style==='mint'?'#21c4a2':p.style==='navy'?'#173cb7':'#a55038'} stroke="#fff" strokeWidth=".13"/>)}
    {target&&<rect x={target.x+.04} y={target.z+.04} width=".92" height=".92" fill="none" stroke="#ffe86b" strokeWidth=".13"/>}
   </svg>}
   <button type="button" onClick={()=>setWalking(true)}>{L('島を散策する','Explore the island','しまを さんさくする')}</button>
   {housing?<div>
    {housing.own&&<Suspense fallback={null}><IslandHousingPreview3d style={housing.own.style} label={L('あなたの家の3D外観','3D view of your house','あなたの いえの 3Dみため')}/></Suspense>}
    <p>{housing.own?L('あなたの家があります。','Your home is here.','あなたの いえが あるよ。'):L('地図から家の場所を選ぼう。','Choose a home plot on the map.','ちずから いえの ばしょを えらぼう。')} {target&&(`(${target.x+1}, ${target.z+1})`)}</p>
    <label>{L('外観','Style','みため')} <select value={style} onChange={e=>setStyle(e.currentTarget.value as Style)}>
     <option value="mint">{L('ミント','Mint','ミント')}</option><option value="cedar">{L('木目','Cedar','きめ')}</option><option value="navy">{L('紺色','Navy','こんいろ')}</option></select></label>
    <button type="button" data-island-housing-place="" disabled={!target||!pickable(target)} onClick={()=>{if(target&&pickable(target))edit({kind:'place',x:target.x,z:target.z,style});}}>{L('この場所に家を置く','Place home here','ここに いえを おく')}</button>
    {housing.own&&(deleteConfirm?<p>{L('あなたの家を撤去しますか？','Remove your home?','あなたの いえを かたづける？')} <button type="button" onClick={()=>edit({kind:'remove'})}>{L('撤去する','Remove','かたづける')}</button> <button type="button" onClick={()=>setDeleteConfirm(false)}>{L('戻る','Go back','もどる')}</button></p>:<button type="button" onClick={()=>setDeleteConfirm(true)}>{L('家を撤去…','Remove home…','いえを かたづける…')}</button>)}
    <p role="status">{messages[housingStatus??notice]??''}</p>
   </div>:<p role="status">{messages[housingStatus??'']??L('住宅データを読み込み中、またはこの島では使えません。','Housing is loading or unavailable on this island.','いえを よんでいるか、この しまでは つかえないよ。')}</p>}
  </>)}
  {!inactive&&<button type="button" onClick={()=>adapter.clear()}>{state.phase==='hosting'?L('部屋を閉じる','Close room','へやを とじる'):L('接続を終了','End connection','つうしんを おわる')}</button>}
 </section>;
}
