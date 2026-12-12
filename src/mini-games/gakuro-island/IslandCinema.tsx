import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Film as FilmIcon,Music2} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {getConditions,type IslandState,type IslandPoint} from './engine';
import {CivicStaffMarker,IslandCivicSeason} from './IslandCivicSeason';
import {atProjector,CINEMA_ENTRY,CINEMA_PROJECTION_BOOTH,CINEMA_SEATS,cinemaOpen,cinemaWalkable,featuredFilm,type CinemaResult} from './islandCinemaActions';
import {CINEMA_NAME,FILMS,FILM_IDS,type Film} from './islandCinemaData';
import './islandMuseumDinosaur.css';
import './islandCinema.css';

const keys:Record<string,[number,number]>={KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
const notices:Record<CinemaResult,readonly[string,string,string]>={
 recorded:['上映スタンプを保存しました。','Screening stamp saved.','じょうえい スタンプを ほぞんしたよ。'],
 replay:['もう一度上映しました。スタンプは取得済みです。','Replay complete. Stamp already earned.','もういちど みたよ。スタンプは もっているよ。'],
 order:['お話の順に並べて、もう一度上映してみよう。','Put the scenes in story order, then screen it again.','おはなしの じゅんに ならべて もういちど みよう。'],
 closed:['ただいま上映時間外です。','Screenings are closed now.','いまは じょうえい じかんの そとだよ。'],
 far:['中央の上映マークまで歩こう。','Walk to the screening mark in the center.','まんなかの じょうえい マークへ あるこう。'],
 unavailable:['上映できません。','Screening unavailable.','いまは みられないよ。'],
 stale:['島の記録が変わりました。開き直してください。','The save changed. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'],
 'save-failed':['保存できませんでした。並びはそのままなので、もう一度試せます。','Could not save. Your edit is kept for another try.','ほぞん できなかったよ。ならびは そのまま。もういちど ためせるよ。'],
};
function Clip({film,frame}:{film:Film;frame:number}){
 const sky=['#97d1ce','#697493','#dcad94'][frame];
 return <svg viewBox="0 0 80 44" aria-hidden="true"><rect width="80" height="44" fill={sky}/>
 {film==='boat'?<><path d="M0 28h80v16H0" fill="#4e8597"/><path d="M59 30l3-20h8l3 20z" fill="#fff0de"/><path d="M61 16h10" stroke="#a55762" strokeWidth="4"/>
 {frame===1&&<path d="M66 10L32 4v15z" fill="#fff1a1" opacity=".85"/>}<path d={'M'+(11+frame*11)+' 31h18l-5 6H4z'} transform={'translate('+(frame*7)+' 0)'} fill="#6a4c56"/></>:film==='kite'?<>
 <path d="M0 35Q31 26 80 36v8H0" fill="#639265"/><path d={'M32 36Q48 31 49 '+(19-frame*3)} fill="none" stroke="#fff3d4"/><path transform={'translate(49 '+(26-frame*6)+')'} d="M0-8l10 8L0 8-10 0z" fill="#d5686f"/></>:<>
 <rect y="30" width="80" height="14" fill="#5d5669"/>{[20,40,60].map(x=><g key={x}><path d={'M'+x+' 7v12'} stroke="#eed2a6"/><rect x={x-4} y="18" width="8" height="10" rx="2" fill={frame===0?'#a55f72':'#ffd879'}/></g>)}
 {frame===2&&[19,32,48,62].map(x=><circle key={x} cx={x} cy="35" r="3.3" fill="#fae3ba"/>)}</>}</svg>;
}
export function IslandCinema({state,lang,paused,lowQuality,sound,onScreen}:{state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;onScreen:(p:IslandPoint,id:Film,order:readonly number[])=>CinemaResult}){

 const exitThroughDoor=useIslandIndoorDoor(CINEMA_ENTRY); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [point,render]=useState(CINEMA_ENTRY),pose=useRef(CINEMA_ENTRY),held=useRef(new Set<string>()),stick=useRef({x:0,z:0});
 const [film,select]=useState<Film>(()=>featuredFilm(state)),[order,cut]=useState<number[]>([]),[preview,show]=useState(-1),[screening,setScreening]=useState(false),[result,status]=useState<CinemaResult>();
 const music=useRef<AudioContext|null>(null),[playing,setPlaying]=useState(false);
 const ready=atProjector(point),open=cinemaOpen(state),movie=FILMS[film],today=featuredFilm(state),watched=state.cinemaLog?.watched??[];
 const stopMusic=()=>{const context=music.current;music.current=null;if(context)void context.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!open){stopMusic();setPlaying(false);}return stopMusic;},[paused,sound,open]);
 function scoreMusic(){
  if(playing){stopMusic();setPlaying(false);return;}
  if(!sound||paused||!open)return;
  try{
   const ctx=new AudioContext();music.current=ctx;setPlaying(true);
   const notes=[60,64,67,69,71,67,64,62,60],start=ctx.currentTime+.045;
   notes.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*.25;
    o.type='sine';o.frequency.value=440*2**((n-69)/12);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.065,t+.035);g.gain.exponentialRampToValueAtTime(.001,t+.37);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.4);
    if(i===notes.length-1)o.onended=()=>{if(music.current===ctx){stopMusic();setPlaying(false);}};
   });
   void ctx.resume().catch(()=>{if(music.current===ctx){stopMusic();setPlaying(false);}});
  }catch{stopMusic();setPlaying(false);}
 }
 useEffect(()=>{
  const clear=()=>{held.current.clear();stick.current={x:0,z:0};};
  clear();if(paused)return;
  const down=(e:KeyboardEvent)=>{if(Object.hasOwn(keys,e.code)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();held.current.add(e.code);}};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  let frame=0,last=performance.now();
  const draw=(now:number)=>{const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;let x=0,z=0;for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pose.current,v.x*dt*3.05,v.z*dt*3.05))return;const p=sweepFreeMovement(pose.current,v.x*dt*3.05,v.z*dt*3.05,cinemaWalkable);pose.current=p;render(p);}
   frame=requestAnimationFrame(draw);
  };
  frame=requestAnimationFrame(draw);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[paused]);
 return <section className="island-dino-wing island-cinema" data-island-cinema data-cinema-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-cinema-ready={ready} data-cinema-records={watched.length} data-cinema-open={open}>
   <div className="island-dino-stage"><b>{CINEMA_NAME[lang]}</b>
    <IslandRetailRoom3d kind="cinema" owner={state} avatar={state.avatar} point={point} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} staffVisible={open} active={ready?FILM_IDS.indexOf(film):-1} progress={ready?preview+1:0} lowQuality={lowQuality} label={L('客席とスクリーンのある3D映画館','3D cinema with seats and screen','きゃくせきと スクリーンのある 3Dえいがかん')}
     fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('映画館の平面図','Cinema floor plan','えいがかんの ちず')}><rect width="350" height="270" rx="13" fill="#53436b"/><rect x="22" y="16" width="306" height="28" rx="7" fill={preview>=0?movie.tone:'#cddde3'}/>
       <rect x="109" y="51" width="132" height="205" rx="5" fill="#992e62" opacity=".65"/>
       {CINEMA_SEATS.map(({x,z})=><rect key={x+':'+z} x={x*50+5} y={z*45+4} width="40" height="33" rx="8" fill="#c46583"/>)}
       <g aria-hidden="true" transform={'translate('+(CINEMA_PROJECTION_BOOTH.x*50+25)+' '+(CINEMA_PROJECTION_BOOTH.z*45+20)+')'}>
        <rect x="-14" y="-10" width="28" height="21" rx="4" fill="#95769f" stroke="#302736" strokeWidth="2"/>
        <circle cx="-6" cy="-11" r="5" fill="#edc583"/><circle cx="6" cy="-11" r="5" fill="#edc583"/>
       </g>
       <rect x="157" y="140" width="36" height="30" rx="6" fill={ready?'#f3c979':'#a65478'} stroke="#f3d49b" strokeWidth="2" strokeDasharray={ready?undefined:'4 2'}/>
       {open&&<CivicStaffMarker kind="cinema" tile={50}/>}
       <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+20}/>
     </svg>}/>
     <IslandStick disabled={paused} label={L('映画館を歩く','Walk in cinema','えいがかんを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
   </div>
   <div className="island-dino-content"><IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={14}/>10:00–20:00</b><b>{L('上映スタンプ','Screening stamps','じょうえい スタンプ')} {watched.length}/3</b></div>
    <p>{L('映写係のこはく：今日のおすすめは','Kohaku, projectionist: Today’s feature is','えいしゃがかりの こはく：きょうの おすすめは')} <b data-cinema-feature={today}>{FILMS[today].title[lang]}</b></p>
    </IslandFacilityNotes>
   <IslandFacilityMenu status={result&&<p role="status" data-cinema-result={result}>{notices[result][lang]}</p>} lang={lang} rows={[{id:'edit',label:L('上映・編集','Edit and screen','えいがを つくる')},...(open&&!paused&&!screening?[{id:'season',label:L('季節のおはなしクイズ','Seasonal quiz','きせつの クイズ'),independent:true}]:[])]}>{category=>category===1?<> {open&&!paused&&!screening&&<IslandCivicSeason kind="cinema" season={getConditions(state).season} lang={lang}/>} </>:<>{!open?<p>{notices.closed[lang]}</p>:!ready?<p>{notices.far[lang]}</p>:<div className="island-dino-card">
     <h3><FilmIcon size={17}/>{L('3コマを編集して上映','Edit and screen three scenes','3コマを ならべて みよう')}</h3>
     <div className="island-path-tools">{FILM_IDS.map(id=><button type="button" key={id} disabled={paused} data-cinema-film={id} aria-pressed={film===id} onClick={()=>{select(id);cut([]);show(-1);setScreening(false);status(undefined);}}>{FILMS[id].title[lang]}</button>)}</div>
     <p>{L('絵をお話の順番で選ぼう。選んだ絵は映写スクリーンで確認できます。','Choose the pictures in story order. The screen previews the last one you chose.','おはなしの じゅんに えを えらぼう。スクリーンで えが みえるよ。')}</p>
     <div className="cinema-frames">{[2,0,1].map(i=><button key={i} type="button" data-cinema-frame={i} disabled={paused||order.includes(i)} onClick={()=>{cut([...order,i]);show(i);status(undefined);}}><Clip film={film} frame={i}/><span>{movie.scenes[i][lang]}</span>{order.includes(i)&&<b>{order.indexOf(i)+1}</b>}</button>)}</div>
     <div className="island-path-tools"><button type="button" data-cinema-run disabled={order.length!==3||paused} onClick={()=>{const r=onScreen(pose.current,film,order);status(r);if(r==='recorded'||r==='replay'){show(0);setScreening(true);}}}>{L('この順で上映','Screen this cut','この じゅんで みる')}</button>
      <button type="button" data-cinema-clear disabled={!order.length||paused} onClick={()=>{cut([]);show(-1);setScreening(false);status(undefined);}}>{L('並べ直す','Clear order','ならべなおす')}</button></div>
     {screening&&<aside className="cinema-screening" data-cinema-projection={preview}><Clip film={film} frame={preview}/><p><b>{preview+1}/3</b> {movie.scenes[preview][lang]}</p>
       <div className="island-path-tools"><button type="button" disabled={paused||preview===0} onClick={()=>show(preview-1)}>{L('前のコマ','Previous scene','まえの コマ')}</button><button type="button" data-cinema-next disabled={paused||preview>=2} onClick={()=>show(preview+1)}>{L('次のコマ','Next scene','つぎの コマ')}</button></div>
     </aside>}
    </div>}</>}</IslandFacilityMenu>
   {open&&<button type="button" disabled={!sound||paused} data-cinema-music aria-pressed={playing} onClick={scoreMusic}><Music2 size={15}/>{playing?L('音楽を止める','Stop theme','おんがくを とめる'):L('上映テーマを試聴','Play cinema theme','おんがくを きく')}</button>}

   </div>
  </section>;
}
