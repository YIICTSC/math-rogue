import {ruinCourtWords} from './fantasiaRuinCourt';
import {RUIN_SENTINEL_ID,ruinEncounterWords,type RuinVictoryStatus} from './fantasiaRuinEncounter';
import {requestWords} from './fantasiaVillageRequestData';
import {useEffect,useRef,useState} from 'react';
import type {PointerEvent as Pointer} from 'react';
import type {LanguageMode} from '../../types';
import {createFantasiaTraining,COMBAT_ARENA_RADIUS,type TrainingInput,type TrainingSnapshot} from './fantasiaTrainingCombat';
import {DEFAULT_TRAINING_LOADOUT,equipTrainingHand,trainingActionFromHands,type TrainingHand,type TrainingLoadout} from './fantasiaTrainingHands';
import FantasiaTrainingEquipment,{TRAINING_HANDS,trainingHandHint,trainingHandsCopy} from './FantasiaTrainingEquipment';
import './fantasiaTraining.css';

type Action=NonNullable<TrainingInput['action']>;
const zero={x:0,z:0};
const arrows=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
const handKeys:Partial<Record<string,TrainingHand>>={KeyJ:'left',KeyK:'right'};
type Capture={element:HTMLElement;id:number};
const actions:Record<string,Action>={KeyJ:'practice',KeyK:'spark',Space:'dodge'};
const guide=(lang:LanguageMode)=>(ja:string,en:string,hi:string)=>lang==='ENGLISH'?en:lang==='HIRAGANA'?hi:ja;

export default function FantasiaTraining({languageMode,onExit,fromExploration=false,onRuinVictory}:{languageMode:LanguageMode;onExit:()=>void;fromExploration?:boolean;onRuinVictory?:()=>RuinVictoryStatus}){
 const L=guide(languageMode);
 const ruin=!!onRuinVictory;
 const word=(copy:readonly [string,string,string])=>requestWords(copy,languageMode);
 const [initial]=useState(createFantasiaTraining);
 const game=useRef(initial);
 const [s,setSnapshot]=useState<TrainingSnapshot>(initial.snapshot);
 const [victoryStatus,setVictoryStatus]=useState<RuinVictoryStatus|null>(null);
 const victoryCommit=useRef(false);
 const [hasGuarded,setHasGuarded]=useState(false);
 const [hasCast,setHasCast]=useState(false);
 const [mode,setMode]=useState<'brief'|'running'|'paused'>('brief');
 const inMotion=useRef(false);
 const keys=useRef(new Set<string>());
 const oneShot=useRef<Action|undefined>(undefined);
 const stick=useRef<{element:HTMLElement;id:number}|null>(null);
 const guard=useRef<{element:HTMLElement;id:number}|null>(null);
 const move=useRef(zero);
 const frame=useRef<number|undefined>(undefined);
 const previous=useRef<number|undefined>(undefined);
 const heading=useRef<HTMLHeadingElement>(null);
 const [loadout,setLoadout]=useState<TrainingLoadout>(DEFAULT_TRAINING_LOADOUT);
 const [equipmentOpen,setEquipmentOpen]=useState(false);
 const [equipmentActive,setEquipmentActive]=useState(false);
 const activeLoadout=useRef<TrainingLoadout|null>(null);
 const handPointers=useRef<Partial<Record<TrainingHand,Capture>>>({});
 const pressedHands=useRef(new Set<TrainingHand>());
 const [knob,setKnob]=useState(zero);
 const messageButton=useRef<HTMLButtonElement>(null);
 const equipmentOpener=useRef<HTMLButtonElement>(null);

 const clear=(resetVisual=true)=>{
  keys.current.clear();oneShot.current=undefined;move.current=zero;
  for(const capture of [stick,guard]){
   const p=capture.current;capture.current=null;
   if(p?.element.hasPointerCapture(p.id))p.element.releasePointerCapture(p.id);
  }
  pressedHands.current.clear();
  const pointers=handPointers.current;handPointers.current={};
  for(const p of Object.values(pointers))if(p?.element.hasPointerCapture(p.id))p.element.releasePointerCapture(p.id);
  if(resetVisual)setKnob(zero);
 };
 const stop=()=>{
  if(!inMotion.current)return;
  inMotion.current=false;game.current.pause(true);
  previous.current=undefined;clear();setMode('paused');
 };
 const resume=()=>{
  if(document.hidden)return;
  game.current.pause(false);previous.current=undefined;inMotion.current=true;setMode('running');heading.current?.focus({preventScroll:true});
 };
 const startEquipment=()=>{
  clear();activeLoadout.current=loadout;setEquipmentActive(true);setEquipmentOpen(false);resume();
 };
 const restart=()=>{
  victoryCommit.current=false;setVictoryStatus(null);
  game.current=createFantasiaTraining();setSnapshot(game.current.snapshot());setHasGuarded(false);setHasCast(false);clear();resume();
 };
 const exit=()=>{inMotion.current=false;clear();game.current.leave();onExit();};

 useEffect(()=>{
  heading.current?.focus({preventScroll:true});
  const isDown=(...codes:string[])=>codes.some(code=>keys.current.has(code));
  const cycle=(now:number)=>{
   frame.current=requestAnimationFrame(cycle);
   if(!inMotion.current||document.hidden)return;
   const dt=previous.current===undefined?0:(now-previous.current)/1000;
   previous.current=now;
   const before=game.current.snapshot();
   const action=oneShot.current;oneShot.current=undefined;
   const equipment=activeLoadout.current;
   const input=equipment?trainingActionFromHands(equipment,{
    held:{left:!!handPointers.current.left||isDown('KeyJ'),right:!!handPointers.current.right||isDown('KeyK')},
    pressed:{left:pressedHands.current.has('left'),right:pressedHands.current.has('right')},
    dodge:action==='dodge',
   }):{guard:!!guard.current||isDown('KeyL'),action};
   pressedHands.current.clear();
   const events=game.current.advance(dt,{
    move:{x:move.current.x+Number(isDown('KeyD','ArrowRight'))-Number(isDown('KeyA','ArrowLeft')),
      z:move.current.z+Number(isDown('KeyS','ArrowDown'))-Number(isDown('KeyW','ArrowUp'))},
    aim:{x:before.guardian.position.x-before.player.position.x,z:before.guardian.position.z-before.player.position.z},
    ...input,
   });
   if(events.includes('guarded'))setHasGuarded(true);
   if(events.includes('player-spark'))setHasCast(true);
   const updated=game.current.snapshot();
   if(events.length||updated.tick!==before.tick)setSnapshot(updated);
   if(updated.outcome!=='active'){inMotion.current=false;previous.current=undefined;clear();}
  };
  const down=(event:KeyboardEvent)=>{
   if(!inMotion.current||event.isComposing||event.ctrlKey||event.altKey||event.metaKey)return;
   if(event.code==='Escape'){event.preventDefault();stop();return;}
   const action=Object.hasOwn(actions,event.code)?actions[event.code]:undefined;
   if(!arrows.has(event.code)&&event.code!=='KeyL'&&!action)return;
   // Space must still activate the focused native button.
   if(event.code==='Space'&&event.target instanceof HTMLButtonElement)return;
   event.preventDefault();
   keys.current.add(event.code);
   if(event.repeat)return;
   const hand=activeLoadout.current?handKeys[event.code]:undefined;
   if(hand)pressedHands.current.add(hand);
   else if(action)oneShot.current=action;
  };
  const up=(event:KeyboardEvent)=>{keys.current.delete(event.code);};
  const hide=()=>{if(document.hidden)stop();};
  frame.current=requestAnimationFrame(cycle);
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',stop);window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',hide);
  return ()=>{
   if(frame.current!==undefined)cancelAnimationFrame(frame.current);
   inMotion.current=false;clear(false);
   window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);
   window.removeEventListener('blur',stop);window.removeEventListener('pagehide',stop);
   document.removeEventListener('visibilitychange',hide);
  };
 },[]);

 const saveRuinVictory=()=>{
  if(!onRuinVictory||game.current.snapshot().outcome!=='complete')return;
  setVictoryStatus(onRuinVictory());
 };
 useEffect(()=>{
  if(onRuinVictory&&s.outcome==='complete'&&!victoryCommit.current){
   victoryCommit.current=true;saveRuinVictory();
  }
 },[s.outcome,onRuinVictory]);

 useEffect(()=>{
  if(mode==='paused'||s.outcome!=='active')messageButton.current?.focus({preventScroll:true});
 },[mode,s.outcome]);

 const sample=(e:Pointer<HTMLDivElement>)=>{
  const rect=e.currentTarget.getBoundingClientRect(), radius=rect.width*.37;
  const x=(e.clientX-rect.left-rect.width/2)/radius,z=(e.clientY-rect.top-rect.height/2)/radius;
  const power=Math.hypot(x,z);
  const axis={x:x/Math.max(1,power),z:z/Math.max(1,power)};
  move.current=power>.12?axis:zero;setKnob(axis);
 };
 const endStick=(e:Pointer<HTMLDivElement>)=>{
  if(stick.current?.id===e.pointerId){stick.current=null;move.current=zero;setKnob(zero);}
 };
 const releaseGuard=(e:Pointer<HTMLButtonElement>)=>{
  if(guard.current?.id===e.pointerId)guard.current=null;
 };
 const releaseHand=(hand:TrainingHand,e:Pointer<HTMLButtonElement>,cancel=false)=>{
  if(handPointers.current[hand]?.id!==e.pointerId)return;
  delete handPointers.current[hand];
  if(cancel){
   pressedHands.current.delete(hand);
   const item=activeLoadout.current?.[hand];
   if(item==='practice'||item==='spark')game.current.cancelQueuedAction(item);
  }
 };
 const running=mode==='running'&&s.outcome==='active';
 const phase={
  idle:L('近づいてくる','Approaching','ちかづいてくる'),tell:L('攻撃の予告：範囲から出るか盾を構えよう','Attack warning: step clear or guard','こうげきの よこく：はんいから でるか たてを かまえよう'),
  strike:L('攻撃中','Strike','こうげきちゅう'),recover:L('チャンス：守り人が体勢を立て直している','Opening: guardian recovering','チャンス：まもりびとが たいせいを たてなおしている'),
  rest:L('守り人は待機中','Guardian resting','まもりびとは たいきちゅう'),
 };
 const g=s.guardian,p=s.player;
 const aimAngle=(v:{x:number;z:number})=>Math.atan2(v.z,v.x)*180/Math.PI;
 const area=g.phase==='tell'||g.phase==='strike';
 const back=fromExploration?L('探索に戻る','Return to exploration','たんけんに もどる'):L('タイトルへ戻る','Return to title','タイトルへ もどる');
 return <section className="gf-screen gf-training" data-fantasia-training={ruin?undefined:''} data-fantasia-encounter={ruin?RUIN_SENTINEL_ID:undefined} data-guardian-phase={g.phase} data-training-outcome={s.outcome}
  data-training-equipment={equipmentActive?'hands':undefined}
 onBlurCapture={event=>{
  if(activeLoadout.current&&running&&event.relatedTarget instanceof Node&&!event.currentTarget.contains(event.relatedTarget))stop();
 }}
 data-training-guarded={hasGuarded} data-training-cast={hasCast} data-training-player-phase={p.phase} data-training-guarding={Boolean(p.guarding)} data-training-resolve={p.resolve} data-guardian-resolve={g.resolve} data-training-mode={mode} data-training-tick={s.tick} data-training-x={p.position.x} data-training-z={p.position.z}>
  <header className="gf-training-head">
   <div><span className="gf-kicker">Gakurodia</span><h1 ref={heading} tabIndex={-1}>{ruin?word(ruinEncounterWords.title):L('守り人の訓練','Guardian training','まもりびとの くんれん')}</h1></div>
   <div className="gf-training-menu">
    <button type="button" disabled={!running} onClick={stop}>{L('一時停止','Pause','いちじていし')}</button>
    <button type="button" data-fantasia-training-exit="" onClick={exit}>{back}</button>
   </div>
  </header>
  <div className="gf-training-field">
   <div className="gf-training-status">
    <span aria-label={L('自分の気力','Your resolve','じぶんの きりょく')}>◆ {p.resolve}/3</span>
    <span aria-label={ruin?word(ruinEncounterWords.title):L('守り人の気力','Guardian resolve','まもりびとの きりょく')}>◇ {g.resolve}/5</span>
    <label>{L('体力','Stamina','たいりょく')} <meter min={0} max={100} value={p.stamina}/></label>
   </div>
   <svg viewBox="-6.5 -6.5 13 13" className="gf-training-arena" aria-hidden="true">
    <circle r={COMBAT_ARENA_RADIUS} fill="#192c2b" stroke="#b69962" strokeWidth=".07"/>
    {[2,4,5.65].map(radius=><circle key={radius} r={radius} fill="none" stroke="#36524a" strokeWidth=".028" strokeDasharray=".07 .14"/>)}
    <path d="M-5.65 0h11.3M0-5.65v11.3" stroke="#36524a" strokeWidth=".028"/>
    {area&&<path data-training-warning="" d="M0 0 L1.353 -1.54 A2.05 2.05 0 0 1 1.353 1.54 Z"
      transform={`translate(${g.position.x} ${g.position.z}) rotate(${aimAngle(g.aim)})`}
      fill={g.phase==='tell'?'#9a602e':'#bc523e'} stroke="#ffe3a0" strokeWidth=".06"/>}
    <g transform={`translate(${g.position.x} ${g.position.z}) rotate(${aimAngle(g.aim)})`}>
     <path d="M.46 0 .18-.43 -.4-.29 -.4.29 .18.43 Z" fill={ruin?'#7586a2':'#c89d67'} stroke={ruin?'#d8ebff':'#fff0ca'} strokeWidth=".065"/>
     <circle cx=".14" r=".115" fill="#62413d"/>
    </g>
    <g transform={`translate(${p.position.x} ${p.position.z}) rotate(${aimAngle(p.aim)})`}>
     <circle r=".34" fill="#77cfc7" stroke="#dcfff9" strokeWidth=".06"/>
     <path d="M.21 0L-.1-.14V.14Z" fill="#163d43"/>
     {(p.phase==='practice'||p.phase==='spark')&&<path d="M.45-.36Q.96 0 .45.36" fill="none"
       stroke={p.phase==='practice'?'#fff2cb':'#9ceefa'} strokeWidth=".085"/>}
     {p.guarding&&<path d="M.3-.42Q.64 0 .3.42" fill="none" stroke="#f7df9f" strokeWidth=".11"/>}
    </g>
   </svg>
   <p className="gf-training-phase" role="status">{running?phase[g.phase]:''}</p>
  </div>
  <div className="gf-training-control">
   <div className="gf-training-stick" data-training-stick="" aria-hidden="true" onPointerDown={e=>{
    if(!running||e.button!==0||stick.current)return;
    e.currentTarget.setPointerCapture(e.pointerId);stick.current={element:e.currentTarget,id:e.pointerId};sample(e);
   }} onPointerMove={e=>{if(stick.current?.id===e.pointerId)sample(e);}}
    onPointerUp={endStick} onPointerCancel={endStick} onLostPointerCapture={endStick}>
    <span style={{transform:`translate(${knob.x*22}px,${knob.z*22}px)`}}/>
   </div>
   <p className="gf-training-keys">{equipmentActive?trainingHandsCopy(languageMode,'keys'):ruin?word(ruinEncounterWords.keys):L('WASD／矢印：移動 · J：木の練習具 · K：光の魔法 · L：盾 · Space：回避',
   'WASD / arrows: Move · J: Practice · K: Spark · L: Guard · Space: Dodge',
   'WASD／やじるし：いどう · J：きの れんしゅうぐ · K：ひかりの まほう · L：たて · Space：かいひ')}</p>
   {equipmentActive?<div className="gf-training-actions gf-training-hand-buttons">
    {TRAINING_HANDS.map(hand=>{
     const item=loadout[hand],key=hand==='left'?'J':'K';
     return <button key={hand} type="button" data-training-hand={hand} data-training-hand-item={item}
      disabled={!running||item==='empty'} aria-keyshortcuts={key} onPointerDown={e=>{
       if(!running||e.button!==0||handPointers.current[hand])return;
       e.currentTarget.setPointerCapture(e.pointerId);
       handPointers.current[hand]={element:e.currentTarget,id:e.pointerId};
       pressedHands.current.add(hand);
      }} onPointerUp={e=>releaseHand(hand,e)} onPointerCancel={e=>releaseHand(hand,e,true)} onLostPointerCapture={e=>releaseHand(hand,e,true)}
      onClick={e=>{if(e.detail===0&&running)pressedHands.current.add(hand);}}>
      <span>{trainingHandsCopy(languageMode,hand)} · {trainingHandsCopy(languageMode,item)}</span>
      <small>{trainingHandHint(languageMode,item)}</small>
     </button>;
    })}
    <button type="button" data-training-action="dodge" disabled={!running} onClick={()=>{oneShot.current='dodge';}}>{L('回避','Dodge','かいひ')}</button>
   </div>:<div className="gf-training-actions">
    <button type="button" data-training-action="practice" disabled={!running} onClick={()=>{oneShot.current='practice';}}>{ruin?word(ruinEncounterWords.tool):L('木の練習具','Practice','きの れんしゅうぐ')}</button>
    <button type="button" data-training-action="spark" disabled={!running} onClick={()=>{oneShot.current='spark';}}>{L('光の魔法','Spark','ひかりの まほう')}</button>
    <button type="button" data-training-action="dodge" disabled={!running} onClick={()=>{oneShot.current='dodge';}}>{L('回避','Dodge','かいひ')}</button>
    <button type="button" data-training-action="guard" disabled={!running} onPointerDown={e=>{
     if(!running||e.button!==0||guard.current)return;
     e.currentTarget.setPointerCapture(e.pointerId);guard.current={element:e.currentTarget,id:e.pointerId};
    }} onPointerUp={releaseGuard} onPointerCancel={releaseGuard} onLostPointerCapture={releaseGuard}>{L('盾（長押し）','Hold to guard','たて（ながおし）')}</button>
   </div>}
  </div>
  {!running&&<div className="gf-training-message">
   {mode==='brief'&&equipmentOpen&&!ruin?<FantasiaTrainingEquipment lang={languageMode} loadout={loadout}
    onEquip={(hand,item)=>setLoadout(previous=>equipTrainingHand(previous,hand,item))}
    onStart={startEquipment} onClose={()=>{setEquipmentOpen(false);requestAnimationFrame(()=>equipmentOpener.current?.focus({preventScroll:true}));}}/>:<>
   <p>{s.outcome==='complete'?(ruin?word(ruinEncounterWords.won):L('訓練を達成！','Training complete!','くんれん たっせい！')):
     s.outcome==='try-again'?(ruin?word(ruinEncounterWords.lost):L('ここまで。もう一度挑戦できます。','The round is over. Try again any time.','ここまで。もういちど やってみよう。')):
     mode==='paused'?(ruin?word(ruinEncounterWords.pause):L('訓練を一時停止しました。','Training paused.','くんれんを いちじていし しました。')):ruin?word(ruinEncounterWords.brief):
     L('金色の範囲が見えたら、外に出るか盾を構えよう。訓練は探索の保存や学習ポイントに影響しません。',
       'When the golden warning appears, move out of it or hold your guard. This does not affect exploration saves or learning points.',
       'きんいろの はんいが みえたら、そとに でるか たてを かまえよう。たんけんの ほぞんや がくしゅうポイントは かわりません。')}</p>
   {ruin&&s.outcome==='complete'&&victoryStatus&&<p role="status" data-ruin-victory-status={victoryStatus}>{word(ruinEncounterWords[victoryStatus])}</p>}
   {ruin&&(victoryStatus==='saved'||victoryStatus==='previous')&&<p data-ruin-court-hint="">{word(ruinCourtWords.hint)}</p>}
   {ruin&&victoryStatus==='failed'&&<button type="button" data-ruin-victory-retry="" onClick={saveRuinVictory}>{word(ruinEncounterWords.retry)}</button>}
   <button type="button" ref={messageButton} onClick={s.outcome==='active'?resume:restart}>{s.outcome!=='active'?L('もう一度','Try again','もういちど'):
     mode==='brief'?(ruin?word(ruinEncounterWords.begin):L('訓練を始める','Begin training','くんれんを はじめる')):(ruin?word(ruinEncounterWords.resume):L('訓練を再開','Resume training','くんれんを さいかい'))}</button>
   {mode==='brief'&&!ruin&&<button type="button" data-training-hands-open="" ref={equipmentOpener} onClick={()=>setEquipmentOpen(true)}>{trainingHandsCopy(languageMode,'label')}</button>}
   {fromExploration&&s.outcome!=='active'&&<button type="button" data-fantasia-training-outcome-exit="" onClick={exit}>{back}</button>}
   </>}
  </div>}
 </section>;
}
