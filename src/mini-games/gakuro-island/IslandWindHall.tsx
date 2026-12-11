import {IslandTownOuting,OutingMarker,outingColor,type OutingAction} from './IslandTownOuting';
import {townOuting} from './islandTownOutingActions';
import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Check,Clock3,Music2,Play,RotateCcw} from 'lucide-react';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {CivicStaffMarker,IslandCivicSeason} from './IslandCivicSeason';
import {IslandInstrumentStudio} from './IslandInstrumentStudio';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import IslandStick from './IslandStick';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import {WIND_HALL,WIND_HALL_HOURS,WIND_HALL_NAMES,WIND_NOTES,WIND_PROGRAM_IDS,WIND_PROGRAMS,type WindNote,type WindProgram} from './islandWindHallData';
import {WIND_ENTRY,atWindStage,windHallOpen,windWalkable,type WindHallCode} from './islandWindHallActions';
import './islandMuseumDinosaur.css';
import './islandWindHall.css';

const keys:Record<string,readonly[number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const status:Record<WindHallCode,readonly[string,string,string]>={
 recorded:['演奏を記録しました。','Performance saved.','えんそうを ほぞんしたよ。'],
 replay:['もう一度、きれいに演奏できました。','You played it again.','もういちど えんそう できたよ。'],
 sequence:['譜面と違う音がありました。何度でも練習できます。','A note did not match the score. Try any number of times.','ちがう おとが あったよ。なんどでも れんしゅう できるよ。'],
 closed:['開館時間に演奏できます。','Perform during opening hours.','あいている じかんに えんそう できるよ。'],
 unavailable:['今は演奏できません。','Not available now.','いまは えんそう できないよ。'],
 far:['舞台の前まで歩いてください。','Walk up to the stage.','ぶたいの まえまで あるこう。'],
 stale:['記録が別の場所で変わりました。島を開き直してください。','The save changed elsewhere. Reopen the island.','きろくが かわったので、しまを ひらきなおそう。'],
 'save-failed':['保存できず、演奏の記録は変わっていません。','Could not save. Your performance record is unchanged.','ほぞんできなかったので、きろくは そのままだよ。'],
};
type Props={state:IslandState;lang:0|1|2;sound:boolean;paused:boolean;lowQuality:boolean;onFinish:(point:IslandPoint,id:WindProgram,notes:readonly WindNote[])=>WindHallCode;onOuting:OutingAction;onBack:()=>void};
export function IslandWindHall({state,lang,sound,paused,lowQuality,onFinish,onOuting,onBack}:Props){

 const exitThroughDoor=useIslandIndoorDoor(WIND_ENTRY); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [pose,setPose]=useState(WIND_ENTRY),point=useRef(WIND_ENTRY),stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const [program,setProgram]=useState<WindProgram>(),[played,setPlayed]=useState<WindNote[]>([]),[notice,setNotice]=useState<WindHallCode>();
 const [preview,setPreview]=useState<number>(),[hint,setHint]=useState(true);
 const timers=useRef<ReturnType<typeof setTimeout>[]>([]),audio=useRef<AudioContext|null>(null);
 const cell=movementCell(pose),ready=atWindStage(pose),open=windHallOpen(state),found=state.windHall?.programs??[];
 const soundEnabled=useRef(sound);soundEnabled.current=sound;
 const frozen=paused||!!program;
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 const cancelPreview=()=>{for(const t of timers.current)clearTimeout(t);timers.current=[];setPreview(undefined);};
 const play=(index:WindNote)=>{
  if(!soundEnabled.current)return;
  try{
   if(!audio.current)audio.current=new AudioContext();
   const ctx=audio.current,o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
   if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
   o.type='sine';o.frequency.value=WIND_NOTES[index].tone;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.075,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.28);
   o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.3);o.onended=()=>{o.disconnect();g.disconnect();};
  }catch{/* Visual cues also work without sound or AudioContext. */}
 };
 useEffect(()=>{
  if(!open||paused){cancelPreview();}
  if((!sound||!open||paused)&&audio.current){void audio.current.close().catch(()=>{});audio.current=null;}
 },[sound,open,paused]);
 useEffect(()=>{
  const hidden=()=>{if(document.hidden){cancelPreview();if(audio.current)void audio.current.suspend().catch(()=>{});}};
  document.addEventListener('visibilitychange',hidden);
  return ()=>{document.removeEventListener('visibilitychange',hidden);for(const t of timers.current)clearTimeout(t);if(audio.current)void audio.current.close().catch(()=>{});};
 },[]);
 useEffect(()=>{
  if(frozen){stop();return;}
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.altKey||e.metaKey)return;e.preventDefault();pressed.current.add(e.code);};
  const up=(e:KeyboardEvent)=>pressed.current.delete(e.code);
  const tick=(time:number)=>{
   const dt=Math.min(.05,Math.max(0,(time-last)/1000));last=time;let x=0,z=0;
   for(const key of pressed.current){x+=keys[key][0];z+=keys[key][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(point.current,v.x*3.3*dt,v.z*3.3*dt))return;const n=sweepFreeMovement(point.current,v.x*3.3*dt,v.z*3.3*dt,windWalkable);
    if(n.x!==point.current.x||n.z!==point.current.z){point.current=n;setPose(n);}}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[frozen]);
 const prepared=program?WIND_PROGRAMS[program].notes:undefined;
 const note=(n:WindNote)=>{if(!prepared||played.length>=prepared.length||!open||paused)return;cancelPreview();setNotice(undefined);play(n);setPlayed(old=>old.length<prepared.length?[...old,n]:old);};
 const previewScore=()=>{
  if(!prepared||paused||!open)return;
  cancelPreview();setPreview(0);play(prepared[0]);
  timers.current=prepared.slice(1).map((n,i)=>setTimeout(()=>{setPreview(i+1);play(n);},(i+1)*430));
  timers.current.push(setTimeout(()=>setPreview(undefined),prepared.length*430));
 };
 const leaveProgram=()=>{cancelPreview();setProgram(undefined);setPlayed([]);setNotice(undefined);};
 const outing=!program?townOuting(state,WIND_HALL):undefined;
 return <section className="island-dino-wing island-wind-hall" data-island-wind-hall data-wind-pose={pose.x.toFixed(3)+','+pose.z.toFixed(3)} data-wind-tile={cell.x+','+cell.z}>
  <div className="island-dino-stage">
   <b>{WIND_HALL_NAMES[lang]}</b>
   <IslandRetailRoom3d kind="windHall" owner={state} avatar={state.avatar} point={pose} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} lowQuality={lowQuality}
    outing={outing?.open&&outing.spot?{point:outing.spot.point,color:outingColor(outing),kind:outing.idea,step:outing.count}:undefined}
    staffVisible={open} active={preview!==undefined?(prepared?.[preview]??-1):(played.at(-1)??-1)} progress={Number(open)+2*Number(ready)} label={L('風鈴の舞台と客席の3Dホール','3D wind chime stage and seats','ふうりんの ぶたいと きゃくせきの 3Dホール')} fallback={
   <svg viewBox="0 0 360 240" role="img" aria-label={L('舞台と観客席','Stage and seats','ぶたいと きゃくせき')}>
    <rect width="360" height="240" fill="#655667" rx="13"/>
    {Array.from({length:54},(_,i)=><rect key={i} x={i%9*40+1} y={Math.floor(i/9)*40+1} rx="4" width="38" height="38" fill={(i+Math.floor(i/9))%2?'#c9ac85':'#dec39d'}/>)}
    <path d="M20 12h320v22H20z" fill="#6d476c"/><path d="M73 24h214v54H73z" fill="#8a546e"/><path d="M118 24h124v52H118z" fill="#e2b575"/>
    {[0,1,2].map(i=><g key={i}><rect x={145+i*25} y="42" width="18" height={25-i*4} rx="5" fill={WIND_NOTES[i].color}/><text x={154+i*25} y="57" fill="#fff" fontSize="10" textAnchor="middle">{WIND_NOTES[i].mark}</text></g>)}
    {[2,6].flatMap(x=>[2,3].map(z=><g key={x+','+z}><rect x={x*40-2} y={z*40+9} width="43" height="24" rx="5" fill="#85664f"/><rect x={x*40+1} y={z*40+10} width="37" height="13" rx="4" fill="#d8996d"/></g>))}
    <rect x="158" y="200" width="43" height="39" rx="7" fill="#8b7c8a"/>
    {open&&<CivicStaffMarker kind="windHall" tile={40}/>}
    <OutingMarker plan={outing} tile={40}/>
    <IslandIndoorMarker avatar={state.avatar} lang={lang} x={pose.x*40+20} z={pose.z*40+20}/>
   </svg>}/>
   <IslandStick label={L('ホールを歩く','Walk in the hall','ホールを あるく')} disabled={frozen} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><header className="island-dino-count"><b><Clock3 size={14}/> {WIND_HALL_HOURS[0]}:00–{WIND_HALL_HOURS[1]}:00</b><b>{L('演奏ノート','Performance journal','えんそうノート')} {found.length}/3</b></header>
   <p>{L('案内係のすず：舞台の前で、譜面と同じ音を順番に鳴らしてみよう。速さの採点はありません。','Host Suzu: At the stage, play the notes in the order shown. There is no speed score.','あんないの すず：ぶたいの まえで じゅんばんに おとを ならそう。はやさは きにしなくて いいよ。')}</p>
   </IslandFacilityNotes>
   {!open?<p data-wind-closed>{L('ただいま閉館中です。開館時間に演奏できます。','The hall is closed. Come back during opening hours.','いまは しまっています。あいている ときに えんそうしよう。')}</p>:null}
   {!program&&<IslandTownOuting state={state} venue={WIND_HALL} point={pose} paused={paused} lang={lang} onAction={onOuting} play={play}/>}
   <IslandFacilityMenu status={notice&&<p role="status" data-wind-result={notice}>{status[notice][lang]}</p>} lang={lang} rows={[{id:'play',label:L('曲を選んで演奏','Choose and play a song','きょくを えらんで ならす')},...(open&&!paused&&!program?[{id:'season',label:L('季節の音クイズ','Seasonal quiz','きせつの クイズ'),independent:true},{id:'studio',label:L('楽器で自由に演奏','Play instruments freely','がっきで じゆうに えんそう'),icon:<Music2 size={16}/>,independent:true}]:[])]}>{category=>category===2?<IslandInstrumentStudio lang={lang} sound={sound} paused={paused||!open}/>:category===1?<> {open&&!paused&&!program&&<IslandCivicSeason kind="windHall" season={getConditions(state).season} lang={lang}/>} </>:<>{!open?null:!ready?<p>{L('舞台の前まで歩いてください。','Walk to the stage.','ぶたいの まえまで あるこう。')}</p>:!program?
     <div className="island-wind-programs">{WIND_PROGRAM_IDS.map(id=><button type="button" key={id} data-wind-program={id} onClick={()=>{stop();setNotice(undefined);setProgram(id);setHint(true);}}>
      {found.includes(id)?<Check size={17}/>:<Music2 size={17}/>} {WIND_PROGRAMS[id].title[lang]} <small>{WIND_PROGRAMS[id].notes.length} {L('音','notes','おと')}</small>
     </button>)}</div>:null}
   {program&&prepared&&<article className="island-dino-card" data-wind-active={program}>
    <h3>{WIND_PROGRAMS[program].title[lang]}</h3>
    <div className="island-path-tools"><button type="button" data-wind-demo disabled={!open||paused} onClick={previewScore}><Play size={15}/>{L('お手本','Preview','おてほん')}</button>
    <button type="button" aria-pressed={hint} onClick={()=>setHint(v=>!v)}>{L('譜面を表示','Show score','ふめんを みる')}</button></div>
    <ol className="island-wind-score" aria-label={L('お手本の譜面','Model score','おてほんの ふめん')}>{prepared.map((n,i)=><li key={i} data-wind-highlight={preview===i}>
     {hint||preview===i?<>{WIND_NOTES[n].mark} {WIND_NOTES[n].names[lang]}</>:<>{L('音','Note','おと')} {i+1}</>}
    </li>)}</ol>
    <div className="island-wind-keys">{WIND_NOTES.map((n,i)=><button type="button" key={i} data-wind-note={i} style={{background:n.color}} disabled={!open||paused||played.length>=prepared.length} onClick={()=>note(i as WindNote)}>{n.mark} {n.names[lang]}</button>)}</div>
    <ol className="island-wind-score" aria-label={L('押した音','Played notes','ならした おと')}>{prepared.map((_,i)=>{
     const n=played[i];return <li key={i}>{n===undefined?'·':WIND_NOTES[n].mark+' '+WIND_NOTES[n].names[lang]}</li>;
    })}</ol>
    <div className="island-path-tools">
     <button data-wind-save type="button" disabled={!open||paused||played.length!==prepared.length||notice==='recorded'||notice==='replay'} onClick={()=>setNotice(onFinish(point.current,program,played))}>{L('演奏を確かめて記録','Check and record','たしかめて きろく')}</button>
     <button type="button" data-wind-reset onClick={()=>{cancelPreview();setPlayed([]);setNotice(undefined);}}><RotateCcw size={16}/>{L('やり直す','Try again','やりなおす')}</button>
     <button type="button" data-wind-back-program onClick={leaveProgram}>{L('曲一覧へ','Back to programs','きょくを えらぶ')}</button>
    </div>
   </article>}</>}</IslandFacilityMenu>

   <button type="button" data-wind-back onClick={onBack}><ArrowLeft size={17}/>{L('外へ出る','Go outside','そとへ でる')}</button>
  </div>
 </section>;
}
