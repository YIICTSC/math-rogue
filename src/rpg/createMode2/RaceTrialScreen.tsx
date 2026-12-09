import {useEffect,useMemo,useRef,useState} from 'react';
import type {LanguageMode} from '../../types';
import {copy} from '../town/catalog';
import ProjectTrialPanel from './ProjectTrialPanel';
import {RaceTrialHud} from './RaceTrialHud';
import type {CreateModeTemplateV1} from './templateCatalog';
import {createLocalGoalRaceTrial,createLocalRaceTrial,type LocalRaceTrial} from './raceTrial';

export default function RaceTrialScreen({languageMode,onBack,course,titleOverride}:{languageMode:LanguageMode;onBack:()=>void;course?:CreateModeTemplateV1;titleOverride?:string}){
  const title=titleOverride??copy({ja:'天空アスレチック',en:'Sky Athletics',hi:'てんくう アスレチック'},languageMode);
  const [attempt,setAttempt]=useState<LocalRaceTrial>();
  const [notice,setNotice]=useState('');
  const open=()=>{
    const result=attempt?.restart()??(course?createLocalGoalRaceTrial(course):createLocalRaceTrial());
    if(result.ok===true){setNotice('');setAttempt(result.value);}
    else setNotice(copy({ja:'コースを開始できませんでした。',en:'Could not start this course.',hi:'コースを はじめられませんでした。'},languageMode));
  };
  const trial=useMemo(()=>attempt&&({world:attempt.world,submit:attempt.submit,canGather:false,canPlace:false}),[attempt]);
  if(!attempt||!trial)return <section className="creative-scenario-setup" aria-label={title}><div className="creative-scenario-header">
    <button type="button" onClick={onBack}>{copy({ja:'制作へ戻る',en:'Back to Create Mode',hi:'せいさくへ もどる'},languageMode)}</button>
    <h1>{title}</h1><RaceTrialHud status="ready" checkpoint={0} checkpoints={course?.objective.kind==='goal-order'?course.objective.checkpoints.length:2} elapsedMs={0} onStart={open} languageMode={languageMode}/>
    {notice&&<p role="alert">{notice}</p>}
  </div></section>;
  // HUD reads the authoritative match on each renderer update rather than running a second clock.
  const liveHud=<RaceHudLive key={attempt.snapshot().match.startedAt} attempt={attempt} languageMode={languageMode} retry={open} onBack={onBack}/>;
  return <ProjectTrialPanel title={title} trial={trial} languageMode={languageMode} onBack={onBack}
    race={{active:true,tick:attempt.tick,markers:attempt.markers,readProgress:attempt.snapshot,hud:liveHud}}/>;
}

function RaceHudLive({attempt,languageMode,retry,onBack}:{attempt:LocalRaceTrial;languageMode:LanguageMode;retry:()=>void;onBack:()=>void}){
  const [snapshot,setSnapshot]=useState(()=>attempt.snapshot());
  const [respawnUntil,setRespawnUntil]=useState(0);
  const falls=useRef(0);
  useEffect(()=>{falls.current=0;setRespawnUntil(0);const timer=window.setInterval(()=>{
    const next=attempt.snapshot();
    if(next.falls>falls.current){falls.current=next.falls;setRespawnUntil(Date.now()+2500);}
    setSnapshot(next);
  },100);return()=>window.clearInterval(timer);},[attempt]);
  return <RaceTrialHud checkpoint={snapshot.passedCheckpoints} checkpoints={snapshot.checkpointCount} elapsedMs={snapshot.elapsedMs}
    status={snapshot.finished?'finished':'running'} notice={Date.now()<respawnUntil?'respawn':undefined} onRetry={retry} onNext={onBack} languageMode={languageMode}/>;
}
