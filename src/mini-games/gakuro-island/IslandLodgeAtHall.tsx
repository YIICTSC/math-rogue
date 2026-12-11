import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowLeft,Bell,BedDouble,ConciergeBell,UserRound} from 'lucide-react';
import {IslandLodgeView,type LodgeScene} from './IslandLodgeView';
import {LODGE_ROOM_DETAILS,LODGE_ROOM_THEMES,type LodgeRoomTheme} from './islandLodgeThemes';
import {IslandLodgeSite,type LodgeSiteSelection,type LodgeSiteSnapshot} from './IslandLodgeSite';
import type {LodgeConstructionConsent,LodgeConstructionPreview} from './islandLodgeConstruction';
import type {LodgeBookmarkChange} from './islandLodgeBookmark';
import {sameIslandLodgeBookmark} from './islandLodgeBookmarkData';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {IslandLodgeSeason,LODGE_POSTCARD_SEASONS,lodgeConciergeOpen} from './IslandLodgeSeason';
import {IslandFacilityNotes} from './IslandFacilityMenu';
import {IslandWalkingFoyer} from './IslandWalkingFoyer';
import {LODGE_LOBBY_ENTRY} from './islandLodgeLobby';
import './islandLodge.css';

type BookmarkResult='saved'|'removed'|'stale'|'unavailable'|'save-failed';
type BuildResult='built'|'already-built'|'stale'|'save-failed';
export function IslandLodgeAtHall({lang,avatar,lowQuality,onSurvey,onBookmark,onBuild,construction,onExit,guestStay,children,lodgeState,lodgePaused,sound=false}:{
 lang:0|1|2;avatar?:import("./islandHeroes").IslandAvatar;lowQuality:boolean;onSurvey?:(selection?:LodgeSiteSelection)=>LodgeSiteSnapshot|null;
 onBookmark?:(change:LodgeBookmarkChange)=>BookmarkResult;onBuild?:(claim:LodgeConstructionConsent)=>BuildResult;
 construction?:LodgeConstructionPreview['code'];onExit?:()=>void;guestStay?:ReactNode;children?:ReactNode;lodgeState?:IslandState;lodgePaused?:boolean;sound?:boolean;
}){
 const [area,setArea]=useState<LodgeScene|null>(onExit?'reception':null);
 const lobbyPosition=useRef<IslandPoint>(LODGE_LOBBY_ENTRY);
 const [nearDesk,setNearDesk]=useState(false),[choice,setChoice]=useState<0|1|2|null>(null);
 const conditions=lodgeState?getConditions(lodgeState):null;
 const season=conditions?.season??'spring',concierge=Boolean(conditions&&lodgeConciergeOpen(conditions.hour));
 const visual=choice===null?null:{id:season+'-'+choice,...LODGE_POSTCARD_SEASONS[season][choice]};
 useEffect(()=>{setChoice(null);},[concierge,season]);
 const [claim,setClaim]=useState<LodgeConstructionConsent|null>(null);
 const [buildNotice,setBuildNotice]=useState<BuildResult|null>(null);
 const buildButton=useRef<HTMLButtonElement>(null),cancelBuild=useRef<HTMLButtonElement>(null);
 const wasConfirming=useRef(false);
 useEffect(()=>{
  if(claim){cancelBuild.current?.focus();wasConfirming.current=true;}
  else if(wasConfirming.current){(buildButton.current??head.current)?.focus();wasConfirming.current=false;}
 },[claim]);
 const [survey,setSurvey]=useState<LodgeSiteSnapshot|null>(null);
 const [bookmarkNotice,setBookmarkNotice]=useState<BookmarkResult|null>(null);
 const [theme,setTheme]=useState<LodgeRoomTheme>('lamplight');
 const [greeted,setGreeted]=useState(false);
 const start=useRef<HTMLButtonElement>(null),site=useRef<HTMLButtonElement>(null),head=useRef<HTMLHeadingElement>(null);
 const openedFrom=useRef<'reception'|'site'|null>(null);
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const isRoom=area==='room';
 const physicalLobby=area==='reception'&&Boolean(onExit&&lodgeState);
 const current=LODGE_ROOM_DETAILS[theme];
 const reception=L('宿の受付','Lodge desk','やどの うけつけ');
 const siteTitle=L('宿の候補地を見る','Preview a lodge site','やどの こうほちを みる');
 useEffect(()=>{
  if(area)head.current?.focus();
  else if(openedFrom.current)(openedFrom.current==='site'?site:start).current?.focus();
 },[area]);
 if(!area)return <>
  <button type="button" ref={start} data-island-open-lodge onClick={()=>{openedFrom.current='reception';setGreeted(false);setTheme('lamplight');setArea('reception');}}>
   <ConciergeBell size={16} aria-hidden="true"/>{reception}
  </button>
  <button type="button" ref={site} data-island-open-lodge-site onClick={()=>{openedFrom.current='site';setBookmarkNotice(null);setClaim(null);setBuildNotice(null);setSurvey(onSurvey?.()??null);setArea('site');}}>{siteTitle}</button>
  {children}
 </>;
 const changeBookmark=(action:'remember'|'forget')=>{
  if(!survey||!onBookmark)return;
  setClaim(null);setBuildNotice(null);
  const {owner,bookmark:expected}=survey;
  const next=action==='forget'?onBookmark({action,owner,expected}):survey.survey.code==='placeable'?
    onBookmark({action,owner,expected,origin:survey.survey.plan.origin}):'unavailable';
  setBookmarkNotice(next);
  if(next==='saved'||next==='removed')setSurvey(onSurvey?.()??null);
 };
 const listed=survey?.survey.code==='placeable'?survey.survey.plan.origin:null;
 const remembered=Boolean(survey?.bookmark&&sameIslandLodgeBookmark(survey.bookmark,listed));
 const buildEnabled=Boolean(onBuild&&remembered&&listed&&(!construction||construction==='none'));
 const submitBuild=()=>{
  if(!claim||!onBuild)return;
  const outcome=onBuild(claim);
  setBuildNotice(outcome);
  if(outcome!=='save-failed'){
   setClaim(null);
   if(outcome!=='built')setSurvey(onSurvey?.()??null);
  }
 };
 if(area==='site')return <section className="island-lodge" data-island-lodge="site">
  <header className="island-lodge-head"><h3 tabIndex={-1} ref={head}>{siteTitle}</h3>
   <button type="button" data-island-lodge-back onClick={()=>{setSurvey(null);setClaim(null);setArea(null);}}><ArrowLeft size={16} aria-hidden="true"/>{L('案内所に戻る','Back to the guide hall','あんないじょへ もどる')}</button>
  </header>
  <p>{L('記録は目印です。宿の建設や土地の確保はしません。','A bookmark is only a marker. It does not build a lodge or set land aside.','きろくは めじるしだよ。やどを たてたり、ばしょを とっておいたりは しないよ。')}</p>
  {survey?.bookmark&&<p data-island-lodge-bookmark={survey.bookmark.x+','+survey.bookmark.z}>
   {L('記録した場所','Bookmarked site','きろくした ばしょ')} · {survey.bookmark.x+1} / {survey.bookmark.z+1}
  </p>}
  {construction==='active'||buildNotice==='built'?<p role="status" data-island-lodge-built>
   {L('宿が建っています。島の宿の正面から入れます。','The lodge is built. Enter from its front tile on the island.','やどが たっているよ。しまの やどの まえから はいれるよ。')}
  </p>:construction==='blocked'?<p role="status" data-island-lodge-blocked>
   {L('宿の入口を使えません。建てた場所は変わっていません。案内所の受付は使えます。','The lodge entrance is unavailable. Its location has not moved. The guide hall desk is still open.','やどの いりぐちが つかえないよ。やどの ばしょは そのまま。あんないじょの うけつけは つかえるよ。')}
  </p>:<>
  <IslandLodgeSite survey={survey?.survey??null} lang={lang} lowQuality={lowQuality}
   stale={Boolean(survey?.bookmark&&survey.selection==='stored'&&survey.survey.code!=='placeable')}/>
  <div className="island-lodge-actions">
   {listed&&!remembered&&<button type="button" data-island-lodge-bookmark-action="remember" onClick={()=>changeBookmark('remember')}>
    {L(survey?.bookmark?'この候補地に記録しなおす':'候補地を記録',survey?.bookmark?'Bookmark this site instead':'Bookmark this site',survey?.bookmark?'この ばしょに きろくしなおす':'こうほちを きろく')}
   </button>}
   {survey?.bookmark&&<button type="button" data-island-lodge-bookmark-action="forget" onClick={()=>changeBookmark('forget')}>
    {L('記録を消す','Remove bookmark','きろくを けす')}
   </button>}
   {(survey?.bookmark||bookmarkNotice==='stale'||bookmarkNotice==='unavailable')&&
    <button type="button" data-island-lodge-bookmark-action="survey" onClick={()=>{setBookmarkNotice(null);setClaim(null);setBuildNotice(null);setSurvey(onSurvey?.('fresh')??null);}}>
     {L('候補地を探し直す','Survey again','こうほちを さがしなおす')}
    </button>}
  </div>
  {buildEnabled&&listed&&survey&&!claim&&<button type="button" ref={buildButton} data-island-lodge-build="request" onClick={()=>{
   setBuildNotice(null);setClaim({owner:survey.owner,expectedOrigin:{...listed}});
  }}>{L('この場所に宿を建てる','Build the lodge here','ここに やどを たてる')}</button>}
  {claim&&<div className="island-lodge-actions" role="group" aria-label={L('宿の建設の確認','Confirm lodge construction','やどを たてる かくにん')}>
   <p>{L('あとから工作台で別の安全な場所を探せます。試験建設なので、材料・コイン・エネルギーは使いません。','You can survey a different safe site later. This trial build uses no materials, coins, or energy.','あとで べつの ばしょを さがせるよ。おためしだから、ざいりょうも コインも エネルギーも いらないよ。')}</p>
   <button type="button" data-island-lodge-build="cancel" ref={cancelBuild} onClick={()=>{setClaim(null);setBuildNotice(null);}}>{L('やめる','Cancel','やめる')}</button>
   <button type="button" data-island-lodge-build="confirm" onClick={submitBuild}>{L('建てて保存する','Build and save','たてて ほぞんする')}</button>
  </div>}
  </>}
  {buildNotice&&buildNotice!=='built'&&<p role="status" data-island-lodge-build-status={buildNotice}>
   {buildNotice==='save-failed'?L('保存できなかったため、宿は建っていません。','The save failed. No lodge was built.','ほぞん できなかったから、やどは たっていないよ。'):
    L('島の状態が変わったため、建設しませんでした。','The island changed. Nothing was built.','しまの ようすが かわったから、やどは たてなかったよ。')}
  </p>}
  <p role="status" data-island-lodge-bookmark-status={bookmarkNotice??'idle'}>{bookmarkNotice==='saved'?L('候補地を記録しました。','Site bookmarked.','こうほちを きろくしたよ。'):
   bookmarkNotice==='removed'?L('記録を消しました。','Bookmark removed.','きろくを けしたよ。'):
   bookmarkNotice==='save-failed'?L('保存できませんでした。記録は変えていません。もう一度試せます。','Could not save. The bookmark did not change. You can try again.','ほぞん できなかったよ。きろくは かわらないよ。もういちど ためせるよ。'):
   bookmarkNotice?L('島の状態が変わりました。候補地をもう一度調べてください。','The island changed. Survey the site again.','しまの ようすが かわったよ。こうほちを もういちど しらべてね。'):''}</p>
 </section>;
 return <section className={'island-lodge'+(physicalLobby?' island-lodge-walk-reception':'')} data-island-lodge={area}>
  <header className="island-lodge-head">
   <div><small>{onExit?L('島の宿','Island lodge','しまの やど'):L('案内所から','At the guide hall','あんないじょで')}</small>
    <h3 tabIndex={-1} ref={head}>{isRoom?current.name[lang]:reception}</h3>
   </div>
   <button type="button" data-island-lodge-back onClick={()=>isRoom?setArea('reception'):onExit?onExit():setArea(null)}>
    <ArrowLeft size={16} aria-hidden="true"/>{isRoom?L('受付に戻る','Back to the desk','うけつけへ もどる'):
     onExit?L('島へ出る','Leave the lodge','しまへ でる'):L('案内所に戻る','Back to the guide hall','あんないじょへ もどる')}
   </button>
  </header>
  {isRoom&&<div className="island-lodge-actions" role="group" aria-label={L('客室のテーマ','Room themes','きゃくしつの テーマ')}>
   {LODGE_ROOM_THEMES.map(id=><button type="button" key={id} data-island-lodge-theme-choice={id}
    aria-pressed={theme===id} onClick={()=>setTheme(id)}>{LODGE_ROOM_DETAILS[id].name[lang]}</button>)}
  </div>}
  {area==='reception'&&onExit&&lodgeState?<IslandWalkingFoyer kind="lodge" state={lodgeState} lang={lang}
   paused={Boolean(lodgePaused)} lowQuality={lowQuality} lobbyConcierge={concierge} lobbyDisplay={concierge?visual:null} lobbyStart={lobbyPosition.current} onLobbyPoint={p=>{lobbyPosition.current=p;setNearDesk(Math.abs(p.x-3)<.85&&p.z>=1.5&&p.z<2.7);}}
   renderLobby={(point,map)=><IslandLodgeView scene="reception" avatar={avatar} owner={lodgeState} lang={lang} theme={theme} low={lowQuality}
    walk={point} fallback={map} concierge={concierge} seasonalDisplay={concierge?visual:null} showGuestbook postcardLabel={L('土産の見本：浜辺の絵はがき','Souvenir sample: seaside postcard','おみやげの みほん：はまべの えはがき')}
    label={L('主人公で歩ける島の宿のロビー','Walkable lodge reception with your protagonist','しゅじんこうで あるける しまの やど')}/>}/>:
  <IslandLodgeView key={area} scene={area} avatar={avatar} owner={lodgeState} lang={lang} theme={theme} low={lowQuality} showGuestbook={Boolean(onExit)&&area==='reception'}
   postcardLabel={onExit&&area==='reception'?L('土産の見本：浜辺の絵はがき','Souvenir sample: seaside postcard','おみやげの みほん：はまべの えはがき'):undefined}
   label={isRoom?current.image[lang]:L('ベルを置いたミント色の受付台','Mint reception counter with a bell','ベルを おいた ミントいろの うけつけだい')}/>}
  {isRoom?<div role="status" data-island-lodge-current-theme={theme}>
   <p>{current.detail[lang]}</p>
   {greeted&&<p data-island-lodge-theme-guest={theme}><strong>{L('旅人のハル','Haru, a traveler','たびびとの ハル')}</strong> · {current.haru[lang]}</p>}
  </div>:<div className="island-lodge-counter-menu">
   {physicalLobby&&<IslandFacilityNotes><p>{L('ロビーを歩いたり、受付で旅人の話を聞いたりできます。客室の見本から戻ると同じ場所に立っています。',
    'Walk the lobby and hear from travelers at the desk. You will return to the same spot after the room preview.',
    'ロビーを あるいたり、たびびとの はなしを きいたり できるよ。へやの みほんからは おなじ ばしょに もどるよ。')}</p></IslandFacilityNotes>}
   <p>{onExit?L('島の宿へようこそ。客室の見本を見られます。','Welcome to the island lodge. You can preview a guest room.','しまの やどへ ようこそ。きゃくしつの みほんを みられるよ。'):
    L('案内所で、島の宿の客室見本を見られます。','See what an island guest room looks like here at the guide hall.',
    'あんないじょで、しまの やどの きゃくしつを みられるよ。')}</p>
   {physicalLobby&&<p className="island-lodge-concierge" data-lodge-concierge={concierge?'present':'away'}>{concierge?
    L('案内係：ミナギ（8:00〜20:00）','Concierge: Minagi (8:00–20:00)','あんないがかり：ミナギ（8じから20じ）'):
    L('案内は8:00〜20:00。客室の見本と宿帳はいつでも利用できます。','Concierge hours: 8:00–20:00. Room previews and the guest book remain available.','あんないは8じから20じ。へやの みほんと やどちょうは いつでも つかえるよ。')}</p>}
   {physicalLobby&&concierge&&nearDesk&&<IslandLodgeSeason key={season} season={season} lang={lang} enabled={!lodgePaused}
    sound={sound} selected={choice} onChoose={setChoice}/>}
   <div className="island-lodge-actions">
    <button type="button" data-island-lodge-bell onClick={()=>setGreeted(true)}>
     <Bell size={16} aria-hidden="true"/>{L('ベルを鳴らす','Ring the bell','ベルを ならす')}
    </button>
    <button type="button" data-island-lodge-room onClick={()=>setArea('room')}>
     <BedDouble size={16} aria-hidden="true"/>{L('客室の見本を見る','Preview the guest room','きゃくしつの みほんを みる')}
    </button>
   </div>
   {onExit&&guestStay}
   <div role="status" data-island-lodge-guest={greeted?'greeted':'waiting'}>
    {greeted&&<div className="island-lodge-guest">
     <UserRound size={20} aria-hidden="true"/>
     <p><strong>{L('旅人のハル','Haru, a traveler','たびびとの ハル')}</strong><br/>
      {L('こんにちは。夜は波の音を聞きながら、あのランプの下で本を読みたいな。',
       'Hello! Tonight I’d like to read under that lamp and listen to the waves.',
       'こんにちは。よるは なみの おとを ききながら、あの ランプの したで ほんを よみたいな。')}</p>
    </div>}
   </div>
  </div>}
  <small>{onExit?L('島の中だけの体験です。実際の予約や支払いはありません。','This happens only in the game. There is no real booking or payment.','ゲームの なかだけの たいけんだよ。ほんとうの よやくや おかねは いらないよ。'):
   L('島の中の見本です。宿泊の予約や支払いはありません。','This is an in-game preview, with no booking or payment.',
   'しまの なかの みほんだよ。よやくや おかねは いらないよ。')}</small>
 </section>;
}
