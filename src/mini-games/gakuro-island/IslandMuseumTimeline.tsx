import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {useEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowUp,BookOpen,Landmark,Search} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import IslandStick from './IslandStick';
import {HISTORY_CASES,HISTORY_ENTRY,HISTORY_INITIAL_ORDER,HISTORY_SOURCES,HISTORY_SOURCES_IDS,HISTORY_TABLE,type HistorySource} from './museumIslandHistoryData';
import {besideHistory,islandHistoryWalkable,type IslandHistoryAction,type IslandHistoryCode} from './museumIslandHistoryActions';
import './islandMuseumTimeline.css';

const keys:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const statusText:Record<IslandHistoryCode,readonly [string,string,string]>={
 read:['資料メモに記録しました。','Evidence added to your notes.','しりょうを メモに きろくしたよ。'],
 arranged:['資料を古い順に並べ、年表を保存しました。','Timeline assembled and saved in chronological order.','ふるい じゅんに ならべて、ねんぴょうを ほぞんしたよ。'],
 saved:['すでに記録されています。','Already recorded.','もう きろく してあるよ。'],
 'wrong-place':['展示台または年表机の隣で操作してください。','Stand beside the case or timeline table.','てんじだいか ねんぴょうの つくえの となりで そうさしてね。'],
 'look-first':['3つの資料を先に調べてみよう。','Examine all three sources first.','さきに 3つの しりょうを しらべよう。'],
 'try-again':['資料メモの「まだ」「あと」「翌年」を見比べよう。','Compare the clues “not yet,” “after,” and “the following year.”','メモの「まだ」「あと」「つぎの とし」を くらべてみよう。'],
 'save-failed':['保存できなかったため、資料メモと年表はそのままです。','Could not save. Evidence and timeline are unchanged.','ほぞん できなかったので、しりょうと ねんぴょうは そのままだよ。'],
 stale:['島の記録が変わりました。開き直してください。','The save changed. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'],
};
function HistoryArtifact({id}:{id:HistorySource}){
 return <svg viewBox="0 0 60 48" aria-hidden="true">
  <ellipse cx="30" cy="43" rx="24" ry="3" fill="#4a4138" opacity=".2"/>
  {id==='ferry'?<>
   <path d="M18 7H39L45 13V39L39 43H19L14 37V13Z" fill="#a77f56" stroke="#5e4635" strokeWidth="2"/>
   <circle cx="29" cy="12" r="2.6" fill="#e0c99f"/>
   <path d="M22 29H38L34 34H25ZM30 19V29L23 26Z" fill="#f6e6b6"/>
   <path d="M29 9Q24 2 28 3Q34 0 35 6" fill="none" stroke="#5f5d4c" strokeWidth="1.8"/>
  </>:id==='bridge'?<>
   <rect x="14" y="7" width="32" height="35" rx="5" fill="#578276" stroke="#38574d" strokeWidth="2"/>
   <path d="M19 9V39M24 32H40M22 22H42M24 22V31M30 22V31M37 22V31" stroke="#d2dfb1" strokeWidth="2" strokeLinecap="round"/>
  </>:<>
   <rect x="13" y="7" width="34" height="34" rx="3" fill="#e7bd8f" stroke="#a35f62" strokeWidth="2"/>
   <path d="M17 13H43M18 17H42M19 22H41L38 28H22ZM24 29V36M36 29V36" stroke="#a34b5c" fill="none" strokeWidth="2" strokeLinecap="round"/>
   <path d="M24 24H36" stroke="#f6ead5" strokeWidth="2"/>
  </>}
 </svg>;
}
type Props={state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;onAction:(p:IslandPoint,a:IslandHistoryAction)=>IslandHistoryCode;onBack:()=>void};
export function IslandMuseumTimeline({state,lang,paused,lowQuality,onAction,onBack}:Props){

 const exitThroughDoor=useIslandIndoorDoor(HISTORY_ENTRY,onBack); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [p,paint]=useState<IslandPoint>(HISTORY_ENTRY),pose=useRef<IslandPoint>(HISTORY_ENTRY);
 const stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const [notice,setNotice]=useState<IslandHistoryCode>();
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};

 useEffect(()=>{
  if(paused){stop();return;}
  let frame=0,last=performance.now();
  const release=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
  const down=(e:KeyboardEvent)=>{
   if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey||
      (e.target instanceof HTMLElement&&e.target.closest('select,input,textarea')))return;
   e.preventDefault();pressed.current.add(e.code);
  };
  const next=(now:number)=>{
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
   let x=0,z=0;
   for(const code of pressed.current){x+=keys[code][0];z+=keys[code][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pose.current,v.x*dt*3.3,v.z*dt*3.3))return;const moved=sweepFreeMovement(pose.current,v.x*dt*3.3,v.z*dt*3.3,islandHistoryWalkable);
    if(moved.x!==pose.current.x||moved.z!==pose.current.z){pose.current=moved;paint(moved);}
   }
   frame=requestAnimationFrame(next);
  };
  window.addEventListener('keydown',down);window.addEventListener('keyup',release);window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);frame=requestAnimationFrame(next);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);
   document.removeEventListener('visibilitychange',stop);cancelAnimationFrame(frame);stop();};
 },[paused]);
 const title=useRef<HTMLElement>(null);useEffect(()=>{title.current?.focus();},[]);
 const cell=movementCell(p),neighbor=HISTORY_SOURCES_IDS.find(id=>besideHistory(p,HISTORY_CASES[id])),atTable=besideHistory(p,HISTORY_TABLE);
 const read=state.islandHistory?.read??[],done=Boolean(state.islandHistory?.timeline);
 const [observed,setObserved]=useState<HistorySource>(),[arrangement,order]=useState<HistorySource[]>([...HISTORY_INITIAL_ORDER]);
 const displayed=neighbor===observed?observed:undefined;
 const swap=(index:number,step:number)=>{order(old=>{
   const next=[...old],t=index+step;if(t<0||t>=next.length)return old;
   [next[index],next[t]]=[next[t],next[index]];return next;
  });setNotice(undefined);};
 return <section className="island-history-gallery" data-island-history-gallery data-history-position={cell.x+','+cell.z} data-history-pose={p.x.toFixed(3)+','+p.z.toFixed(3)}>
  <div className="island-history-map">
   <strong ref={title} tabIndex={-1}><Landmark size={18}/>{L('島の歴史展示室','Island history gallery','しまの れきし てんじしつ')}</strong>
   <IslandRetailRoom3d kind="history" point={p} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear}
    look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} lowQuality={lowQuality}
    active={neighbor?HISTORY_SOURCES_IDS.indexOf(neighbor):atTable?HISTORY_SOURCES_IDS.length:-1}
    progress={HISTORY_SOURCES_IDS.reduce((mask,id,i)=>read.includes(id)?mask|(1<<i):mask,done?8:0)}
    label={L('三つの資料ケースと年表机がある立体展示室','3D gallery with three source cases and a timeline table','3つの しりょうと ねんぴょうの つくえが ある 3Dの へや')}
    fallback={<svg className="island-history-floor" viewBox="0 0 280 240" role="img" aria-label={L('三つの資料ケースと年表机がある展示室','Gallery with three source cases and a timeline table','3つの しりょうと ねんぴょうの つくえが ある へや')}>
    <rect width="280" height="240" fill="#c9b8a6" rx="13"/>
    {Array.from({length:42},(_,i)=><rect key={i} x={i%7*40+1} y={Math.floor(i/7)*40+1} width="38" height="38" rx="4" fill={i%7===HISTORY_ENTRY.x?'#a9c1a8':i%2?'#ded1b7':'#e9dec9'}/>)}
    <path d="M14 12H266" stroke="#a18a78" strokeWidth="7" strokeLinecap="round"/>
    {HISTORY_SOURCES_IDS.map(id=>{const q=HISTORY_CASES[id],seen=read.includes(id);return <g key={id} transform={'translate('+(q.x*40)+' '+(q.z*40)+')'}>
     <rect x="2" y="1" width="36" height="37" rx="6" fill={seen?'#c4ae8a':'#afa28d'} stroke={id===neighbor?'#496c64':'#eee4ce'} strokeWidth={id===neighbor?2.5:1.2}/>
     <svg x="1" y="1" width="38" height="32" viewBox="0 0 60 48"><HistoryArtifact id={id}/></svg>
    </g>;})}
    <g data-history-timeline-marker transform={'translate('+(HISTORY_TABLE.x*40)+' '+(HISTORY_TABLE.z*40)+')'}>
     <rect x="3" y="6" width="34" height="29" rx="5" fill="#9a735a"/><path d="M7 12h26v13H7z" fill="#f4dfb0"/>
     <path d="M9 19h21m-17-3v6m6-6v6m6-6v6" stroke="#9b8065" strokeWidth="1.4"/>
    </g>
    <rect x={HISTORY_ENTRY.x*40+3} y={HISTORY_ENTRY.z*40+3} width="34" height="33" rx="6" fill="#8fa192"/>
    <g transform={'translate('+(p.x*40+20)+' '+(p.z*40+20)+')'} aria-hidden="true">
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={0} z={0}/>
    </g>
   </svg>}/>
   <IslandStick disabled={paused} label={L('歴史展示室を歩く','Walk in the history gallery','れきし てんじしつを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-history-content">
   <p>{L('この展示は島の世界観を描いた架空の資料です。三つを調べ、手がかりから昔の出来事の順番を考えよう。','These fictional sources tell the history of the game island. Read the three clues and decide what happened first.','この しりょうは ゲームの しまの おはなしだよ。3つの てがかりから、むかしの じゅんばんを かんがえよう。')}</p>
   <p><BookOpen size={16}/> {L('読んだ資料','Evidence read','よんだ しりょう')} <strong data-history-read={read.length}>{read.length} / 3</strong></p>
   {!neighbor&&!atTable&&<p>{L('資料ケースか年表机の隣まで歩いてください。','Walk beside a source case or the timeline table.','しりょうか ねんぴょうの つくえの となりまで あるこう。')}</p>}
   {neighbor&&<button type="button" data-history-inspect={neighbor} onClick={()=>{const r=onAction(pose.current,{kind:'read',source:neighbor});setNotice(r);if(r==='read'||r==='saved')setObserved(neighbor);}}><Search size={16}/>{L('資料を読む','Read this source','しりょうを よむ')} · {HISTORY_SOURCES[neighbor].name[lang]}</button>}
   {displayed&&<article className="island-history-evidence" data-history-evidence={displayed}>
    <HistoryArtifact id={displayed}/><div><h4>{HISTORY_SOURCES[displayed].name[lang]}</h4><p>{HISTORY_SOURCES[displayed].clue[lang]}</p></div>
   </article>}
   {atTable&&<div className="island-history-table" data-history-table={done?'saved':'draft'}>
    <h4>{L('港と島の年表','Harbor and island timeline','みなとと しまの ねんぴょう')}</h4>
    <p>{L('資料を古い順に並べよう。','Arrange the events from oldest to newest.','ふるい じゅんに ならべよう。')}</p>
    <ol>{(done?HISTORY_SOURCES_IDS:arrangement).map((id,i)=><li key={id} data-history-item={id}>
     <HistoryArtifact id={id}/><span><b>{HISTORY_SOURCES[id].name[lang]}</b><small>{read.includes(id)?HISTORY_SOURCES[id].evidence[lang]:L('未確認の資料','Unread source','まだ よんでいない')}</small></span>
     {!done&&<div className="island-history-order">
      <button type="button" disabled={i===0} data-history-up={id} aria-label={L(HISTORY_SOURCES[id].name[0]+'を前へ','Move '+HISTORY_SOURCES[id].name[1]+' earlier',HISTORY_SOURCES[id].name[2]+'を まえへ')} onClick={()=>swap(i,-1)}><ArrowUp size={17}/></button>
      <button type="button" disabled={i===2} data-history-down={id} aria-label={L(HISTORY_SOURCES[id].name[0]+'を後ろへ','Move '+HISTORY_SOURCES[id].name[1]+' later',HISTORY_SOURCES[id].name[2]+'を うしろへ')} onClick={()=>swap(i,1)}><ArrowDown size={17}/></button>
     </div>}
    </li>)}</ol>
    {done?<strong>{L('年表に記録済み','Timeline saved','ねんぴょうを ほぞんしたよ')}</strong>:
     <button type="button" data-history-submit disabled={read.length!==3} onClick={()=>setNotice(onAction(pose.current,{kind:'timeline',order:arrangement}))}>{L('この順番で確かめる','Check this order','この じゅんばんで たしかめる')}</button>}
   </div>}
   <p role="status" data-history-status={notice??'idle'}>{notice&&statusText[notice][lang]}</p>
   <button type="button" data-history-back onClick={()=>{stop();onBack();}}><ArrowLeft size={16}/>{L('博物館に戻る','Back to museum','はくぶつかんに もどる')}</button>
  </div>
 </section>;
}
