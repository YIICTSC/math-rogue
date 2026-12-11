import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Frame,Palette,ScanEye} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import {ART_ENTRY,ART_CURATOR,ART_FRAMES,artWalkable,byArt,type MuseumArtAction,type MuseumArtCode} from './museumArtActions';
import {ART_IDS,ISLAND_ART,type IslandArt} from './museumArtData';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import './islandLibrary.css';
const keys:Record<string,readonly[number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const messages:Record<MuseumArtCode,readonly[string,string,string]>={
 mounted:['作品を展示しました。額のそばへ歩いて鑑賞できます。','Artwork hung. Walk over to the frame to look closer.','さくひんを かざしたよ。がくの そばまで あるこう。'],
 studied:['観察カードに記録しました。','Saved to the observation card.','かんさつカードに きろくしたよ。'],
 already:['この作品は記録済みです。','This artwork is already recorded.','もう きろくしてあるよ。'],
 empty:['この額にはまだ作品がありません。','This frame is still empty.','まだ かざっていないよ。'],
 far:['受付または作品のそばへ歩いてください。','Walk beside the curator or the artwork.','うけつけか さくひんの となりまで あるこう。'],
 unavailable:['今は操作できません。','This action is unavailable.','いまは できないよ。'],
 stale:['記録が変わりました。島を開き直してください。','The save changed. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'],
 'save-failed':['保存できませんでした。展示とカードは元のままです。','Could not save. Displays and cards are unchanged.','ほぞんできなかったよ。てんじも カードも そのままです。'],
};
function Artwork({id,lang,x,y,width,height}:{id:IslandArt;lang:0|1|2;x?:number;y?:number;width?:number;height?:number}){
 const {title,tones:[a,b,c]}=ISLAND_ART[id];
 return <svg viewBox="0 0 120 75" x={x} y={y} width={width} height={height} role="img" aria-label={title[lang]} data-island-art-image={id}>
  {id==='ribbon'?<>
   <rect width="120" height="75" fill={a}/><path d="M69 0c-41 20 0 30-18 46L16 75H75c27-31 24-42 5-55q-12-12 9-20" fill={b}/>
   <path d="M6 51 113 16l5 15L12 65z" fill={c}/><path d="M17 55 110 26M28 48l4 12m11-17 4 12m12-18 4 12m11-17 4 12m11-18 4 12" stroke="#f9ecbd" strokeWidth="2"/>
   <path d="M8 15l14-10 13 11zm80 42 18-13 8 18z" fill="#4e806b"/>
  </>:id==='window'?<>
   <rect width="120" height="75" fill={a}/><path d="M7 66 28 42 44 54 63 35 82 55 103 40 120 55v20H0z" fill={b}/>
   <circle cx="20" cy="18" r="2" fill={c}/><circle cx="49" cy="12" r="4" fill={c}/><circle cx="91" cy="26" r="3" fill={c}/>
   <path d="M59 0v75M0 39h120" stroke="#d39887" strokeWidth="2"/><path d="M4 3h112v69H4z" fill="none" stroke="#e8c693" strokeWidth="3"/>
  </>:id==='orchard'?<>
   <rect width="120" height="75" fill={a}/>{[0,1,2,3,4,5].map((n)=>{const xx=14+n%3*36,yy=23+Math.floor(n/3)*35;return <g key={n} transform={`translate(${xx} ${yy})`}>
    <path d="M0-7q5-15 13-11 1 7-13 11" fill={b}/><path d="M-10-9q7-4 11 1 9-6 14 2 8 13-5 19-7 4-10 0-10 4-13-6-3-8 3-16z" fill={n===4?'#f0d077':c}/><path d="M-6-5l-4 9m12-9-3 12" stroke="#eedac0" strokeWidth="1" opacity=".56"/>
   </g>;})}
  </>:<>
   <rect width="120" height="75" fill={a}/><path d="M2 62Q9 22 50 18l17 8 34-18q15 13 17 38l-10 19H6z" fill={c}/>
   <path d="M18 62q16-22 43-21 24 2 43-19" fill="none" stroke="#f8e7bd" strokeWidth="6"/>
   {[ [32,39],[54,28],[77,31],[96,17] ].map(([xx,yy],i)=><g transform={`translate(${xx} ${yy})`} key={i}><rect x="-7" y="-3" width="14" height="12" rx="1" fill="#f8dcb0"/><path d="M-9-2 0-11l9 9z" fill={b}/><path d="M-1 4h3v5h-3z" fill="#755b67"/></g>)}
   <path d="M87 58l7-12 7 12-7-3z" fill="#345d61"/>
  </>}
 </svg>;
}
type Props={state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;onAction:(p:IslandPoint,a:MuseumArtAction)=>MuseumArtCode;onBack:()=>void};
export function IslandMuseumArt({state,lang,paused,lowQuality,onAction,onBack}:Props){

 const exitThroughDoor=useIslandIndoorDoor(ART_ENTRY,onBack); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [pos,setPos]=useState<IslandPoint>(ART_ENTRY),actual=useRef<IslandPoint>(ART_ENTRY),stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const [view,setView]=useState<IslandArt>(),[review,setReview]=useState<IslandArt>(),[notice,setNotice]=useState<MuseumArtCode>();
 const originals=useRef<HTMLDivElement>(null),[artSources,setArtSources]=useState<readonly string[]>();
 useEffect(()=>{
  // The displayed paint and the close-up are the same four in-repo SVG works.
  const elements=originals.current?.querySelectorAll('svg[data-island-art-image]');
  if(!elements||elements.length!==ART_IDS.length)return;
  const serializer=new XMLSerializer();
  setArtSources(Array.from(elements,el=>{
   const image=el.cloneNode(true) as SVGElement;
   image.setAttribute('width','240');image.setAttribute('height','150');
   return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(serializer.serializeToString(image));
  }));
 },[]);
 const current=movementCell(pos),mounted=state.museumArt?.mounted??[],studied=state.museumArt?.studied??[];
 const nearby=ART_FRAMES.find(f=>byArt(pos,f)),curator=byArt(pos,ART_CURATOR),blocked=paused||!!review||!!view;
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 useEffect(()=>{
  if(blocked){stop();return;}
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{
   if(!Object.hasOwn(keys,e.code)||e.altKey||e.metaKey||e.ctrlKey)return;e.preventDefault();pressed.current.add(e.code);
  };
  const up=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
  const tick=(t:number)=>{
   const dt=Math.max(0,Math.min(.05,(t-last)/1000));last=t;let x=0,z=0;
   for(const k of pressed.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z),p=actual.current;
   if(v.x||v.z){if(exitThroughDoor(p,v.x*dt*3.2,v.z*dt*3.2))return;const n=sweepFreeMovement(p,v.x*dt*3.2,v.z*dt*3.2,artWalkable);if(n.x!==p.x||n.z!==p.z){actual.current=n;setPos(n);}}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[blocked]);
 const act=(a:MuseumArtAction)=>{const r=onAction(actual.current,a);setNotice(r);return r;};
 return <section className="island-art-room" data-island-art-gallery data-art-position={current.x+','+current.z} data-art-pose={pos.x.toFixed(3)+','+pos.z.toFixed(3)}>
  <div className="island-art-stage">
   <div ref={originals} hidden aria-hidden="true">{ART_IDS.map(id=><Artwork key={id} id={id} lang={0}/>)}</div>
   <strong role="heading" aria-level={3} tabIndex={-1} data-museum-wing-heading>{L('島の美術展示室','Island art gallery','しまの びじゅつ てんじしつ')}</strong>
   <IslandRetailRoom3d kind="artGallery" point={pos} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear}
    look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} lowQuality={lowQuality} artwork={artSources}
    active={nearby?ART_IDS.indexOf(nearby.id):-1} progress={ART_IDS.reduce((mask,id,i)=>mounted.includes(id)?mask|(1<<i):mask,0)}
    label={L('学芸員と島の原画がある展示室','Gallery with a curator and island originals','がくげいいんと しまの げんがが ある へや')}
    fallback={<svg viewBox="0 0 360 240" role="img" aria-label={L('展示額と学芸員の受付','Gallery frames and curator desk','てんじがくと がくげいいんの うけつけ')}>
    <rect width="360" height="240" rx="12" fill="#bb9278"/>
    {Array.from({length:54},(_,i)=><rect key={i} x={i%9*40+1} y={Math.floor(i/9)*40+1} width="38" height="38" rx="4" fill={(i+Math.floor(i/9))%2?'#ecd0af':'#e1be9b'}/>)}
    <rect x="16" y="15" width="328" height="33" rx="5" fill="#8ca99b"/>
    <path d="M141 156h78v77h-78z" fill="#ac745e"/><path d="M146 162h68v65h-68z" fill="none" stroke="#efd3a8" strokeDasharray="3 2"/>
    {ART_FRAMES.map(f=><g key={f.id} transform={`translate(${f.x*40+20} ${f.z*40+20})`} data-art-frame={f.id} data-mounted={mounted.includes(f.id)}>
     <rect x="-19" y="-14" width="38" height="29" rx="4" fill="#664d47"/><rect x="-17" y="-12" width="34" height="25" rx="2" fill="#ead9b2"/>
     {mounted.includes(f.id)&&<Artwork id={f.id} lang={lang} x={-15} y={-10} width={30} height={19}/>}
     <rect x="-6" y="12" width="12" height="3" fill="#c68f65"/>
    </g>)}
    <g transform="translate(180 140)"><rect x="-24" y="-13" width="48" height="28" rx="5" fill="#6c8577"/><rect x="-23" y="-15" width="46" height="8" rx="3" fill="#cbaf8a"/>
     <circle cy="-24" r="8" fill="#eabe9d"/><path d="M-8-26q8-10 16 0" fill="#695b65"/></g>
    <IslandIndoorMarker avatar={state.avatar} lang={lang} x={pos.x*40+20} z={pos.z*40+20}/>
   </svg>}/>
   <IslandStick disabled={blocked} label={L('展示室を歩く','Walk in the art gallery','てんじしつを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-art-content">
   <div className="island-library-strip"><b>{L('展示','Displayed','てんじ')} {mounted.length}/4</b><b>{L('観察カード','Observation cards','かんさつカード')} {studied.length}/4</b></div>
   <p>{L('学芸員のアオ：島の暮らしを描いたオリジナル作品を、展示して見比べよう。','Curator Ao: Hang these original pictures of island life, then look at them side by side.','がくげいいんの アオ：しまの くらしを えがいた えを かざして、くらべよう。')}</p>
   {!curator&&!nearby&&<p>{L('受付か、額のそばへ歩こう。','Walk beside the desk or a frame.','うけつけか がくの そばへ あるこう。')}</p>}
   {curator&&<ul>{ART_IDS.map(id=><li key={id}><strong>{ISLAND_ART[id].title[lang]}</strong>
    <button type="button" data-art-mount={id} disabled={mounted.includes(id)||!!review} onClick={()=>{stop();setReview(id);setNotice(undefined);}}>
     <Frame size={16}/>{mounted.includes(id)?L('展示中','Displayed','てんじちゅう'):L('展示を準備','Prepare display','てんじの じゅんび')}</button></li>)}</ul>}
   {review&&<article className="island-art-card"><h3>{ISLAND_ART[review].title[lang]}</h3>
    <p>{L('博物館の貸出作品として展示します。材料・コイン・エネルギーは使いません。','Hang this museum loan, with no item, coin or energy cost.','はくぶつかんが かしてくれる えを かざすよ。ざいりょう・コイン・エネルギーは いらないよ。')}</p>
    <button type="button" data-art-confirm onClick={()=>{const r=act({kind:'mount',id:review});if(r!=='save-failed')setReview(undefined);}}>{L('展示する','Hang artwork','かざす')}</button>
    <button type="button" autoFocus data-art-cancel onClick={()=>setReview(undefined)}>{L('やめる','Cancel','やめる')}</button>
   </article>}
   {nearby&&mounted.includes(nearby.id)&&!view&&<button type="button" data-art-inspect={nearby.id} onClick={()=>{stop();setView(nearby.id);setNotice(undefined);}}>
    <ScanEye size={17}/>{L('作品をよく見る','Look closely','えを よく みる')} · {ISLAND_ART[nearby.id].title[lang]}</button>}
   {view&&<article className="island-art-card" data-art-inspected={view}><h3><Palette size={17}/>{ISLAND_ART[view].title[lang]}</h3>
    <small>{ISLAND_ART[view].medium[lang]}</small><Artwork id={view} lang={lang}/>
    <p>{ISLAND_ART[view].observe[lang]}</p>
    <button type="button" data-art-observe={view} disabled={studied.includes(view)} onClick={()=>act({kind:'observe',id:view})}>
     <ScanEye size={17}/>{studied.includes(view)?L('記録済み','Recorded','きろくずみ'):L('観察カードに記録','Record observation','かんさつカードに きろく')}</button>
    <button type="button" data-art-close-inspection onClick={()=>setView(undefined)}>{L('額の前に戻る','Back to the frame','がくの まえへ もどる')}</button>
   </article>}
   <p role="status" data-art-result={notice??''}>{notice?messages[notice][lang]:''}</p>
   <button type="button" data-art-leave onClick={()=>{stop();onBack();}}><ArrowLeft size={17}/>{L('博物館へ戻る','Back to museum','はくぶつかんへ もどる')}</button>
  </div>
 </section>;
}
