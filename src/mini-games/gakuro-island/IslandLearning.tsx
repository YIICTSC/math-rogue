import React,{useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeft,BookOpen,Zap} from 'lucide-react';
import {deferredScreen} from '../../utils/deferredScreen';
import type {AnswerMode,AssignmentAnswerResult,AssignmentPayload,GameMode,LanguageMode} from '../../types';
import {ENERGY_PER_ANSWER} from './islandEnergy';

const Selection=deferredScreen(()=>import('../../components/ModeSelectionScreen'));
const Question=deferredScreen(()=>import('../../components/MiniGameProblemChallenge'));
export interface IslandProblemChoice {mode:GameMode;modePool?:string[];answerMode?:AnswerMode}
export function IslandProblemPicker({languageMode,assignment,modeCorrectCounts,modeMasteryMap,onChoose,onBack,onlineEntry}:{
 languageMode:LanguageMode;assignment?:AssignmentPayload|null;modeCorrectCounts?:Record<string,number>;modeMasteryMap?:Record<string,boolean>;onChoose:(choice:IslandProblemChoice)=>void;onBack:()=>void;onlineEntry?:React.ReactNode;
}){
 return <div className="island-problem-entry" data-island-problem-entry>{onlineEntry}<React.Suspense fallback={null}>
  <Selection languageMode={languageMode} onBack={onBack} bypassUnitRotation={Boolean(assignment)}
    modeCorrectCounts={modeCorrectCounts} modeMasteryMap={modeMasteryMap}
    fixedAnswerMode={assignment?.answerMode} onSelectMode={(mode,modePool,answerMode)=>onChoose({mode,modePool,answerMode})}/>
 </React.Suspense></div>;
}

function StudyQuestion({choice,round,languageMode,assignment,onResult,onNext}:{
 choice:IslandProblemChoice;round:number;languageMode:LanguageMode;assignment?:AssignmentPayload|null;
 onResult:(result:AssignmentAnswerResult)=>void;onNext:()=>void;
}){
 const settled=useRef(false);
 return <Question mode={choice.mode} modePool={choice.modePool} answerMode={choice.answerMode}
  assignment={assignment} isChallenge problemOffset={round} languageMode={languageMode}
  onAnswerResult={result=>{if(!settled.current){settled.current=true;onResult(result);}}}
  onComplete={()=>{if(settled.current)onNext();}}/>;
}
export function IslandStudy({choice,languageMode,assignment,energy,problemOffset,onResult,onBack}:{
 choice:IslandProblemChoice;languageMode:LanguageMode;assignment?:AssignmentPayload|null;energy:number;problemOffset:number;
 onResult:(result:AssignmentAnswerResult)=>void;onBack:()=>void;
}){
 const [round,setRound]=useState(0),initialOffset=useRef(problemOffset);
 const dialog=useRef<HTMLDialogElement>(null);
 // Study can open from a native facility dialog, so it also needs the top layer.
 useLayoutEffect(()=>{
  const el=dialog.current;if(!el)return;
  if(!el.open)el.showModal();
  return()=>{if(el.open)el.close();};
 },[]);
 const labels=languageMode==='ENGLISH'?['Back to island','Island study','Energy','per correct answer']:
  languageMode==='HIRAGANA'?['しまへ もどる','しまの べんきょう','エネルギー','せいかいごと']:['島へ戻る','島の学習','エネルギー','正解ごと'];
 return <dialog ref={dialog} className="island-study" onCancel={e=>{e.preventDefault();onBack();}} aria-modal="true" aria-label={labels[1]} data-island-study data-island-question={round+1}>
  <header><button type="button" autoFocus onClick={onBack}><ArrowLeft size={16}/>{labels[0]}</button><strong><BookOpen size={16}/>{labels[1]}</strong><span aria-live="polite"><Zap size={15}/>{labels[2]} {energy} · +{ENERGY_PER_ANSWER} / {labels[3]}</span></header>
  <div className="island-study-question"><React.Suspense fallback={null}>
    <StudyQuestion key={round} choice={choice} round={initialOffset.current+round} languageMode={languageMode} assignment={assignment}
      onResult={onResult} onNext={()=>setRound(i=>i+1)}/>
  </React.Suspense></div>
 </dialog>;
}
