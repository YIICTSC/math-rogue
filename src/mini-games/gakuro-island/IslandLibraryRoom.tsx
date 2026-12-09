import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {CivicStaffMarker,IslandCivicSeason} from './IslandCivicSeason';
import {IslandDiningTheme} from './IslandDiningTheme';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,BookMarked,BookOpen,Clock,LibraryBig,PanelRightOpen} from 'lucide-react';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import IslandStick from './IslandStick';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {LIBRARY_BOOKS,LIBRARY_BOOK_IDS,LIBRARY_HOURS,LIBRARY_MAX_LOANS,type LibraryBook} from './islandLibraryData';
import {LIBRARY_DOOR,LIBRARY_STATIONS,atLibraryStation,libraryView,libraryWalkable,type LibraryAction,type LibraryCode} from './islandLibraryActions';
import './islandLibrary.css';

const keys:Record<string,readonly[number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const zones=['shelf','desk','seat'] as const;
const notices:Record<LibraryCode,readonly[string,string,string]>={
 borrowed:['本を借りました。窓ぎわの席で読めます。','Book borrowed. Read it at the window seat.','ほんを かりたよ。まどぎわで よめるよ。'],
 returned:['本を返しました。','Book returned.','ほんを かえしたよ。'],
 bookmarked:['しおりをはさみました。','Bookmark saved.','しおりを はさんだよ。'],
 already:['その本・ページはすでに記録済みです。','That book or page is already recorded.','もう きろくしてあるよ。'],
 unavailable:['この操作は今はできません。','That action is unavailable.','いまは できないよ。'],
 full:['貸し出しは2冊まで。1冊返してから借りてください。','Two books at a time. Return one before borrowing another.','2さつまで。1さつ かえしてから かりよう。'],
 far:['受付か、窓ぎわの席の隣まで歩いてください。','Walk to the desk or the window seat.','うけつけか まどぎわの となりまで あるこう。'],
 closed:['閉館中です。受付での返却はできます。','The library is closed, but the desk still accepts returns.','しまっています。うけつけで かえすことは できるよ。'],
 'not-loaned':['まだ借りていない本です。','You haven’t borrowed that book.','まだ かりていない ほんだよ。'],
 stale:['記録か島の日付が変わりました。','The island date or save changed.','しまの ひづけか きろくが かわったよ。'],
 'save-failed':['保存できませんでした。本やしおりはそのままです。','Could not save. Loans and bookmarks are unchanged.','ほぞんできなかったよ。ほんも しおりも そのままです。'],
};
type Props={state:IslandState;lang:0|1|2;lowQuality?:boolean;sound?:boolean;paused:boolean;onAction:(p:IslandPoint,a:LibraryAction)=>LibraryCode;onBack:()=>void};
export function IslandLibraryRoom({state,lang,lowQuality,sound,paused,onAction,onBack}:Props){

 const exitThroughDoor=useIslandIndoorDoor(LIBRARY_DOOR); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [point,setPoint]=useState<IslandPoint>(LIBRARY_DOOR),live=useRef<IslandPoint>(LIBRARY_DOOR);
 const vector=useRef({x:0,z:0}),held=useRef(new Set<string>()),[notice,setNotice]=useState<LibraryCode>();
 const stop=()=>{held.current.clear();vector.current={x:0,z:0};};
 const view=libraryView(state),cell=movementCell(point),zone=zones.find(z=>atLibraryStation(point,z));
 const [chosen,setChosen]=useState(view.featured),[page,setPage]=useState(0),[preview,setPreview]=useState(false);
 const book=LIBRARY_BOOKS[chosen],loan=view.loans.find(q=>q.id===chosen);
 const choose=(id:LibraryBook)=>{setChosen(id);setPage(view.loans.find(x=>x.id===id)?.page??0);setNotice(undefined);};
 const [topic,setTopic]=useState<'all'|'shore'|'garden'|'village'>('all');
 const topics={all:L('すべて','All','すべて'),shore:L('浜辺','Shore','はまべ'),garden:L('庭と畑','Garden','にわと はたけ'),village:L('島のくらし','Island life','しまの くらし')};
 const labels={shelf:L('本棚','Bookshelf','ほんだな'),desk:L('貸出・返却の受付','Loans and returns','かしだし・へんきゃく'),seat:L('窓ぎわの読書席','Window reading seat','まどぎわの せき')};
 const blocked=paused||preview;
 useEffect(()=>{
  if(blocked){stop();return;}
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{
   if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.altKey||e.metaKey||e.target instanceof HTMLElement&&e.target.closest('input,textarea,select'))return;
   e.preventDefault();held.current.add(e.code);
  };
  const up=(e:KeyboardEvent)=>{held.current.delete(e.code);};
  const tick=(t:number)=>{
   const dt=Math.max(0,Math.min(.05,(t-last)/1000));last=t;
   let x=0,z=0;for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+vector.current.x,Math.sign(z)+vector.current.z),p=live.current;
   if(v.x||v.z){if(exitThroughDoor(p,v.x*dt*3.2,v.z*dt*3.2))return;const next=sweepFreeMovement(p,v.x*dt*3.2,v.z*dt*3.2,libraryWalkable);
    if(next.x!==p.x||next.z!==p.z){live.current=next;setPoint(next);}
   }
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[blocked]);
 const act=(kind:'borrow'|'return'|'bookmark',id:LibraryBook)=>{
  const basis={id,day:view.day,serial:state.library?.serial??0};
  setNotice(onAction(live.current,kind==='bookmark'?{kind,page,...basis}:{kind,...basis}));
 };
 const openRead=()=>{stop();setPreview(true);};
 const lowerWord={bookmarked:L('しおり','Bookmark','しおり')};
 return <section className="island-library-room" data-island-library data-library-position={cell.x+','+cell.z} data-library-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-library-zone={zone??''} data-library-open={view.open}>
  <div className="island-library-stage">
   <div className="island-library-stage-title"><LibraryBig size={18}/>{L('潮風図書館','Sea Breeze Library','しおかぜ としょかん')}</div>
   <IslandRetailRoom3d kind="library" point={point} active={zone?zones.indexOf(zone):-1} label={L('図書館の3D表示','3D library','としょかんの 3Dひょうじ')} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} staffVisible={view.open} lowQuality={lowQuality} fallback={<svg viewBox="0 0 280 240" role="img" aria-label={L('本棚・受付・窓ぎわの読書席のある図書館','Library with bookshelves, desk and a window reading seat','ほんだな・うけつけ・まどぎわの せきが ある としょかん')}>
    <rect width="280" height="240" rx="13" fill="#b88b70"/>
    {Array.from({length:42},(_,i)=><rect key={i} x={i%7*40+1} y={Math.floor(i/7)*40+1} width="38" height="38" rx="4" fill={(i+Math.floor(i/7))%2?'#f0ca9e':'#e6bb90'}/>)}
    <path d="M110 81h60v108q-30 18-60 0z" fill="#5e917e"/>
    <path d="M118 86h44v97q-22 13-44 0z" fill="none" stroke="#b5cf9a" strokeWidth="2" strokeDasharray="3 2"/>
    <rect x="122" y="203" width="36" height="35" rx="6" fill="#a07d67"/>
    <path d="M5 8h270v7H5z" fill="#846d61"/>
    <g transform="translate(60 60)"><rect x="-23" y="-26" width="46" height="45" rx="5" fill="#684b44"/><path d="M-20 -5h40m-40 13h40" stroke="#cca882" strokeWidth="3"/>
     {LIBRARY_BOOK_IDS.map((id,i)=><rect key={id} x={-19+(i%3)*12} y={i<3?-19:-2} width="9" height={i<3?13:9} rx="1.5" fill={LIBRARY_BOOKS[id].color}/>)}</g>
    <g transform="translate(140 60)"><rect x="-22" y="-18" width="44" height="35" rx="6" fill="#6d8772"/><rect x="-23" y="-18" width="46" height="9" rx="3" fill="#e7cb9b"/>
     <path d="M-9 -11q6 -4 9 0q5 -4 10 0v10q-6 -3 -10 0q-5 -3 -9 0z" fill="#fff0c7"/></g>
    <g transform="translate(220 60)"><rect x="-20" y="-34" width="40" height="18" rx="5" fill="#96cbc9" stroke="#f3e2bd" strokeWidth="2"/><path d="M0-34v18m-20-9h40" stroke="#f3e2bd" strokeWidth="2"/>
     <rect x="-21" y="-11" width="42" height="30" rx="6" fill="#9a755f"/><rect x="-17" y="-7" width="34" height="17" rx="5" fill="#d49c75"/><rect x="-8" y="-4" width="15" height="10" rx="2" fill="#804f61"/></g>
    {view.open&&<CivicStaffMarker kind="library" tile={40}/>}
    <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*40+20} z={point.z*40+20}/>
   </svg>}/>

   <IslandStick disabled={blocked} label={L('図書館を歩く','Walk in the library','としょかんを あるく')} onVector={(x,z)=>{vector.current={x,z};}}/>
  </div>
  <div className="island-library-content">
   <div className="island-library-strip"><span><Clock size={16}/>{LIBRARY_HOURS.open}:00–{LIBRARY_HOURS.close}:00 · {view.open?L('開館中','Open','あいています'):L('閉館中','Closed','しまっています')}</span>
    <b>{view.loans.length}/{LIBRARY_MAX_LOANS} {L('冊 貸出中','borrowed','さつ かりています')}</b></div>
   <p className="island-library-feature">{L('司書のこはく：今日のおすすめ','Kohaku’s book of the day','ししょの こはく：きょうの おすすめ')} · <strong>{LIBRARY_BOOKS[view.featured].name[lang]}</strong></p>
   <IslandDiningTheme kind="library" lang={lang} enabled={Boolean(sound&&view.open&&!blocked)}/>
   {view.open&&!blocked&&<IslandCivicSeason kind="library" lang={lang} season={getConditions(state).season}/>}
   <div className="island-library-stations">{zones.map(z=><span key={z} data-current={z===zone}>{labels[z]}</span>)}</div>
   <p>{!zone?L('本棚・受付・窓ぎわの席の隣まで歩くと使えます。','Walk beside a shelf, desk or window seat.','ほんだな・うけつけ・まどぎわの となりまで あるくと つかえるよ。'):labels[zone]}</p>
   {zone==='shelf'&&<div className="island-library-panel">
    <div className="island-library-stations">{(Object.keys(topics) as Array<keyof typeof topics>).map(t=><button type="button" key={t} aria-pressed={topic===t} onClick={()=>setTopic(t)}>{topics[t]}</button>)}</div>
    <div className="island-library-catalog">{LIBRARY_BOOK_IDS.filter(id=>topic==='all'||LIBRARY_BOOKS[id].category===topic).map(id=><button type="button" key={id} data-library-book={id} aria-pressed={chosen===id} onClick={()=>choose(id)} style={{borderInlineStartColor:LIBRARY_BOOKS[id].color}}>
     <BookOpen size={16}/>{LIBRARY_BOOKS[id].name[lang]}</button>)}</div>
    <button type="button" data-library-sample disabled={!view.open} onClick={openRead}>{L('最初のページを読む','Read a sample','さいしょの ページを よむ')}</button>
   </div>}
   {zone==='desk'&&<div className="island-library-panel">
    <label>{L('借りる本','Choose a book','かりる ほん')} <select data-library-choice value={chosen} onChange={e=>choose(e.currentTarget.value as LibraryBook)}>{LIBRARY_BOOK_IDS.map(id=><option key={id} value={id}>{LIBRARY_BOOKS[id].name[lang]}</option>)}</select></label>
    <button type="button" data-library-borrow disabled={!view.open||!!loan||view.loans.length>=LIBRARY_MAX_LOANS} onClick={()=>act('borrow',chosen)}><BookOpen size={16}/>{L('この本を借りる','Borrow this book','この ほんを かりる')}</button>
    <p>{L('返却が遅れても料金はかかりません。','Late returns are free.','おくれても コインは いらないよ。')}</p>
    <ul className="island-library-loans">{view.loans.map(q=><li key={q.id} data-library-loan={q.id}><span>{LIBRARY_BOOKS[q.id].name[lang]}<small>{L('返却目安：島の'+q.due+'日目','Due: island day '+q.due,'かえす ひの めやす：'+q.due+'にちめ')}{q.overdue?' · '+L('いつでも返却可','Return anytime','いつでも かえせるよ'):''}</small></span>
     <button type="button" data-library-return={q.id} onClick={()=>act('return',q.id)}>{L('返す','Return','かえす')}</button></li>)}</ul>
   </div>}
   {zone==='seat'&&<div className="island-library-panel">
    <p>{L('借りた本を選んで、しおりのページから読めます。','Choose a borrowed book to open it at the saved page.','かりた ほんを えらぶと、しおりの ページから よめるよ。')}</p>
    <div className="island-library-catalog">{view.loans.map(q=><button type="button" key={q.id} data-library-read={q.id} disabled={!view.open} onClick={()=>{choose(q.id);openRead();}}>
     <PanelRightOpen size={16}/>{LIBRARY_BOOKS[q.id].name[lang]} · {q.page+1}/3</button>)}</div>
   </div>}
   {preview&&<article className="island-library-reading" data-library-book-open={chosen} data-library-page={zone==='seat'?page+1:1}>
    <h3><BookOpen size={19}/>{book.name[lang]} <small>{zone==='seat'?page+1:1}/3</small></h3><p>{book.pages[zone==='seat'?page:0][lang]}</p>
    <div>{zone==='seat'&&<><button type="button" data-library-prev disabled={page===0} onClick={()=>setPage(n=>n-1)}>{L('前','Previous','まえ')}</button>
     <button type="button" data-library-next disabled={page===2} onClick={()=>setPage(n=>n+1)}>{L('次','Next','つぎ')}</button>
     <button type="button" data-library-bookmark disabled={!loan||loan.page===page||!view.open} onClick={()=>act('bookmark',chosen)}><BookMarked size={16}/>{lowerWord.bookmarked}</button></>}
     <button type="button" data-library-close-book onClick={()=>setPreview(false)}>{L('本を閉じる','Close book','ほんを とじる')}</button></div>
   </article>}
   <p role="status" data-library-result={notice??''}>{notice?notices[notice][lang]:''}</p>
   <button type="button" data-library-leave onClick={()=>{stop();onBack();}}><ArrowLeft size={17}/>{L('図書館の外へ','Leave the library','としょかんの そとへ')}</button>
  </div>
 </section>;
}
