import React,{useCallback,useEffect,useMemo,useRef} from 'react';
import ProblemChallengeScreen from '../components/ProblemChallengeScreen';
import {storageService} from '../services/storageService';
import type {AssignmentAnswerResult,LanguageMode} from '../types';
import {classroomPracticeAssignment,classroomUnit,type ClassroomUnitCommand} from './classroomUnits';

type Props={command:ClassroomUnitCommand;languageMode:LanguageMode;theme:string;switching:boolean;onOpened(rev:number):void;
  onAnswered(rev:number):void;onBoundary():void;onManage():void;onCorrectAnswers?(mode:string,count:number):void};
export default function ClassroomLesson({command,languageMode,theme,switching,onOpened,onAnswered,onBoundary,onManage,onCorrectAnswers}:Props){
  const unit=classroomUnit(command.unitId),opened=useRef(false),manageable=useRef<HTMLButtonElement>(null);
  const source=useMemo(()=>unit?classroomPracticeAssignment(unit,command.revision):null,[unit,command.revision]);
  useEffect(()=>{
    const prior=document.activeElement as HTMLElement|null;manageable.current?.focus();
    return()=>{if(prior?.isConnected)prior.focus();};
  },[]);
  const onQuestionPresented=useCallback((mode:string)=>{
    if(opened.current||!unit?.modes.includes(mode))return;
    opened.current=true;onOpened(command.revision);
  },[unit,command.revision,onOpened]);
  const answer=useCallback((result:AssignmentAnswerResult)=>{
    if(!unit?.modes.includes(result.mode))return;
    storageService.saveAssignmentAnswer({...result,answeredAt:new Date().toISOString()});
    if(opened.current)onAnswered(command.revision);
  },[unit,command.revision,onAnswered]);
  if(!unit||!source)return null;
  const en=languageMode==='ENGLISH';
  return <section className="study-progress-lesson" role="dialog" aria-modal="true" aria-labelledby="sp-classroom-unit-title"
    data-classroom-unit={unit.id} data-theme={theme} data-gamepad-modal onKeyDown={event=>{
      if(event.key!=='Tab')return;
      const options=[...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]')].filter(n=>n.getClientRects().length);
      if(event.shiftKey&&document.activeElement===options[0]||!event.shiftKey&&document.activeElement===options.at(-1)){
        event.preventDefault();(event.shiftKey?options.at(-1):options[0])?.focus();
      }
    }}>
    <header className="sp-lesson-bar"><div><small>{en?'Teacher’s selected unit':'先生の指定単元'}</small>
      <h2 id="sp-classroom-unit-title">{unit.label}</h2>
      {switching&&<span role="status">{en?'The teacher’s next unit starts after this question.':'この問題のあと、先生が指定した単元に切り替わります。'}</span>}
    </div><button ref={manageable} type="button" onClick={onManage}>{en?'Manage sharing':'進捗共有・退出'}</button></header>
    <div className="sp-lesson-content"><ProblemChallengeScreen assignment={source} onBack={onManage} languageMode={languageMode}
      onAnswerResult={answer} onCorrectAnswers={onCorrectAnswers} onQuestionPresented={onQuestionPresented} onQuestionBoundary={onBoundary}/></div>
  </section>;
}
