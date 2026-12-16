import type {ProgramLesson,WorkshopProgram} from './islandCodeWorkshopRules';
import {IslandLearningShowcase} from './IslandLearningMissions';
import {IslandCodeWorkshop} from './IslandCodeWorkshop';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {CivicStaffMarker,IslandCivicSeason} from './IslandCivicSeason';
import {IslandDiningTheme} from './IslandDiningTheme';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,BookOpen,Check,Clock3,Flag,MapPin,RotateCcw} from 'lucide-react';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import {CAMPUS_ENTRY,GYM_CONES,GYM_LINE,SCHOOL_STATIONS,campusCenter,campusNextTo,campusOpen,finishGymCourse,insideCampus,markGymCourse,startGymCourse,type CampusAction,type CampusCode,type CompletedGymCourse} from './islandCampusActions';
import {CAMPUS_NAMES,GYM_MAX_MS,HOURS,SCHOOL_MAP_LESSONS,type CampusFacilityId,type SchoolTopic} from './islandCampusData';
import './islandCampusRoom.css';

type Lang=0|1|2;
type GymRun=NonNullable<ReturnType<typeof startGymCourse>>;
const keys:Record<string,readonly [number,number]>={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
const seconds=(ms:number)=>(ms/1000).toFixed(2);
const stampSymbols={landmarks:'1',supplies:'2',walks:'3'} as const;
const text:Record<CampusCode,readonly[string,string,string]>={
 stamped:['パスポートにスタンプを押しました。','You earned a stamp in the school passport.','パスポートに スタンプを おしたよ。'],
 already:['このスタンプは記録済みです。','You already have this stamp.','この スタンプは もう あるよ。'],
 wrong:['ヒントと答えを、もう一度見比べてみよう。','Compare the clue with your choice and try again.','ヒントと こたえを もういちど くらべてね。'],
 far:['表示された場所のそばまで歩こう。','Walk to the marked spot first.','めじるしの そばまで あるこう。'],
 closed:['今日はここまで。受付時間にまた来てね。','Activities are closed. Come back during opening hours.','きょうは ここまで。あいている じかんに また きてね。'],
 stale:['記録が別のタブで更新されました。島を開き直してね。','Another tab changed the record. Reopen the island.','きろくが かわったよ。しまを ひらきなおしてね。'],
 saved:['今回の記録と自己ベストを保存しました。','Run recorded and personal best saved.','こんかいの タイムと じこベストを ほぞんしたよ。'],
 invalid:['コーンを順番に通り、ゴールまで戻ろう。','Visit the cones in order, then return to the finish.','コーンを じゅんばんに とおって ゴールへ もどろう。'],
 'save-failed':['保存できませんでした。前の記録はそのままです。','Unable to save. Your previous record is unchanged.','ほぞん できなかったよ。まえの きろくは そのまま。'],
 unavailable:['ここからは操作できません。','This activity is unavailable here.','ここでは そうさ できないよ。'],
};
function RoomStage({p,id,avatar,lang,marked,stamps,staffOpen}:{p:IslandPoint;id:CampusFacilityId;avatar:IslandState['avatar'];lang:Lang;marked:number;stamps:readonly SchoolTopic[];staffOpen:boolean}){
 const school=id==='facility-school',L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 return <svg viewBox="0 0 432 288" role="img" aria-label={school?L('見学の机が三つある教室','Classroom with three discovery stations','けんがくの つくえが 3つ ある きょうしつ'):L('四つのコーンとゴールがある体育館','Relay floor with four cones and a finish line','4つの コーンと ゴールの ある たいいくかん')}>
  <rect width="432" height="288" rx="12" fill={school?'#8f8065':'#77513d'}/>
  {Array.from({length:54},(_,i)=><rect key={i} x={i%9*48+1} y={Math.floor(i/9)*48+1} width="46" height="46" rx="3" fill={(i+Math.floor(i/9))%2?(school?'#d7c7a8':'#dca368'):(school?'#e4d0aa':'#e7b07b')}/>)}
  <rect x="8" y="6" width="416" height="44" rx="8" fill={school?'#315f57':'#6e3837'}/>
  {[23,320].map(x=><g key={x} transform={`translate(${x},13)`}><rect width="88" height="30" rx="4" fill="#b7d5c9" stroke="#eadab5" strokeWidth="3"/><path d="M43 2v26M2 15h84" stroke="#fbecd7" strokeWidth="2"/></g>)}
  {school?<>
   <rect x="151" y="12" width="130" height="34" rx="4" fill="#173e37" stroke="#e6c784" strokeWidth="3"/>
   <path d="M181 31h23m-22-8h18m16 8h42m-39-8h25" stroke="#d3e3ba" strokeWidth="2" strokeLinecap="round"/>
   {SCHOOL_STATIONS.map(({topic,x,z})=><g key={topic} transform={`translate(${x*48+24} ${z*48+24})`}>
    <rect x="-29" y="-19" width="60" height="43" rx="7" fill="#6d624c" opacity=".28"/>
    <rect x="-30" y="-23" width="60" height="39" rx="7" fill="#a27552"/>
    <rect x="-28" y="-27" width="56" height="33" rx="6" fill={topic==='landmarks'?'#3b8468':topic==='supplies'?'#be744c':'#526b92'}/>
    <path d="M-15-21H5v20h-20zM8-21h9v20H8z" fill="#f8eed0" opacity=".85"/>
    <circle cx="24" cy="-23" r="11" fill={stamps.includes(topic)?'#a9db8c':'#f5ddab'}/>
    <text x="24" y="-19" textAnchor="middle" fontWeight="bold" fontSize="12" fill="#253f37">{stamps.includes(topic)?'✓':stampSymbols[topic]}</text>
   </g>)}
   <path d="M178 273h76l-7-25h-62z" fill="#79927c"/>
  </>:<>
   <rect x="68" y="56" width="296" height="186" rx="20" fill="none" stroke="#fff0d4" strokeWidth="3"/>
   <path d="M216 56v186M68 147h296" fill="none" stroke="#ffe8c2" strokeWidth="2"/>
   <circle cx="216" cy="147" r="42" fill="none" stroke="#ffe8c2" strokeWidth="2"/>
   <path d="M216 263 120 216V72h192v144z" stroke="#754933" strokeWidth="3" strokeDasharray="8 7" fill="none" opacity=".55"/>
   {GYM_CONES.map((t,i)=><g key={i} transform={`translate(${t.x*48+24} ${t.z*48+24})`}>
    <ellipse cy="8" rx="19" ry="10" fill="#774932" opacity=".33"/>
    <ellipse cy="4" rx="16" ry="9" fill={i<marked?'#4f8966':'#9f4a2d'}/>
    <path d="M-11 2 0-20 11 2Q0 10-11 2" fill={i<marked?'#93cc86':'#ff9d52'}/>
    <path d="M-8-5h16L4-11h-8z" fill="#ffedd2"/>
    <circle cx="17" cy="-14" r="11" fill="#fff5de" stroke="#76412d"/>
    <text x="17" y="-10" textAnchor="middle" fontWeight="bold" fontSize="12" fill="#67331f">{i+1}</text>
   </g>)}
   <path d="M181 265h70" stroke="#fff3d8" strokeWidth="7" strokeDasharray="8 4"/>
  </>}
  {staffOpen&&<CivicStaffMarker kind={school?'school':'gym'} tile={48}/>}
  <IslandIndoorMarker avatar={avatar} lang={lang} x={p.x*48+24} z={p.z*48+24} scale={1.24}/>
 </svg>;
}
export function IslandCampusRoom({state,id,lang,lowQuality,sound,paused,onAction,onBack,onSaveProgram}:{state:IslandState;id:CampusFacilityId;lang:Lang;lowQuality?:boolean;sound?:boolean;paused:boolean;onAction:(p:IslandPoint,a:CampusAction)=>CampusCode;onBack:()=>void;onSaveProgram?:(id:ProgramLesson,program:WorkshopProgram)=>boolean}){

 const exitThroughDoor=useIslandIndoorDoor(CAMPUS_ENTRY); const school=id==='facility-school',L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [p,setP]=useState<IslandPoint>(CAMPUS_ENTRY),position=useRef<IslandPoint>(CAMPUS_ENTRY),ref=useRef(state);ref.current=state;
 const pressed=useRef(new Set<string>()),stick=useRef({x:0,z:0});
 const [topic,setTopic]=useState<SchoolTopic>(),[response,setResponse]=useState<CampusCode>();
 const [run,setRun]=useState<GymRun>(),course=useRef<GymRun|undefined>(undefined);
 const [pending,setPending]=useState<CompletedGymCourse>(),[elapsed,setElapsed]=useState(0);
 const [message,setMessage]=useState<'cancelled'|'expired'>();
 const [codingOpen,setCodingOpen]=useState(false);
 const halt=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 const change=(next:GymRun|undefined)=>{course.current=next;setRun(next);};
 const cell=movementCell(p),near=SCHOOL_STATIONS.find(s=>campusNextTo(id,p,s));
 const kind=school?'school':'gym';
 const open=campusOpen(state,id),frozen=paused||!!topic||!!pending||codingOpen;
 const stamps=state.campusLedger?.stamps??[],gym=state.campusLedger?.gym;
 const [start,end]=HOURS[id],line=campusCenter(id,p,GYM_LINE);
 useEffect(()=>{
  if(frozen){halt();return;}
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.altKey||e.ctrlKey||e.metaKey)return;e.preventDefault();pressed.current.add(e.code);};
  const up=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
  const hide=()=>{halt();if(document.hidden&&course.current){change(undefined);setElapsed(0);setMessage('cancelled');}};
  const tick=(time:number)=>{
   const dt=Math.min(.05,Math.max(0,(time-last)/1000));last=time;let x=0,z=0;
   for(const key of pressed.current){x+=keys[key][0];z+=keys[key][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){
    if(exitThroughDoor(position.current,v.x*3.65*dt,v.z*3.65*dt))return;const q=sweepFreeMovement(position.current,v.x*3.65*dt,v.z*3.65*dt,c=>insideCampus(id,c));
    if(q.x!==position.current.x||q.z!==position.current.z){position.current=q;setP(q);}
   }
   const live=course.current;
   if(live){
    const now=Math.max(0,Math.floor(time)),spent=now-live.start;
    if(spent>GYM_MAX_MS||!campusOpen(ref.current,id)){change(undefined);setElapsed(0);setMessage('expired');}
    else{
     const more=markGymCourse(ref.current,position.current,live,now);if(more!==live)change(more);
     setElapsed(Math.min(GYM_MAX_MS,Math.max(0,Math.floor(spent/100)*100)));
    }
   }
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',halt);document.addEventListener('visibilitychange',hide);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',halt);document.removeEventListener('visibilitychange',hide);halt();};
 },[frozen,id]);
 const act=(a:CampusAction)=>{const r=onAction(position.current,a);setResponse(r);return r;};
 const begin=()=>{
  halt();setResponse(undefined);setMessage(undefined);setElapsed(0);
  const next=startGymCourse(state,position.current,Math.floor(performance.now()));
  if(next)change(next);else setResponse(open?'far':'closed');
 };
 const finish=()=>{
  if(!course.current)return;
  halt();const completed=finishGymCourse(state,position.current,course.current,Math.floor(performance.now()));
  if(!completed){setResponse('invalid');return;}
  change(undefined);setElapsed(completed.finish-completed.course.start);setPending(completed);
 };
 const stopRun=()=>{halt();change(undefined);setPending(undefined);setElapsed(0);setResponse(undefined);setMessage('cancelled');};
 const lesson=topic?SCHOOL_MAP_LESSONS[topic]:undefined,completed=topic&&stamps.includes(topic);
 return <section className={'island-campus-room '+(school?'school':'gym')} data-campus-room={id}
  data-campus-position={cell.x+','+cell.z} data-campus-pose={p.x.toFixed(3)+','+p.z.toFixed(3)}
  data-campus-active={Boolean(run)} data-campus-cones={run?.marks.length??0}>
  <div className="island-campus-stage">
   <div className="island-campus-sign"><span>{school?'01 / STUDY':'02 / RELAY'}</span><strong>{CAMPUS_NAMES[id][lang]}</strong></div>
   <IslandRetailRoom3d kind={kind} point={p} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} staffVisible={open} lowQuality={lowQuality}
    active={near?SCHOOL_STATIONS.indexOf(near):-1} progress={school?SCHOOL_STATIONS.reduce((v,s,i)=>v|(stamps.includes(s.topic)?1<<i:0),0):pending||response==='saved'?4:run?.marks.length??0}
    label={school?L('教室の3D表示','3D classroom','きょうしつの 3Dひょうじ'):L('体育館の3D表示','3D gym','たいいくかんの 3Dひょうじ')}
    fallback={<RoomStage p={p} id={id} avatar={state.avatar} lang={lang} marked={pending||response==='saved'?4:run?.marks.length??0} stamps={stamps} staffOpen={open}/>}/>
   <IslandStick disabled={frozen} label={L('室内を歩く','Walk around the room','しつないを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-campus-content">
   <header className="island-campus-info"><b>{school?L('案内係 ミナ','Mina · guide','あんないがかり ミナ'):L('係員 ソラ','Sora · coach','かかりいん ソラ')}</b>
    <small><Clock3 size={15}/>{L('受付','Hours','うけつけ')} {String(start).padStart(2,'0')}:00–{String(end).padStart(2,'0')}:00</small></header>
   <IslandDiningTheme kind={kind} lang={lang} enabled={Boolean(sound&&open&&!frozen&&!run)}/>
   {open&&!frozen&&!run&&<IslandCivicSeason kind={kind} lang={lang} season={getConditions(state).season}/>}
   {!open&&<p data-campus-closed role="status">{text.closed[lang]}</p>}
   {school?<>
    <div className="island-campus-passport"><BookOpen size={20}/><strong>{L('島の見学パスポート','Island discovery passport','しまの けんがく パスポート')}</strong><b data-campus-stamps={stamps.length}>{stamps.length}/3</b>
     <div>{SCHOOL_STATIONS.map(s=><span key={s.topic} aria-label={SCHOOL_MAP_LESSONS[s.topic].title[lang]} data-earned={stamps.includes(s.topic)}>{stamps.includes(s.topic)?'✓':stampSymbols[s.topic]}</span>)}</div>
    </div>
    {!topic&&<p>{L('教室の3つの机に、島の暮らしを学ぶカードがあるよ。机の近くに歩いて、気になるカードを開こう。','Walk to any of the three desks to open a discovery card about island life.','きょうしつに 3つの カードが あるよ。つくえの そばまで あるいて、カードを ひらこう。')}</p>}
    {!topic&&!codingOpen&&near&&<button data-campus-open-card={near.topic} className="island-primary" disabled={!open||paused} onClick={()=>{halt();setTopic(near.topic);setResponse(undefined);}}><MapPin size={16}/>{SCHOOL_MAP_LESSONS[near.topic].title[lang]}</button>}
    {!topic&&<><IslandLearningShowcase lang={lang} ledger={state.learningMissions}/><IslandCodeWorkshop lang={lang} onOpenChange={setCodingOpen} ledger={state.workshopLessons} onSave={onSaveProgram}/></>}
    {topic&&lesson&&<article className="island-campus-card">
      <small>{L('見学カード','Discovery card','けんがくカード')} {stampSymbols[topic]}</small><h3>{lesson.title[lang]}</h3>
      <p>{lesson.clue[lang]}</p>
      {topic==='landmarks'&&<div className="island-campus-map-icons" aria-hidden="true"><span>▤</span><span>✉</span><span>☾</span></div>}
      {completed?<p data-campus-learned={topic}><Check size={16}/>{lesson.explanation[lang]}</p>:<>
       <strong>{lesson.question[lang]}</strong>
       <div className="island-campus-answers">{lesson.answers.map((a,i)=><button key={i} type="button" data-campus-answer={i} disabled={!open||paused}
        onClick={()=>act({kind:'stamp',topic,answer:i})}>{a[lang]}</button>)}</div>
      </>}
      <button type="button" data-campus-close-card onClick={()=>{setTopic(undefined);setResponse(undefined);}}>{L('カードを閉じる','Close card','カードを とじる')}</button>
    </article>}
   </>:<>
    <div className="island-campus-passport"><Flag size={20}/><strong>{L('コーン・リレー','Cone relay','コーン リレー')}</strong>
     <b data-campus-clock={elapsed}>{seconds(elapsed)} s</b>
     <div>{GYM_CONES.map((_,i)=><span key={i} data-earned={i<(pending||response==='saved'?4:run?.marks.length??0)}>{i+1}</span>)}</div>
    </div>
    <p>{run?(run.marks.length<4?L(`次はコーン ${run.marks.length+1}。`,`Next cone: ${run.marks.length+1}.`,`つぎは コーン ${run.marks.length+1}。`):L('4つ通過！入口の白い線まで戻ろう。','All four marked! Return to the white line.','4つ とおったよ！しろい せんに もどろう。')):
     L('白い線から出発し、コーン1〜4を順に回って白い線へ。記録はこの島だけに残り、順位はつきません。','Start at the white line, visit cones 1–4 in order, and return to the line. This island saves only your own times, with no rankings.','しろい せんから コーンを 1から4まで じゅんばんに とおり、しろい せんへ。じぶんの タイムだけが のこるよ。')}</p>
    <div className="island-campus-run-actions">
     {!run&&!pending&&<button type="button" data-campus-start className="island-primary" disabled={!line||!open||paused} onClick={begin}><Flag size={17}/>{L('スタート','Start','スタート')}</button>}
     {run&&<><button type="button" data-campus-finish className="island-primary" disabled={!line||run.marks.length!==4||!open||paused} onClick={finish}>{L('ゴール','Finish','ゴール')}</button>
      <button type="button" data-campus-cancel onClick={stopRun}><RotateCcw size={17}/>{L('中止','Cancel run','やめる')}</button></>}
     {pending&&<><button type="button" data-campus-save className="island-primary" disabled={!open||paused} onClick={()=>{const x=act({kind:'gym',run:pending});if(x==='saved')setPending(undefined);}}>{L('タイムを保存','Save run','タイムを ほぞん')}</button>
      <button type="button" data-campus-discard onClick={stopRun}>{L('保存しない','Discard','ほぞん しない')}</button></>}
    </div>
    {gym&&<dl className="island-campus-record"><div><dt>{L('自己ベスト','Personal best','じこベスト')}</dt><dd data-campus-best={gym.best}>{seconds(gym.best)} s</dd></div>
      <div><dt>{L('前回','Last run','まえの タイム')}</dt><dd>{seconds(gym.last)} s</dd></div>
      <div><dt>{L('完走','Finishes','ゴールした かず')}</dt><dd data-campus-rounds={gym.rounds}>{gym.rounds}</dd></div></dl>}
   </>}
   {message&&<p data-campus-message={message} role="status">{message==='cancelled'?L('記録せずに中止しました。','This run was cancelled without saving.','きろくせずに やめたよ。'):L('受付終了か制限時間です。記録は変わりません。','Time expired or the gym closed. Records are unchanged.','じかんが おわったよ。きろくは そのまま。')}</p>}
   {response&&<p data-campus-result={response} role="status">{text[response][lang]}</p>}
   <button type="button" className="island-campus-exit" onClick={onBack} data-campus-exit><ArrowLeft size={18}/>{L('外へ出る','Go outside','そとへ でる')}</button>
  </div>
 </section>;
}
