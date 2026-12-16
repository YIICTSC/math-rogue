import type {VoyageDestination} from './islandVoyages';
import {IslandVoyageBoard} from './IslandVoyage';
import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Music2,Compass,Ship} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import type {IslandPoint,IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {HARBOR_NAME,BUOYS,BUOY_IDS,harborRound,checkBuoyCourse,type Buoy} from './islandHarborData';
import {bambooBoarding} from './islandBambooLedger';
import './islandMuseumDinosaur.css';
import './islandHarbor.css';
const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
export function IslandHarbor({state,lang,paused,lowQuality,sound,notice,onBoard,onVoyage}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;notice?:string;onBoard:()=>void;onVoyage?:(d:VoyageDestination)=>void;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const round=harborRound(state),active=[0,1,2].find(i=>atRetailStand(point,i))??-1;
 const boarding=bambooBoarding(state);
 const [course,setCourse]=useState<Buoy[]>([]),[checked,setChecked]=useState<'charted'|'try-again'|'incomplete'>(),[review,setReview]=useState(false);
 useEffect(()=>{setCourse([]);setChecked(undefined);setReview(false);},[round.key,paused,active]);
 const labels=[L('案内','Information','あんない'),L('航路の地図','Route map','ふねの ちず'),L('乗船口','Boarding gate','のりば')];
 const buoyLabel=(id:Buoy)=>BUOYS[id].symbol+' '+BUOYS[id].labels[lang];
 const sailInfo=boarding.code==='already-sailed'?L('今日はもう出航しました。また明日。','You have already sailed today. Try again tomorrow.','きょうは もう ふねに のったよ。また あした。')
  :boarding.code!=='ready'?L('今は出航できません。','Departure is not available now.','いまは ふねに のれないよ。')
  :L('行き先は竹の小島。運賃はかかりません。','Bamboo Islet is the destination. There is no fare.','いきさきは たけの こじま。おかねは かからないよ。');
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!round.deskOpen){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound,round.deskOpen]);
 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused||!round.deskOpen)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=[61,66,69,73,71,69,66,64,61],start=ctx.currentTime+.06;
   notes.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*.32;
    o.type=i%3===0?'triangle':'sine';o.frequency.value=440*2**((n-69)/12);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.042,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+.48);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.50);
    if(i===notes.length-1)o.onended=()=>{if(audio.current===ctx){stopTheme();setPlaying(false);}};
   });
   void ctx.resume().catch(()=>{if(audio.current===ctx){stopTheme();setPlaying(false);}});
  }catch{stopTheme();setPlaying(false);}
 }
 useEffect(()=>{
  const clear=()=>{held.current.clear();stick.current={x:0,z:0};};clear();if(paused)return;
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held.current.add(e.code);};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  const loop=(time:number)=>{
   const dt=Math.min(.045,(time-last)/1000);last=time;let x=0,z=0;
   for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pos.current,v.x*dt*3.05,v.z*dt*3.05))return;const next=sweepFreeMovement(pos.current,v.x*dt*3.05,v.z*dt*3.05,retailWalkable);if(next!==pos.current){pos.current=next;setPoint(next);}}
   frame=requestAnimationFrame(loop);
  };
  frame=requestAnimationFrame(loop);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[paused]);



 return <section className="island-dino-wing island-camp island-harbor" data-island-harbor data-harbor-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-harbor-station={active}>
  <div className="island-dino-stage"><b>{HARBOR_NAME[lang]}</b>
   <IslandRetailRoom3d kind="harbor" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} point={point} active={active} lowQuality={lowQuality}
    label={L('船と待合所の3D表示','3D pier and waiting room','ふねと まちあいしょ')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('船着き場の平面図','Pier floor plan','ふなつきばの ちず')}>
     <rect width="350" height="270" rx="14" fill="#e6c7a0"/><path d="M0 0H350V53H0Z" fill="#60a6ae"/><path d="M228 41l12-15h58l10 15z" fill="#fbede2"/>
     {[1,3,5].map((x,i)=><g key={x}><rect x={x*50} y={47} width="50" height="55" rx="9" fill={active===i?'#f3cd78':'#396d81'}/><text x={x*50+25} y={80} textAnchor="middle" fill={active===i?'#3e3022':'#fff7e3'}>{i+1}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
    </svg>}/>
   <IslandStick disabled={paused} label={L('船着き場を歩く','Walk around the pier','ふなつきばを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>{L('案内 07:00–20:00','Desk 07:00–20:00','あんない 07:00–20:00')}</b><b><Compass size={16}/>{round.chart.title[lang]}</b></div>
   <ol className="island-camp-steps">{labels.map((name,i)=><li key={i} aria-current={active===i?'step':undefined}><span>{i+1}</span>{name}</li>)}</ol></IslandFacilityNotes>
   <IslandFacilityMenu status={notice&&<p data-harbor-notice role="status">{notice}</p>} lang={lang} rows={labels} nearby={active}>{()=><>{active===0&&<div className="island-dino-card">
    {round.deskOpen?<p>{L('案内役のしおり：竹の小島へは乗船口から。地図ではブイを読む練習もできるよ。','Shiori: Board for Bamboo Islet at the gate, or practice reading buoys at the map.','しおり：たけの こじまへは のりばから。ちずで ブイを よむ れんしゅうも できるよ。')}</p>:
     <p>{L('案内所の受付は終了しました。乗船口は利用できます。','The information desk is closed. The boarding gate still operates.','あんないは おわりました。のりばは つかえるよ。')}</p>}
    <p>{L('1日に1回。採った竹は本島へ帰ったときに持ち物に入ります。','One voyage per day. Gathered bamboo is added to your bag when you return.','ふねは 1にち 1かい。とった たけは かえったときに もちものに はいるよ。')}</p>
   </div>}
   {active===1&&<div className="island-dino-card" data-harbor-chart>
    <h3>{L('ブイを順に選ぼう','Follow the buoys in order','ブイを じゅんに えらぼう')}</h3>
    <p>{L('岸から沖へ、地図の並びと同じ順に。練習は乗船の条件ではありません。','Match the chart from shore to sea. Practice is optional, not a boarding condition.','きしから おきへ、ちずと おなじ じゅんに。れんしゅうを しなくても のれるよ。')}</p>
    <p className="harbor-course" data-harbor-course>{round.chart.course.map(buoyLabel).join(' → ')}</p>
    <div className="harbor-picks">{BUOY_IDS.map(id=><button type="button" key={id} data-harbor-buoy={id} disabled={paused||course.includes(id)} onClick={()=>{setCourse([...course,id]);setChecked(undefined);}}>{buoyLabel(id)}</button>)}</div>
    <p aria-live="polite" data-harbor-selected>{course.map(buoyLabel).join(' → ')||L('まだ選んでいません','None selected','まだ えらんで いないよ')}</p>
    <div className="harbor-picks">
     <button type="button" data-harbor-check disabled={course.length!==3||paused} onClick={()=>setChecked(checkBuoyCourse(round.season,course))}>{L('確かめる','Check route','たしかめる')}</button>
     <button type="button" data-harbor-reset onClick={()=>{setCourse([]);setChecked(undefined);}}>{L('選び直す','Start again','えらびなおす')}</button>
    </div>
    {checked&&<p data-harbor-result={checked} role="status">{checked==='charted'?L('岸から沖へ、順番どおりです！','Correct: from shore to sea!','きしから おきへ、じゅんばんどおり！'):L('地図の先頭からもう一度見てみよう。','Try again, beginning at the shore on the chart.','ちずの はじめから みてみよう。')}</p>}
   </div>}
   {active===2&&<div className="island-dino-card" data-harbor-boarding={boarding.code}>
    <h3>{labels[2]}</h3><p>{sailInfo}</p>{onVoyage&&<IslandVoyageBoard lang={lang} state={state} transport="boat" onSail={d=>{if(!paused&&atRetailStand(pos.current,2))onVoyage(d);}} disabled={paused}/>}
    {boarding.code==='ready'&&(!review?<button type="button" data-harbor-review disabled={paused} onClick={()=>setReview(true)}>{L('竹の小島行きを確認','Review the Bamboo Islet trip','たけの こじまゆきを たしかめる')}</button>:
     <div className="harbor-picks">
      <p>{L('出航するまでは取り消せます。','You can still cancel before boarding.','ふねに のるまえは やめられるよ。')}</p>
      <button type="button" data-island-bamboo-depart disabled={paused} onClick={()=>{if(!paused&&atRetailStand(pos.current,2))onBoard();}}><Ship size={16}/>{L('竹の小島へ出航する','Depart for Bamboo Islet','たけの こじまへ しゅっぱつ')}</button>
      <button type="button" data-harbor-cancel onClick={()=>setReview(false)}>{L('やめる','Cancel','やめる')}</button>
     </div>)}
   </div>}
   {active<0&&<p>{L('左から案内、航路の地図、乗船口です。行きたい窓口まで歩こう。','Walk up to the information desk, route map, or boarding gate.','あんない、ふねの ちず、のりばが あるよ。すきな ところまで あるこう。')}</p>}</>}</IslandFacilityMenu>

   <button type="button" data-harbor-music disabled={!round.deskOpen||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('船着き場の曲を聴く','Play the pier theme','ふなつきばの おんがくを きく')}</button>
  </div>
 </section>;
}
