import React,{useEffect,useRef,useState} from 'react';
import {createIslandVisitPreview,type IslandVisitPreview} from './islandVisitPreview';
import {readIslandVisitWire,visitRecord,VISIT_CODE,VISIT_SESSION,VISIT_MAX_GUESTS,VISIT_TRIAL_MAX_GUESTS,readVisitTrialSize} from './islandVisitWire';
import type {IslandAvatar} from './islandHeroes';
import type {IslandWorld,Terrain} from './engine';
import {GARDEN_PROOF,nextGardenAction,readGardenView,type GardenView} from './islandSharedGarden';
import {canCookSupper,nextFishingAction,readSupperView,SUPPER_LIMIT,type SupperAction,type SupperView} from './islandSharedSupper';
import {readSurveyView,type SurveyAction,type SurveyView} from './islandSharedSurvey';
import {IslandSurveyPanel} from './IslandSurveyPanel';
import {readAlbumView,type AlbumFrame,type AlbumView} from './islandVisitAlbumState';
import {IslandVisitAlbum} from './IslandVisitAlbum';
import {readBuildView,type BuildKit,type BuildView} from './islandVisitBuildState';
import {IslandVisitBuild} from './IslandVisitBuild';
import {readExchangeView,type ExchangeView} from './islandExchangeWire';
import {IslandVisitExchange} from './IslandVisitExchange';
import {readPlazaPresence,type PlazaPresence} from './islandPlazaPresence';
import './islandVisitPanel.css';

const closedBuild=import.meta.env.MODE==='island-closed-trial';
const trial=import.meta.env.VITE_ISLAND_VISIT_TRIAL==='1'&&typeof location!=='undefined'&&location.protocol==='https:'
 &&(import.meta.env.DEV||closedBuild&&location.origin===import.meta.env.VITE_ISLAND_VISIT_TRIAL_ORIGIN);
const endpoint=trial?'wss://'+location.host+'/island-visit-trial':import.meta.env.DEV&&import.meta.env.VITE_ISLAND_VISIT_DEV==='1'
 ?String(import.meta.env.VITE_ISLAND_VISIT_DEV_ENDPOINT??''):'';
export const islandVisitDevAvailable=trial||/^ws:\/\/127\.0\.0\.1:\d{1,5}\/island-visit-dev$/.test(endpoint);
const credentialShape=/^[A-Za-z0-9_-]{43,440}\.[A-Za-z0-9_-]{43}$/;
type Status='idle'|'connecting'|'host'|'waiting'|'view'|'paused'|'offline'|'closed'|'denied';
type Session={role:'host'|'guest';code:string;token:string;expiresAt:number;maxPlayers:number};
type Seat={id:number;approved:boolean;connected:boolean;builder?:boolean};
type GiftView={count:number;recipients:number[];offers:{id:number;peer:number;incoming:boolean}[]};
function readGifts(value:unknown):GiftView|null{
 const d=visitRecord(value);
 const n=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=1000;
 if(!d||!n(d.count)||d.count>33||!Array.isArray(d.recipients)||d.recipients.length>VISIT_TRIAL_MAX_GUESTS||!d.recipients.every(n)
  ||!Array.isArray(d.offers)||d.offers.length>VISIT_TRIAL_MAX_GUESTS+1)return null;
 const offers:GiftView['offers']=[];
 for(const row of d.offers){const o=visitRecord(row);if(!o||!n(o.id)||!n(o.peer)||typeof o.incoming!=='boolean')return null;offers.push({id:o.id,peer:o.peer,incoming:o.incoming});}
 return {count:d.count,recipients:[...d.recipients],offers};
}

const recoveryKey=trial?'island-visit-trial:shared-garden':'island-visit-dev:shared-garden';
function readRecovery(){try{const v=sessionStorage.getItem(recoveryKey);return v&&GARDEN_PROOF.test(v)?v:null;}catch{return null;}}
const colors:Record<Terrain,string>={grass:'#7eb263',sand:'#e6cc86',sea:'#478ea7',river:'#64bbd6',bridge:'#ab754b',plaza:'#c5ab84',path:'#d7b282'};

export function IslandVisitPanel({world,lang,selfAvatar}:{world:Pick<IslandWorld,'width'|'height'|'tiles'>;lang:0|1|2;selfAvatar?:IslandAvatar}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [state,setState]=useState<Status>('idle'),[code,setCode]=useState(''),[approved,setApproved]=useState(false);
 const [session,setSession]=useState<Session|null>(null),[roster,setRoster]=useState<Seat[]>([]),[map,setMap]=useState<IslandVisitPreview|null>(null);
 const [credential,setCredential]=useState('');
 const usable=!trial||credentialShape.test(credential);
 const [cooperative,setCooperative]=useState(false),[recovery,setRecovery]=useState(readRecovery);
 const [garden,setGarden]=useState<GardenView|null>(null),[pending,setPending]=useState(false),[gardenResult,setGardenResult]=useState('');
 const [gifts,setGifts]=useState<GiftView|null>(null),[giftFailed,setGiftFailed]=useState(false);
 const [supper,setSupper]=useState<SupperView|null>(null),[supperPending,setSupperPending]=useState(false),[supperResult,setSupperResult]=useState('');
 const [survey,setSurvey]=useState<SurveyView|null>(null),[surveyPending,setSurveyPending]=useState(false),[surveyResult,setSurveyResult]=useState('');
 const [album,setAlbum]=useState<AlbumView|null>(null),[albumPending,setAlbumPending]=useState(false),[albumResult,setAlbumResult]=useState('');
 const geometry=useRef<IslandVisitPreview|null>(null);
 const [plaza,setPlaza]=useState<BuildView|null>(null),[builder,setBuilder]=useState(false);
 const [buildPending,setBuildPending]=useState(false),[buildResult,setBuildResult]=useState('');
 const [exchange,setExchange]=useState<ExchangeView|null>(null),[exchangePending,setExchangePending]=useState(false),[exchangeResult,setExchangeResult]=useState('');
 const [presence,setPresence]=useState<PlazaPresence|null>(null);
 const clearGarden=()=>{setGarden(null);setPending(false);setGardenResult('');setGifts(null);setGiftFailed(false);setSupper(null);setSupperPending(false);setSupperResult('');setSurvey(null);setSurveyPending(false);setSurveyResult('');setAlbum(null);setAlbumPending(false);setAlbumResult('');geometry.current=null;setPlaza(null);setBuilder(false);setBuildPending(false);setBuildResult('');setExchange(null);setExchangePending(false);setExchangeResult('');setPresence(null);};
 const sock=useRef<WebSocket|null>(null),key=useRef<Session|null>(null);
 const close=()=>{const s=sock.current;sock.current=null;s?.close();};
 useEffect(()=>()=>{const s=sock.current;sock.current=null;key.current=null;s?.close();},[]);
 function reset(status:Status){setState(status);setMap(null);setRoster([]);setSession(null);key.current=null;setApproved(false);clearGarden();}
 function connect(request:object){
  if(!islandVisitDevAvailable||!usable)return;
  close();setMap(null);setRoster([]);clearGarden();setState('connecting');
  const s=new WebSocket(endpoint);sock.current=s;
  let authenticated=!trial;
  const transmit=()=>s.send(JSON.stringify(request));
  s.onopen=()=>{if(sock.current!==s)return;if(trial)s.send(JSON.stringify({type:'authenticate',credential}));else transmit();};
  s.onmessage=e=>{
   if(sock.current!==s||typeof e.data!=='string')return;
   let d:Record<string,unknown>|null=null;try{d=visitRecord(JSON.parse(e.data));}catch{}
   if(!d)return;
   if(!authenticated){
    if(d.type==='authenticated'){authenticated=true;transmit();}
    else if(d.type==='denied'){setCredential('');reset('denied');close();}
    return;
   }
   if(d.type==='session'&&(d.role==='host'||d.role==='guest')&&typeof d.code==='string'&&VISIT_CODE.test(d.code)&&typeof d.token==='string'&&VISIT_SESSION.test(d.token)&&typeof d.expiresAt==='number'){
    const next={role:d.role,code:d.code,token:d.token,expiresAt:d.expiresAt,maxPlayers:trial?(readVisitTrialSize(d.maxPlayers)??4):4} as const;
    key.current=next;setSession(next);setState(d.role==='host'?'host':'waiting');
    if(d.role==='host'&&typeof d.recovery==='string'&&GARDEN_PROOF.test(d.recovery)){
     setRecovery(d.recovery);try{sessionStorage.setItem(recoveryKey,d.recovery);}catch{}
    }
   }
   if(d.type==='roster'&&key.current?.role==='host'&&Array.isArray(d.guests))setRoster(d.guests.filter((x):x is Seat=>!!x&&Number.isSafeInteger(x.id)&&typeof x.approved==='boolean'&&typeof x.connected==='boolean').slice(0,trial?VISIT_TRIAL_MAX_GUESTS:VISIT_MAX_GUESTS));
   if(d.type==='view'&&key.current?.role==='guest'){
    const next=readIslandVisitWire(d.map);geometry.current=next;setMap(next);setState(next?'view':'denied');
   }
   if((d.type==='waiting'||d.type==='paused')&&key.current?.role==='guest'){setMap(null);clearGarden();setState(d.type);}
   if(d.type==='garden'&&key.current){const next=readGardenView(d.board);if(next)setGarden(current=>!current||next.rev>=current.rev?next:current);}
   if(d.type==='supper'&&key.current){const next=readSupperView(d.board);if(next)setSupper(current=>!current||next.rev>=current.rev?next:current);}
   if(d.type==='supper-result'&&typeof d.result==='string'){setSupperPending(false);setSupperResult(d.result);}
   if(d.type==='survey'&&key.current){const next=readSurveyView(d.board);if(next)setSurvey(current=>!current||next.rev>=current.rev?next:current);}
   if(d.type==='survey-result'&&typeof d.result==='string'){setSurveyPending(false);setSurveyResult(d.result);}
   if(d.type==='album-map'&&key.current?.role==='host'){const next=readIslandVisitWire(d.map);geometry.current=next;setMap(next);}
   if(d.type==='album'&&key.current&&geometry.current){
    const next=readAlbumView(d.album,geometry.current);if(next)setAlbum(current=>!current||next.rev>=current.rev?next:current);
   }
   if(d.type==='album-result'&&typeof d.result==='string'){setAlbumPending(false);setAlbumResult(d.result);}
   if(d.type==='build-board'&&key.current&&typeof d.editable==='boolean'){
    const next=readBuildView(d.board);
    if(next){setPlaza(current=>!current||next.rev>current.rev?next:current);setBuilder(d.editable);}
   }
   if(d.type==='build-result'&&typeof d.result==='string'){setBuildPending(false);setBuildResult(d.result);}
   if(d.type==='exchange'&&key.current){
    const next=readExchangeView(d.exchange);if(next)setExchange(current=>!current||next.rev>=current.rev?next:current);
   }
   if(d.type==='exchange-result'&&typeof d.result==='string'){setExchangePending(false);setExchangeResult(d.result);}
   if(d.type==='plaza-presence'&&key.current){
    const next=readPlazaPresence(d.presence);if(next)setPresence(next);
   }
   if(d.type==='gifts'&&key.current)setGifts(readGifts(d.view));
   if(d.type==='gift-result'&&typeof d.ok==='boolean')setGiftFailed(!d.ok);
   if(d.type==='garden-result'&&typeof d.result==='string'){setPending(false);setGardenResult(d.result);}
   if(d.type==='closed'){reset('closed');close();}
   if(d.type==='denied'){reset('denied');close();}
  };
  s.onclose=()=>{if(sock.current===s){sock.current=null;setMap(null);setRoster([]);clearGarden();setState('offline');}};
 }
 const send=(data:object)=>{const s=sock.current;if(s?.readyState===WebSocket.OPEN)s.send(JSON.stringify(data));};
 const begin=()=>{
  if(!approved)return;const create=createIslandVisitPreview(world);
  if(create)connect({type:'open',confirmed:true,map:create,sharedGarden:cooperative});else reset('denied');
 };
 function actGarden(i:number){
  if(!garden||pending||!globalThis.crypto?.randomUUID)return;
  setPending(true);setGardenResult('');send({type:'garden-act',command:{id:crypto.randomUUID(),rev:garden.rev,plot:i,action:nextGardenAction(garden.plots[i])}});
 }
 function actSupper(action:SupperAction){
  if(!supper||supperPending||!globalThis.crypto?.randomUUID)return;
  setSupperPending(true);setSupperResult('');send({type:'supper-act',command:{id:crypto.randomUUID(),rev:supper.rev,action}});
 }
 function actSurvey(action:SurveyAction,spot?:number){
  if(!survey||surveyPending||!globalThis.crypto?.randomUUID)return;
  setSurveyPending(true);setSurveyResult('');send({type:'survey-act',command:{id:crypto.randomUUID(),rev:survey.rev,action,spot}});
 }
 function actAlbum(action:'take'|'remove',args:{frame:AlbumFrame}|{photo:number}){
  if(!album||albumPending||!globalThis.crypto?.randomUUID)return;
  setAlbumPending(true);setAlbumResult('');send({type:'album-act',command:{id:crypto.randomUUID(),rev:album.rev,action,...args}});
 }
 function actBuild(command:{action:'place';i:number;kit:BuildKit}|{action:'open'|'reopen'}){
  if(!plaza||!builder||buildPending||!globalThis.crypto?.randomUUID)return;
  setBuildPending(true);setBuildResult('');send({type:'build-act',command:{id:crypto.randomUUID(),rev:plaza.rev,...command}});
 }
 function actExchange(cmd:Parameters<React.ComponentProps<typeof IslandVisitExchange>['act']>[0]){
  if(!exchange||exchangePending||!globalThis.crypto?.randomUUID)return;
  setExchangePending(true);setExchangeResult('');send({type:'exchange-act',command:{op:crypto.randomUUID(),rev:exchange.rev,...cmd}});
 }
 const gift=(data:object)=>{if(globalThis.crypto?.randomUUID)send({...data,op:crypto.randomUUID()});};
 const player=(id:number)=>id===0?L('ホスト','Host','ホスト'):L('訪問者 '+id,'Guest '+id,'ほうもんしゃ '+id);
 const busy=Boolean(session)||state==='connecting';
 const normalized=code.trim().toUpperCase();
 return <details className="island-visit-dev" data-island-visit-dev>
  <summary>{trial?L('島への招待（接続テスト）','Island visits (closed trial)','しまへ しょうたい（せつぞくテスト）'):L('島への招待（開発版）','Island visits (development)','しまへ しょうたい（かいはつばん）')}</summary>
  <p>{L('許可した人だけが地形を見られます。名前、持ち物、学びの記録は共有しません。','Only approved guests can see the terrain. Names, items and learning records are not shared.','きょかした ひとだけが ちけいを みられます。なまえ、もちもの、まなびの きろくは わたしません。')}</p>
  {trial&&(!session||state==='offline')&&state!=='connecting'&&<label className="island-visit-credential">{L('接続テストの参加キー','Closed-trial access key','せつぞくテストの さんかキー')}
   <input data-visit-trial-credential type="password" value={credential} onChange={e=>setCredential(e.target.value.trim())}
    autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={484}/>
  </label>}
  {!busy&&<><label className="island-visit-consent"><input data-visit-consent type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>{L('地形だけの見学を許可する','Allow a terrain-only visit','ちけいだけの けんがくを ゆるす')}</label>
   <button type="button" data-visit-open disabled={!approved||!usable} onClick={begin}>{L('招待コードを作る','Create invite code','しょうたいコードを つくる')}</button>
   <label className="island-visit-consent"><input data-visit-garden-opt type="checkbox" disabled={!approved} checked={cooperative} onChange={e=>setCooperative(e.target.checked)}/>{L('共同の練習広場も開く','Add a shared practice area','いっしょに つかう れんしゅうひろばも ひらく')}</label>
   {recovery&&<button type="button" data-visit-garden-restore disabled={!approved||!usable} onClick={()=>connect({type:'restore-garden',confirmed:true,proof:recovery})}>{L('前の練習広場を再開','Reopen the previous practice area','まえの れんしゅうひろばを つづける')}</button>}
   <form onSubmit={e=>{e.preventDefault();if(VISIT_CODE.test(normalized))connect({type:'request',code:normalized});}}>
    <label>{L('招待コード','Invite code','しょうたいコード')}<input data-visit-code-input value={code} maxLength={16} onChange={e=>setCode(e.target.value)} autoComplete="off" spellCheck={false}/></label>
    <button type="submit" data-visit-request disabled={!usable||!VISIT_CODE.test(normalized)}>{L('見学を申し込む','Request a visit','けんがくを もうしこむ')}</button>
   </form></>}
  {state==='host'&&session&&<>
   <p><strong>{L('招待コード','Invite code','しょうたいコード')}: <output data-visit-code>{session.code}</output></strong></p>
   <div className="island-visit-roster" data-visit-roster>
   <p data-visit-seat-count={roster.length+1}>{L('参加枠','Room seats','さんかできる にんずう')} <strong>{roster.length+1}/{session.maxPlayers}</strong></p>
   <ul>{roster.map(p=><li key={p.id} data-visit-seat={p.id}>
    {L('訪問者','Guest','ほうもんしゃ')} {p.id} · {p.connected?(p.approved?L('見学中','Visiting','けんがくちゅう'):L('承認待ち','Awaiting approval','きょかまち')):L('再接続待ち','Waiting for reconnection','つなぎなおしを まっています')}
    <span>{!p.approved&&p.connected&&<button type="button" data-visit-approve onClick={()=>send({type:'approve',id:p.id})}>{L('承認','Approve','きょかする')}</button>}
    {plaza&&p.approved&&<button type="button" data-visit-build-access={p.id} aria-pressed={p.builder===true} disabled={!p.connected&&!p.builder}
      onClick={()=>send({type:'build-access',id:p.id,allow:!p.builder})}>
      {p.builder?L('建築の許可を取り消す','Revoke build access','けんちくの きょかを とりけす'):L('建築を許可','Allow building','けんちくを きょかする')}
    </button>}
    <button type="button" data-visit-remove onClick={()=>send({type:'remove',id:p.id})}>{L('取り消す','Revoke','とりけす')}</button></span>
   </li>)}</ul>
   </div>
   <button type="button" data-visit-close onClick={()=>send({type:'close'})}>{L('招待を終了','Close invitation','しょうたいを おわる')}</button>
  </>}
  {map&&state==='view'&&<svg data-visit-map aria-label={L('訪問先の地形','Visited island terrain','ほうもんさきの ちけい')} role="img" viewBox={`0 0 ${map.width} ${map.height}`} shapeRendering="crispEdges">
   {map.terrain.map((t,i)=><rect key={i} x={i%map.width} y={Math.floor(i/map.width)} width="1" height="1" fill={colors[t]}/>)}
  </svg>}
  {garden&&(state==='host'||state==='view')&&<section className="island-visit-garden" data-visit-garden={garden.rev} aria-label={L('共同の練習畑','Shared practice garden','いっしょに つかう れんしゅうばたけ')}>
   <h3>{L('共同の練習畑','Shared practice garden','いっしょに つかう れんしゅうばたけ')}</h3>
   <p>{L('種まき、水やり、収穫を分担できます。自分の島の畑や持ち物は変わりません。','Take turns planting, watering and harvesting. Your own island and items stay unchanged.','たねまき、みずやり、しゅうかくを いっしょに。じぶんの しまや もちものは かわりません。')}</p>
   <p aria-live="polite" data-visit-garden-harvest={garden.harvest}>{L('みんなで収穫','Harvested together','みんなで しゅうかく')} <strong>{garden.harvest}</strong></p>
   <div className="island-visit-garden-grid">{garden.plots.map((plot,i)=><div key={i} data-visit-plot={i} data-plot-state={plot}>
    <span aria-hidden="true">{plot==='empty'?'🟫':plot==='planted'?'🌱':'🥕'} </span>
    <span>{L('区画','Plot','くかく')} {i+1}</span>
    <button type="button" data-visit-garden-act disabled={pending} onClick={()=>actGarden(i)}>{
     plot==='empty'?L('種をまく','Plant','たねを まく'):
     plot==='planted'?L('水をやる','Water','みずを やる'):L('収穫する','Harvest','しゅうかくする')}</button>
   </div>)}</div>
   {gardenResult==='storage'&&<p role="status">{L('保存できなかったので、畑は変えていません。','Could not save. The garden did not change.','ほぞんできなかったので、はたけは かわっていません。')}</p>}
   {gardenResult==='stale'&&<p role="status">{L('先に誰かが作業しました。新しい状態から続けてください。','Someone worked first. Continue from the latest garden.','さきに だれかが さぎょうしました。あたらしい はたけで つづけてね。')}</p>}
   {gardenResult==='limit'&&<p role="status">{L('この試遊の作業上限に達しました。','This trial reached its action limit.','この おためしで できる さぎょうの かずに たっしました。')}</p>}
  </section>}
  {supper&&(state==='host'||state==='view')&&<section className="island-visit-supper" data-visit-supper={supper.rev} aria-labelledby="island-visit-supper-title">
   <h3 id="island-visit-supper-title">{L('共同の釣り場と台所','Shared fishing and kitchen','いっしょに つりと りょうり')}</h3>
   <p>{L('川と海で1匹ずつ釣って、みんなの魚スープを作ろう。竿は仲間が引き上げてもOK！','Catch one fish each from the river and sea to make fish soup. Anyone can reel in either line.','かわと うみで 1ぴきずつ つって、みんなの スープを つくろう。なかまが さおを あげても いいよ。')}</p>
   <div className="island-visit-supper-spots">{(['river','sea'] as const).map(spot=>{
    const river=spot==='river',line=river?supper.riverLine:supper.seaLine;
    const count=river?supper.riverFish:supper.seaFish;
    return <div key={spot} data-visit-fishing-spot={spot} data-line-cast={line}>
     <span className="island-visit-supper-icon" aria-hidden="true">{river?'🏞️':'🌊'}</span>
     <strong>{river?L('川の釣り場','River','かわ'):L('海の釣り場','Sea','うみ')}</strong>
     <span data-visit-fish-count={count}>{L('釣れた魚','Fish caught','つれた さかな')} <b>{count}</b></span>
     <button type="button" data-visit-fish={spot} aria-label={(river?L('川','River','かわ'):L('海','Sea','うみ'))+'：'+(line?L('引き上げる','Reel in','ひきあげる'):L('糸をたらす','Cast','いとを たらす'))}
       disabled={supperPending||supper.rev===SUPPER_LIMIT} onClick={()=>actSupper(nextFishingAction(supper,spot))}>
      {line?L('引き上げる','Reel in','ひきあげる'):L('糸をたらす','Cast','いとを たらす')}
     </button>
    </div>;
   })}</div>
   <div className="island-visit-supper-kitchen"><span aria-hidden="true">🍲</span> <strong>{L('魚スープ','Fish soup','さかなの スープ')}</strong>
    <output aria-live="polite" data-visit-bowls={supper.bowls}>{L('できあがり','Bowls made','できあがり')} <b>{supper.bowls}</b></output>
    <button type="button" data-visit-cook disabled={supperPending||!canCookSupper(supper)||supper.rev===SUPPER_LIMIT} onClick={()=>actSupper('cook')}>{L('スープを作る','Make soup','スープを つくる')}</button>
   </div>
   {supperResult==='storage'&&<p role="status">{L('保存できなかったので、魚や料理の数は変えていません。','Could not save. Fish and soup counts did not change.','ほぞんできなかったので、さかなや スープの かずは かわっていません。')}</p>}
   {supperResult==='stale'&&<p role="status">{L('仲間が先に作業しました。今の状態から続けてね。','Someone took a turn first. Continue from the current state.','なかまが さきに さぎょうしました。いまの じょうたいから つづけてね。')}</p>}
   {supper.rev===SUPPER_LIMIT&&<p role="status">{L('この試遊の作業上限に達しました。','This trial reached its action limit.','この おためしで できる さぎょうの かずに たっしました。')}</p>}
  </section>}
  {survey&&(state==='host'||state==='view')&&<IslandSurveyPanel board={survey} lang={lang} pending={surveyPending} result={surveyResult} act={actSurvey}/>}
  {album&&map&&(state==='host'||state==='view')&&<IslandVisitAlbum map={map} album={album} host={state==='host'} lang={lang}
   pending={albumPending} result={albumResult} take={frame=>actAlbum('take',{frame})} remove={photo=>actAlbum('remove',{photo})}/>}
  {plaza&&(state==='host'||state==='view')&&<IslandVisitBuild selfAvatar={selfAvatar} board={plaza} editable={builder} host={state==='host'} lang={lang}
   pending={buildPending} result={buildResult} act={actBuild} presence={presence}
   enter={()=>send({type:'plaza-enter'})} exit={()=>{setPresence(null);send({type:'plaza-exit'});}}
   step={(dx,dz)=>send({type:'plaza-walk',dx,dz})}
   enterDoor={i=>send({type:'plaza-door-enter',i})} exitDoor={()=>send({type:'plaza-door-exit'})}/>}
  {exchange&&(state==='host'||state==='view')&&<IslandVisitExchange view={exchange} lang={lang}
   pending={exchangePending} result={exchangeResult} act={actExchange}/>}
  {gifts&&(state==='host'||state==='view')&&<section className="island-visit-gifts" data-visit-gifts aria-label={L('練習用の種の贈りもの','Practice seed gifts','れんしゅうの たねの おくりもの')}>
   <h3>{L('練習用の種の贈りもの','Practice seed gifts','れんしゅうの たねの おくりもの')}</h3>
   <p>{L('この部屋だけで使う贈りものです。受け取るまでは、相手には渡りません。','These gifts belong to this room only. They transfer only after the recipient accepts.','この へやだけの おくりものです。あいてが うけとると わたります。')}</p>
   <p aria-live="polite" data-visit-gift-count={gifts.count}>{L('残りの種','Your gift seeds','のこりの たね')} <strong>{gifts.count}</strong></p>
   <div className="island-visit-gift-buttons">{gifts.recipients.map(id=><button key={id} type="button" data-visit-gift-send={id} disabled={gifts.count===0||gifts.offers.some(o=>!o.incoming)}
    onClick={()=>gift({type:'gift-offer',to:id})}>{player(id)}{L('に贈る',' · Send one','に おくる')}</button>)}</div>
   <ul>{gifts.offers.map(o=><li key={o.id} data-visit-gift-offer={o.incoming?'incoming':'outgoing'}>
    <span>{player(o.peer)}{o.incoming?L('からの種',' · Offered a seed','からの たね'):L('にお届け待ち',' · Waiting for acceptance','に おとどけまち')}</span>
    <span>{o.incoming?<><button type="button" data-visit-gift-accept onClick={()=>gift({type:'gift-answer',id:o.id,accept:true})}>{L('受け取る','Accept','うけとる')}</button>
     <button type="button" data-visit-gift-decline onClick={()=>gift({type:'gift-answer',id:o.id,accept:false})}>{L('見送る','Decline','うけとらない')}</button></>:
     <button type="button" data-visit-gift-cancel onClick={()=>gift({type:'gift-cancel',id:o.id})}>{L('贈りものを取り消す','Cancel gift','おくりものを とりけす')}</button>}</span>
   </li>)}</ul>
   {giftFailed&&<p role="status">{L('贈りものは変更されませんでした。','The gift was not changed.','おくりものは かわりませんでした。')}</p>}
  </section>}
  {session?.role==='guest'&&state!=='offline'&&<button type="button" data-visit-leave onClick={()=>send({type:'leave'})}>{L('見学をやめる','Leave visit','けんがくを やめる')}</button>}
  {state==='offline'&&session&&<><button type="button" data-visit-resume disabled={!usable} onClick={()=>connect({type:'resume',code:session.code,token:session.token})}>{L('つなぎ直す','Reconnect','つなぎなおす')}</button>
   <button type="button" onClick={()=>reset('idle')}>{L('戻る','Back','もどる')}</button></>}
  <p role="status" data-visit-state={state}>{
   state==='waiting'?L('ホストの承認を待っています。','Waiting for the host to approve.','ホストの きょかを まっています。'):
   state==='view'?(garden?L('島の地形は見るだけ。共同の練習畑でいっしょに作業できます。','The island terrain is read-only. You can work together in the practice garden.','しまの ちけいは みるだけ。れんしゅうばたけで いっしょに さぎょうできます。'):L('地形の見学中です。編集はできません。','Viewing terrain only. Editing is unavailable.','ちけいを みています。へんしゅうは できません。')):
   state==='paused'?L('ホストがつなぎ直すまで地形を非表示にします。','Terrain is hidden while the host reconnects.','ホストが つなぎなおすまで、ちけいを かくします。'):
   state==='host'?L('コードを友だちに伝え、申し込みが届いたら承認してください。','Share the code with a friend and approve their request when it arrives.','コードを ともだちに つたえ、もうしこみが きたら きょかしてね。'):
   state==='connecting'?L('接続中…','Connecting…','せつぞくちゅう…'):
   state==='offline'?L('接続が切れました。','Disconnected.','せつぞくが きれました。'):
   state==='closed'?L('招待または見学が終了しました。','The invitation or visit has ended.','しょうたい・けんがくが おわりました。'):
   state==='denied'?L('この招待では見学できません。コードとホストの状況を確認してください。','This visit is unavailable. Check the code and the host’s status.','この しょうたいでは けんがく できません。'):''
  }</p>
 </details>;
}
