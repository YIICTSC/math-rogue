import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,BookOpen,RotateCw,Sparkles} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import IslandStick from './IslandStick';
import {SPACE_ENTRY,SPACE_EXHIBITS,SPACE_PLANETS,SPACE_STANDS,besideSpaceStand,spaceWalkable,type SpaceCode,type SpaceId} from './museumSpaceData';
import './islandMuseumDinosaur.css';
import './islandMuseumSpace.css';
type Lang=0|1|2;
const keys:Record<string,readonly[number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const notes:Record<SpaceCode,readonly[string,string,string]>={
 saved:['観察カードを保存しました。','Observation card saved.','かんさつカードを ほぞんしたよ。'],
 already:['この観察カードは記録済みです。','This card has already been recorded.','この カードは きろくずみだよ。'],
 wrong:['模型と説明を見比べて、もう一度。','Compare the model with its note and try again.','もけいと せつめいを くらべて、もういちど。'],
 far:['展示のそばまで歩いてください。','Walk beside the exhibit first.','てんじの そばまで あるこう。'],
 unavailable:['今は観察できません。','This exhibit is unavailable now.','いまは かんさつ できないよ。'],
 stale:['別の画面で記録が変わりました。開き直してください。','The record changed elsewhere. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'],
 'save-failed':['保存できなかったので、カードはそのままです。','Saving failed. Cards are unchanged.','ほぞん できなかったよ。カードは そのまま。'],
};
function View({id,mode,lang}:{id:SpaceId;mode:number;lang:Lang}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 if(id==='daylight'){
  const night=mode%2===1;
  return <div className="island-space-day" role="img" aria-label={L('太陽と地球の昼夜の模式図','Day and night diagram of the Sun and Earth','たいようと ちきゅうの ひる・よるの え')} data-space-view={night?'night':'day'}>
   <svg viewBox="0 0 272 105" aria-hidden="true">
    <rect width="272" height="105" rx="9" fill="#172844"/><circle cx="48" cy="52" r="26" fill="#ffc568"/>
    <path d="M91 29h49l-6-5m6 5-6 5m-43 19h49l-6-5m6 5-6 5m-43 19h49l-6-5m6 5-6 5" fill="none" stroke="#f7ce75" strokeWidth="2"/>
    <circle cx="197" cy="52" r="36" fill="#29426c"/>
    <path d="M197 16a36 36 0 0 0 0 72z" fill="#7fb8ca"/>
    <path d="M197 11v82" stroke="#c9e0ee" strokeDasharray="3 4"/>
    <circle cx={night?222:172} cy="52" r="5" fill="#fff7dd" stroke="#6a5036" strokeWidth="2"/>
   </svg><b>{night?L('印の場所：夜','Marked place: night','しるし：よる'):L('印の場所：昼','Marked place: day','しるし：ひる')}</b>
  </div>;
 }
 const samples=id==='worlds'?(mode%2===0?[2,3]:[4,5,6,7]):mode%2===0?[0,1,2,3]:[4,5,6,7];
 return <ol className="island-space-planets" data-space-view={mode%2===0?'inner':'outer'} aria-label={id==='worlds'?L('模型を比較','Compare the models','もけいを くらべる'):L('太陽からの順番','Order from the Sun','たいようからの じゅんばん')}>
  {samples.map(i=><li key={i}><i style={{background:SPACE_PLANETS[i][3]}} aria-hidden="true"/><span>{id==='orbit'?i+1+'. ':''}{SPACE_PLANETS[i][lang]}</span></li>)}
 </ol>;
}
export function IslandMuseumSpace({state,lang,low,paused,onRecord,onBack}:{state:IslandState;lang:Lang;low:boolean;paused:boolean;onRecord:(p:IslandPoint,id:SpaceId,answer:number)=>SpaceCode;onBack:()=>void}){

 const exitThroughDoor=useIslandIndoorDoor(SPACE_ENTRY,onBack); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [pos,setPos]=useState<IslandPoint>(SPACE_ENTRY),live=useRef<IslandPoint>(SPACE_ENTRY),held=useRef(new Set<string>()),stick=useRef({x:0,z:0});
 const [id,setId]=useState<SpaceId>(),[mode,setMode]=useState(0),[notice,setNotice]=useState<SpaceCode>();
 const stop=()=>{held.current.clear();stick.current={x:0,z:0};};
 const blocked=paused||!!id,near=SPACE_STANDS.find(q=>besideSpaceStand(pos,q)),seen=state.spaceLog?.seen??[];
 useEffect(()=>{
  if(blocked){stop();return;}
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.metaKey||e.altKey||e.ctrlKey)return;e.preventDefault();held.current.add(e.code);};
  const up=(e:KeyboardEvent)=>{held.current.delete(e.code);};
  const tick=(now:number)=>{
   const dt=Math.min(.05,(now-last)/1000);last=now;let x=0,z=0;
   for(const code of held.current){x+=keys[code][0];z+=keys[code][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   const prev=live.current;
   if(v.x||v.z){if(exitThroughDoor(prev,v.x*3.2*dt,v.z*3.2*dt))return;const next=sweepFreeMovement(prev,v.x*3.2*dt,v.z*3.2*dt,spaceWalkable);if(next.x!==prev.x||next.z!==prev.z){live.current=next;setPos(next);}}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[blocked]);
 const title=L('星めぐり展示室','Starlight Gallery','ほしめぐり てんじしつ'),record=id?SPACE_EXHIBITS[id]:undefined;
 return <section className="island-dino-wing island-space-wing" data-island-space data-space-pose={pos.x.toFixed(3)+','+pos.z.toFixed(3)} data-space-variant={mode}>
  <div className="island-dino-stage"><b role="heading" aria-level={3} tabIndex={-1} data-museum-wing-heading><Sparkles size={16} aria-hidden="true"/>{title}</b>
   <IslandRetailRoom3d kind="space" point={pos} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} active={near?SPACE_STANDS.indexOf(near):-1} progress={mode} lowQuality={low} label={title} fallback={
    <svg viewBox="0 0 350 270" role="img" aria-label={L('星めぐり展示室の地図','Starlight Gallery map','ほしめぐり てんじしつの ちず')}>
     <rect width="350" height="270" rx="13" fill="#304970"/>
     {Array.from({length:42},(_,i)=><rect key={i} x={i%7*50+1} y={Math.floor(i/7)*45+1} width="48" height="43" rx="4" fill={(i+Math.floor(i/7))%2?'#6580a3':'#586e95'}/>)}
     {SPACE_STANDS.map((q,i)=><g key={q.id}><rect x={q.x*50+1} y={q.z*45+2} width="48" height="41" rx="7" fill={near===q?'#99734e':'#35476e'}/><circle cx={q.x*50+25} cy={q.z*45+22} r={i===1?13:11} fill={['#72bdd2','#d8be90','#e09f6b'][i]}/><text x={q.x*50+25} y={q.z*45+26} textAnchor="middle" fontSize="11" fill="#162943">{i+1}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={pos.x*50+25} z={pos.z*45+22}/>
    </svg>}/>
   <IslandStick disabled={blocked} label={L('展示室を歩く','Walk in the gallery','てんじしつを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <h3>{title}</h3><p className="island-dino-count"><b data-space-cards={seen.length}>{L('観察カード','Observation cards','かんさつカード')} {seen.length}/3</b></p>
   <p>{L('案内係ヒカリ：模型のそばまで歩いて、昼と夜や惑星の違いを調べよう。','Guide Hikari: Walk to the models to explore day and night and compare planets.','あんないがかり ヒカリ：もけいの そばまで あるいて、ひると よるや わくせいの ちがいを しらべよう。')}</p>
   {!id&&near&&<button type="button" data-space-open={near.id} disabled={paused} onClick={()=>{stop();setId(near.id);setMode(0);setNotice(undefined);}}><BookOpen size={16}/>{SPACE_EXHIBITS[near.id].title[lang]}</button>}
   {id&&record&&<article className="island-dino-card"><h3>{record.title[lang]}</h3>
    <p>{record.detail[lang]}</p><View id={id} mode={mode} lang={lang}/>
    <button type="button" data-space-switch disabled={paused} onClick={()=>setMode(m=>1-m)}><RotateCw size={16}/>{id==='daylight'?L('地球を半回転','Turn Earth halfway','ちきゅうを はんぶん まわす'):L('内側・外側を切り替える','Switch inner and outer planets','うちがわ・そとがわを きりかえる')}</button>
    {!seen.includes(id)&&<><b>{record.question[lang]}</b><div className="island-space-options">{record.options.map((q,i)=><button type="button" key={i} data-space-answer={i} disabled={paused} onClick={()=>setNotice(onRecord(live.current,id,i))}>{q[lang]}</button>)}</div></>}
    {notice&&<p role="status" data-space-result={notice}>{notes[notice][lang]}</p>}
    <button type="button" data-space-close onClick={()=>{setId(undefined);setMode(0);setNotice(undefined);}}>{L('展示を閉じる','Close exhibit','てんじを とじる')}</button>
   </article>}
   <button type="button" data-space-back onClick={onBack}><ArrowLeft size={17}/>{L('博物館の展示案内へ','Back to museum galleries','はくぶつかんの てんじ あんないへ')}</button>
  </div>
 </section>;
}
