import {useEffect,useRef,useState} from 'react';
import {BookOpen,Hammer,Sparkles} from 'lucide-react';
import type {IslandState,Season} from './engine';
import {CivicStaffMarker} from './IslandCivicSeason';
import {IslandDiningTheme} from './IslandDiningTheme';
import {checkGuideHallProject,GUIDE_HALL_HOURS,GUIDE_HALL_PROJECTS,GUIDE_HALL_SEASON_ORDER,guideHallHours} from './islandGuideHallSeason';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {GUIDE_HALL_DOOR,GUIDE_HALL_FURNITURE,GUIDE_HALL_STATIONS,guideHallStation,walkGuideHall,type GuideHallStation} from './islandGuideHallLayout';

const KEYS:Record<string,readonly[number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};

export function IslandGuideHall({state,lang,mode,lowQuality,sound,paused,onUse}:{
 state:IslandState;lang:0|1|2;mode:GuideHallStation;lowQuality:boolean;sound:boolean;paused:boolean;onUse:(station:GuideHallStation)=>void;
}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [pose,setPose]=useState(GUIDE_HALL_DOOR);
 const point=useRef(GUIDE_HALL_DOOR),pad=useRef({x:0,z:0}),active=useRef(new Set<string>());
 const current=useRef(onUse);current.current=onUse;
 const station=guideHallStation(pose);
 const shift=guideHallHours(state),projectKey=shift.day+':'+shift.season;
 const [display,setDisplay]=useState<string>();
 const [project,setProject]=useState<string>();
 const model=shift.hasKeeper&&display===projectKey?GUIDE_HALL_SEASON_ORDER.indexOf(shift.season)+1:0;
 useEffect(()=>{
  if(!shift.hasKeeper){setProject(undefined);setDisplay(undefined);}
 },[shift.hasKeeper]);
 useEffect(()=>{
  if(station!=='workshop'||paused)setProject(undefined);
 },[station,paused]);
 const name=(id:GuideHallStation)=>id==='learningBoard'?L('まなび掲示板','Learning board','まなび けいじばん'):L('工作台','Workshop','こうさくだい');
 const useStation=(id:GuideHallStation)=>{if(!paused&&guideHallStation(point.current)===id){active.current.clear();pad.current={x:0,z:0};onUse(id);}};
 useEffect(()=>{
  const stop=()=>{active.current.clear();pad.current={x:0,z:0};};
  if(paused){stop();return;}
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||(e.target instanceof Element&&e.target.closest('input,select,textarea,[contenteditable=true]')))return;
   if(e.code==='KeyE'&&!e.repeat){
    const selected=guideHallStation(point.current);if(selected){e.preventDefault();stop();current.current(selected);}
   }else if(Object.hasOwn(KEYS,e.code)){
    e.preventDefault();active.current.add(e.code);
   }
  };
  const up=(e:KeyboardEvent)=>{active.current.delete(e.code);};
  const tick=(time:number)=>{
   const dt=Math.min(.05,Math.max(0,(time-last)/1000));last=time;
   let x=0,z=0;for(const key of active.current){x+=KEYS[key][0];z+=KEYS[key][1];}
   const v=limitMoveVector(Math.sign(x)+pad.current.x,Math.sign(z)+pad.current.z);
   if(v.x||v.z){
    const next=sweepFreeMovement(point.current,v.x*3.3*dt,v.z*3.3*dt,walkGuideHall);
    if(next.x!==point.current.x||next.z!==point.current.z){point.current=next;setPose(next);}
   }
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[paused]);
 return <div className="island-guide-hall" data-island-guide-hall={mode} data-guide-hall-pose={pose.x.toFixed(3)+','+pose.z.toFixed(3)} data-guide-hall-station={station}>
  <div className="island-guide-hall-stage">
   <IslandRetailRoom3d kind="guideHall" avatar={state.avatar} point={pose} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look}
    progress={model} staffVisible={shift.hasKeeper} active={station==='learningBoard'?0:station==='workshop'?1:-1} lowQuality={lowQuality} label={L('案内所の3D室内','3D resident services interior','あんないじょの 3Dしつない')}
    fallback={<svg viewBox="0 0 350 300" role="img" aria-label={L('案内所の間取り','Resident services floor plan','あんないじょの まどり')}>
     <rect width="350" height="300" fill="#57786a" rx="10"/>
     {Array.from({length:42},(_,i)=><rect key={i} x={i%7*50+1} y={Math.floor(i/7)*50+1} width="48" height="48" rx="5" fill={(i+Math.floor(i/7))%2?'#e0bd8d':'#edcf9e'}/>)}
     {GUIDE_HALL_FURNITURE.map(p=><rect key={p.kind+p.x} x={p.x*50+3} y={p.z*50+5} rx="5" width="44" height="39" fill={p.kind==='board'||p.kind==='counter'?'#578d78':'#92604c'}/>)}
     {(Object.keys(GUIDE_HALL_STATIONS) as GuideHallStation[]).map(k=>{
      const p=GUIDE_HALL_STATIONS[k];return <circle key={k} cx={p.x*50+25} cy={p.z*50+25} r="17" fill={station===k?'#f7e588':k==='learningBoard'?'#9ec8a3':'#d3a486'}/>;
     })}
     {shift.hasKeeper&&<CivicStaffMarker kind="guideHall" tile={50}/>}
     {model!==0&&<g data-guide-hall-map-model={shift.season} aria-hidden="true"><rect x="309" y="56" width="32" height="33" rx="5" fill="#f6dfae"/><text x="325" y="80" textAnchor="middle" fontSize="23">{['↗','▱','▤','✦'][model-1]}</text></g>}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={pose.x*50+25} z={pose.z*50+25}/>
    </svg>}/>
   <IslandStick label={L('案内所を歩く','Walk in resident services','あんないじょを あるく')} disabled={paused} onVector={(x,z)=>{pad.current={x,z};}}/>
  </div>
  <div className="island-guide-hall-panel">
   <div className="island-guide-hall-shift" data-guide-hall-open={shift.hasKeeper}>
    <span>{L('案内係 みちる','Guide Michiru','あんないの みちる')} · {GUIDE_HALL_HOURS[0]}:00–{GUIDE_HALL_HOURS[1]}:00</span>
    {shift.hasKeeper?<IslandDiningTheme kind="guideHall" lang={lang} enabled={!paused&&sound}/>:<small>{L('受付時間外。掲示板と工作台は使えます。','Desk closed. The board and workshop stay open.','うけつけは おやすみ。けいじばんと こうさくだいは つかえるよ。')}</small>}
   </div>
   <b>{L('案内所','Resident services','あんないじょ')}</b>
   <p>{L('左はまなび掲示板、右は工作台。近くへ歩いて、表示されるボタンか E キーで使えます。','The learning board is on the left and the workshop is on the right. Walk up and tap the action or press E.','ひだりは まなびけいじばん、みぎは こうさくだい。ちかくへ あるいて ボタンか E を おそう。')}</p>
   <p className="island-guide-hall-touch-hint">{L('近づくと使えます。','Walk up to use either station.','ちかづくと つかえるよ。')}</p>
   <div className="island-guide-hall-stations">
    <span><BookOpen size={17} aria-hidden="true"/>{name('learningBoard')}</span><span><Hammer size={17} aria-hidden="true"/>{name('workshop')}</span>
   </div>
   <div className="island-guide-hall-action">{station&&<button type="button" data-guide-hall-use={station} disabled={paused} onClick={()=>useStation(station)}>
    {station==='learningBoard'?<BookOpen size={19}/>:<Hammer size={19}/>} {name(station)}{L('を使う','','を つかう')}
   </button>}
   {station==='workshop'&&shift.hasKeeper&&<button type="button" data-guide-hall-start-project aria-expanded={project===projectKey} disabled={paused} onClick={()=>setProject(p=>p===projectKey?undefined:projectKey)}><Sparkles size={17} aria-hidden="true"/>{L('季節の工作体験','Try the seasonal workshop','きせつの こうさくたいけん')}</button>}
   </div>
   {station==='workshop'&&shift.hasKeeper&&!paused&&project===projectKey&&<GuideProject key={projectKey} season={shift.season} lang={lang} onDone={()=>setDisplay(projectKey)}/>}
  </div>
 </div>;
}


function GuideProject({season,lang,onDone}:{season:Season;lang:0|1|2;onDone:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [stage,setStage]=useState<0|1>(0),[retry,setRetry]=useState(false),[done,setDone]=useState(false);
 const project=GUIDE_HALL_PROJECTS[season],step=project.steps[stage];
 const answer=(value:number)=>{
  if(done)return;
  if(!checkGuideHallProject(season,stage,value)){setRetry(true);return;}
  setRetry(false);
  if(stage===0)setStage(1);else{setDone(true);onDone();}
 };
 return <section className="island-guide-hall-project" data-guide-hall-project={season} data-guide-hall-step={done?'done':stage}>
  <h3>{project.name[lang]}</h3>
  {done?<p role="status" data-guide-hall-project-complete>{L('完成！工作台のとなりに、季節の見本を飾ったよ。','Finished! Your seasonal model is on display next to the workshop.','できた！ こうさくだいの となりに みほんを かざったよ。')}</p>:<>
   <p>{stage+1}/2 · {step.prompt[lang]}</p>
   <div>{step.options.map((option,i)=><button type="button" data-guide-hall-option={i} key={i} onClick={()=>answer(i)}>{option[lang]}</button>)}</div>
   {retry&&<p role="status" data-guide-hall-retry>{step.hint[lang]}</p>}
  </>}
  <small>{L('見本づくりは無料。持ち物は使いません。','This practice is free and doesn’t use your items.','みほんは むりょう。もちものは つかわないよ。')}</small>
 </section>;
}
