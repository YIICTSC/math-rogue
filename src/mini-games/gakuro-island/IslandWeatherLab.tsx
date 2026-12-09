import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Cloud,Clock3,Music2,Sun,Snowflake,CloudRain} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {getConditions,type IslandState,type IslandPoint} from './engine';
import {CivicStaffMarker,IslandCivicSeason} from './IslandCivicSeason';
import {LAB_NAME,LAB_LABELS,LAB_WEATHERS,LAB_STATIONS,LAB_SLUGS,type LabStation} from './islandWeatherLabData';
import {LAB_ENTRY,labOpen,labSampleKey,labWalkable,liveLabSample,nearLabStation,type LabResult,type LabAnswers} from './islandWeatherLabActions';
import './islandMuseumDinosaur.css';
import './islandWeatherLab.css';

const arrows:Record<string,[number,number]>={KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
const compass=[['北','North','きた'],['東','East','ひがし'],['南','South','みなみ'],['西','West','にし']] as const;
const icons={clear:Sun,cloudy:Cloud,rain:CloudRain,snow:Snowflake};
const notices:Partial<Record<LabResult,readonly[string,string,string]>>={
 recorded:['今日の観測を記録しました。','Today’s readings were saved.','きょうの かんそくを きろくしたよ。'],
 repeat:['今日は記録済みです。明日また観測できます。','Already recorded today. Come back tomorrow for a new entry.','きょうは きろくずみ。あした また かんそくできるよ。'],
 wrong:['計器の表示をもう一度読んでみよう。','Read the instrument again.','けいきの ひょうじを もういちど よもう。'],
 'need-all':['3つの計器をすべて観測しよう。','Read all three instruments.','3つの けいきを しらべよう。'],
 closed:['観測は9:00〜18:00です。','Observations are open from 9:00 to 18:00.','かんそくは 9じから 18じまで。'],
 far:['計器の前まで歩いてください。','Walk up to an instrument.','けいきの まえまで あるこう。'],
 stale:['天気や記録が変わりました。いまの表示から観測し直せます。','Conditions or the save changed. Try the current readings.','てんきか きろくが かわったよ。いまの ひょうじを みよう。'],
 unavailable:['今は観測できません。','Observation unavailable.','いまは かんそくできないよ。'],
 'save-failed':['保存できませんでした。観測を残したまま再試行できます。','Could not save. Your readings are kept for retry.','ほぞん できなかったよ。かんそくは そのまま。もういちど ためせるよ。'],
};
export function IslandWeatherLab({state,lang,paused,lowQuality,sound,onRead,onRecord}:{state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;onRead:(p:IslandPoint,station:LabStation,key:string,value:string|number)=>LabResult;onRecord:(p:IslandPoint,key:string,answers:LabAnswers)=>LabResult}){

 const exitThroughDoor=useIslandIndoorDoor(LAB_ENTRY); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [point,render]=useState(LAB_ENTRY),pose=useRef(LAB_ENTRY),held=useRef(new Set<string>()),stick=useRef({x:0,z:0});
 const [draft,setDraft]=useState<{key:string;answers:LabAnswers}>({key:'',answers:{}});
 const [result,setResult]=useState<LabResult>(),[playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const sample=liveLabSample(state),key=labSampleKey(sample),station=nearLabStation(point),active=station?LAB_SLUGS.indexOf(station):-1;
 const current=draft.key===key?draft.answers:{},finished=LAB_SLUGS.every(s=>current[s]!==undefined),open=labOpen(state),entries=state.weatherLabLog?.readings??[],recorded=entries.some(e=>e.day===sample.day);
 const Sky=icons[sample.weather];
 const stop=()=>{const ctx=audio.current;audio.current=null;if(ctx)void ctx.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!open){stop();setPlaying(false);}return stop;},[paused,sound,open]);
 useEffect(()=>setResult(undefined),[key,station]);
 function theme(){
  if(playing){stop();setPlaying(false);return;}if(!sound||paused||!open)return;
  try{
   const c=new AudioContext();audio.current=c;setPlaying(true);
   const notes=[62,69,74,76,73,69,66,62],start=c.currentTime+.055;
   notes.forEach((note,i)=>{
    const o=c.createOscillator(),g=c.createGain(),t=start+i*.23;
    o.type=i%2?'triangle':'sine';o.frequency.value=440*2**((note-69)/12);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.047,t+.045);g.gain.exponentialRampToValueAtTime(.001,t+.38);
    o.connect(g).connect(c.destination);o.start(t);o.stop(t+.40);
    if(i===notes.length-1)o.onended=()=>{if(audio.current===c){stop();setPlaying(false);}};
   });
   void c.resume().catch(()=>{if(audio.current===c){stop();setPlaying(false);}});
  }catch{stop();setPlaying(false);}
 }
 useEffect(()=>{
  const clear=()=>{held.current.clear();stick.current={x:0,z:0};};clear();
  if(paused)return;
  const down=(e:KeyboardEvent)=>{if(Object.hasOwn(arrows,e.code)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();held.current.add(e.code);}};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  let frame=0,last=performance.now();
  const draw=(now:number)=>{const dt=Math.min(.045,Math.max(0,(now-last)/1000));last=now;let x=0,z=0;
   for(const k of held.current){x+=arrows[k][0];z+=arrows[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pose.current,v.x*dt*3.10,v.z*dt*3.10))return;const p=sweepFreeMovement(pose.current,v.x*dt*3.10,v.z*dt*3.10,labWalkable);if(p!==pose.current){pose.current=p;render(p);}}
   frame=requestAnimationFrame(draw);
  };
  frame=requestAnimationFrame(draw);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[paused]);
 const apply=(id:LabStation,v:string|number)=>{
  const answer=onRead(pose.current,id,key,v);setResult(answer);if(answer==='read')setDraft({key,answers:{...current,[id]:v}});
 };
 const options=station==='sky'?LAB_WEATHERS:station==='wind'?[2,0,3,1]:[...new Set([sample.rain===0?1:0,sample.rain,sample.rain===9?8:Math.max(2,sample.rain+1)])].sort((a,b)=>a-b);
 const label=(value:number|string)=>typeof value==='string'?LAB_LABELS[value as keyof typeof LAB_LABELS][lang]:station==='wind'?compass[value][lang]:value+' mm';
 return <section className="island-dino-wing island-weather-lab" data-island-weather-lab data-lab-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-lab-station={station??'none'} data-lab-open={open} data-lab-records={entries.length}>
  <div className="island-dino-stage"><b>{LAB_NAME[lang]}</b>
   <IslandRetailRoom3d kind="weatherLab" owner={state} avatar={state.avatar} point={point} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} staffVisible={open} active={active} progress={LAB_WEATHERS.indexOf(sample.weather)+sample.wind*4+sample.rain*16} lowQuality={lowQuality}
    label={L('気象計器が並ぶ3D研究所','3D lab with weather instruments','きしょう けいきが ならぶ 3Dけんきゅうじょ')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('研究所の平面図','Lab floor plan','けんきゅうじょの ちず')}><rect width="350" height="270" rx="13" fill="#a7cad2"/>
     <rect x="17" y="15" width="316" height="29" rx="7" fill="#6fa7ba"/>
     {LAB_STATIONS.map((s,i)=><g key={s.id}><rect x={s.x*50+5} y="59" width="40" height="26" rx="5" fill={s.id===station?'#f4d984':'#397c98'}/>
      <text x={s.x*50+25} y="77" textAnchor="middle" fill={s.id===station?'#173a4c':'white'} fontWeight="bold" fontSize="14">{i+1}</text></g>)}
     {open&&<CivicStaffMarker kind="weatherLab" tile={50}/>}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*44+19}/></svg>}/>
   <IslandStick disabled={paused} label={L('研究所を歩く','Walk in the lab','けんきゅうじょを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content"><IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={14}/>09:00–18:00</b><b>{L('観測ノート','Observation journal','かんそくノート')} {entries.length}/8</b></div>
   <p>{L('観測員のそらね：3つの計器を読んで、今日の島の空を記録しよう。','Sorane, observer: Read the three instruments for today’s island weather report.','かんそくいんの そらね：3つの けいきを よんで、きょうの しまの そらを きろくしよう。')}</p>

   <ul className="lab-progress" aria-label={L('今日の観測','Today’s observations','きょうの かんそく')}>{LAB_STATIONS.map((s,i)=><li key={s.id} data-lab-complete={current[s.id]!==undefined} aria-current={s.id===station?'step':undefined}><b>{current[s.id]===undefined?i+1:'✓'}</b> {s.label[lang]}</li>)}</ul></IslandFacilityNotes>
   {!open?<p>{notices.closed?.[lang]}</p>:null}
   <IslandFacilityMenu status={result&&<p role="status" data-lab-result={result}>{result==='read'?L('読み取れました。','Reading checked.','よみとれたよ。'):notices[result]?.[lang]}</p>} lang={lang} rows={[...LAB_STATIONS.map(s=>s.label[lang]),...(open&&!paused?[{id:'season',label:L('季節の観測クイズ','Seasonal quiz','きせつの クイズ'),independent:true}]:[])]} nearby={active} closed={!open}>{category=>category===3?<> {open&&!paused&&<IslandCivicSeason kind="weatherLab" season={getConditions(state).season} lang={lang}/>} </>:<>{!open?null:!station?<p>{notices.far?.[lang]}</p>:<div className="island-dino-card lab-task">
    <h3>{LAB_STATIONS[active].label[lang]}</h3>
    {station==='sky'?<div className="lab-instrument"><Sky aria-hidden="true" size={35}/><span>{L('空の様子に合う天気を選ぼう。','Match the sky symbol.','そらの しるしに あう てんきを えらぼう。')}</span><span className="lab-sr">{LAB_LABELS[sample.weather][lang]}</span></div>:
     station==='wind'?<div className="lab-instrument"><svg viewBox="0 0 90 90" role="img" aria-label={L('矢印の向き：','Arrow direction: ','やじるしの むき：')+compass[sample.wind][lang]}>
      <circle cx="45" cy="45" r="43" fill="#deedf0"/>{['N','E','S','W'].map((t,i)=><text key={t} x={[45,77,45,13][i]} y={[15,49,83,49][i]} textAnchor="middle" fontSize="12" fill="#214a62" fontWeight="bold">{t}</text>)}
      <path d="M45 20 36 48 45 43 54 48z M45 43v23" transform={'rotate('+sample.wind*90+' 45 45)'} fill="#cd7754" stroke="#a5513a" strokeWidth="2"/></svg><span>{L('矢印が向いている方角を選ぼう。','Choose the direction the arrow points.','やじるしが むいている ほうを えらぼう。')}</span></div>:
     <div className="lab-instrument"><svg className="lab-gauge" viewBox="0 0 78 123" role="img" aria-label={L('目盛り：','Gauge: ','めもり：')+sample.rain+' mm'}>
      <rect x="10" y="13" width="29" height="101" rx="7" fill="#e6f3f5" stroke="#456e8d" strokeWidth="2"/>
      <rect x="12" y={110-sample.rain*10} width="25" height={Math.max(2,sample.rain*10)} fill="#68a9ca"/>
      {Array.from({length:10},(_,n)=><g key={n}><path d={'M39 '+(110-n*10)+'h'+(n%2===0?10:6)} stroke="#345c77"/><text x="53" y={113-n*10} fontSize="9.2" fontWeight={n%2===0?700:450} fill="#29465e">{n}</text></g>)}
      <text x="52" y="12" fontSize="9" fill="#29465e">mm</text></svg>
      <span>{L('水面の目盛りを mm で読もう。','Read the water level in mm.','みずの たかさを ミリメートルで よもう。')}</span></div>}
    <div className="island-path-tools">{options.map(v=><button type="button" key={v} data-lab-answer={v} disabled={paused} aria-pressed={current[station]===v} onClick={()=>apply(station,v)}>{label(v)}</button>)}</div>
    <div className="island-path-tools"><button type="button" data-lab-record disabled={!finished||paused||recorded} onClick={()=>setResult(onRecord(pose.current,key,current))}>{recorded?L('今日の記録済み','Recorded for today','きょうは きろくずみ'):L('今日の観測を記録','Save today’s readings','きょうの かんそくを きろく')}</button></div>
   </div>}</>}</IslandFacilityMenu>

   {entries.length>0&&<details className="lab-journal"><summary>{L('前の日と比べる','Compare observation days','まえの ひと くらべる')}</summary>
    <ul>{entries.slice().reverse().map(r=><li key={r.day}><b>{L('島の'+r.day+'日目','Island day '+r.day,'しまの '+r.day+'にちめ')}</b> {LAB_LABELS[r.weather][lang]} · {compass[r.wind][lang]} · {r.rain} mm</li>)}</ul></details>}
   {open&&<button type="button" data-lab-music disabled={!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('観測テーマを聴く','Play the observation theme','かんそくの おんがくを きく')}</button>}
   <small>{L('島の天気と、学習用に作った計器です。実際の地域の観測値ではありません。','Based on island weather, with practice readings. This is not real local weather data.','しまの てんきと れんしゅうようの けいきだよ。ほんとうの ちいきの てんきでは ないよ。')}</small>
  </div>
 </section>;
}
