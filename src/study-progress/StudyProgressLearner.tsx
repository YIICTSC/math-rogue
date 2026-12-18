import React,{useEffect,useRef,useState} from 'react';
import {joinStudyProgressRoom,type StudyProgressGuest,type StudyProgressStatus,type StudyProgressUpdate} from './progressRoom';
import {bindStudyProgressTelemetry,recordStudyProgressStage} from './progressTelemetry';
import {forgetStudyProgressInvite,rememberStudyProgressInvite,type StudyProgressInvite} from './progressInvite';
import {studyProgressName,STUDY_PROGRESS_NAME_LIMIT} from './progressIdentity';
import {useStudyProgressTheme} from './useStudyProgressTheme';
import './studyProgress.css';

type Props={invite:StudyProgressInvite;assignmentReady:boolean;percent:number;english?:boolean};
export default function StudyProgressLearner({invite,assignmentReady,percent,english}:Props){
  const t=(ja:string,en:string)=>english?en:ja;
  const [theme,toggleTheme]=useStudyProgressTheme();
  const [displayName,setDisplayName]=useState('');
  const validName=studyProgressName(displayName);
  const guest=useRef<StudyProgressGuest|null>(null),unlisten=useRef<(()=>void)|null>(null);
  const alive=useRef(false),version=useRef(0),percentRef=useRef(percent);
  const [status,setStatus]=useState<StudyProgressStatus>('closed'),[accepted,setAccepted]=useState(false);
  const [seat,setSeat]=useState(''),[dismissed,setDismissed]=useState(false),[confirmExit,setConfirmExit]=useState(false);
  const [projected,setProjected]=useState(false);
  percentRef.current=percent;
  const cleanup=()=>{
    unlisten.current?.();unlisten.current=null;
    guest.current?.close();guest.current=null;
  };
  useEffect(()=>{
    alive.current=true;
    return()=>{alive.current=false;version.current++;cleanup();};
  },[invite.code,invite.assignmentId]);
  useEffect(()=>{
    if(accepted&&assignmentReady&&unlisten.current)recordStudyProgressStage(invite.assignmentId,percent);
  },[accepted,assignmentReady,invite.assignmentId,percent]);
  useEffect(()=>{
    if(accepted&&!assignmentReady){version.current++;cleanup();setStatus('closed');}
  },[accepted,assignmentReady]);
  const dismiss=()=>{
    version.current++;cleanup();setDismissed(true);forgetStudyProgressInvite(invite);
  };
  const join=()=>{
    if(!assignmentReady||guest.current||!validName)return;
    const current=++version.current,active=()=>alive.current&&current===version.current;
    setStatus('connecting');
    try{
      guest.current=joinStudyProgressRoom(invite.code,{
        displayName:validName,
        onStatus:next=>{
          if(!active())return;
          setStatus(next);
          if(next==='closed'||next==='full'||next==='error'){
            unlisten.current?.();unlisten.current=null;
            guest.current=null;
          }
        },
        onResume:own=>{
          if(!active())return;
          setSeat(own.alias);rememberStudyProgressInvite(invite);
          if(!unlisten.current){
            const publish=(draft:StudyProgressUpdate)=>guest.current?.report(draft);
            unlisten.current=bindStudyProgressTelemetry(invite.assignmentId,{correct:own.correct,gameProgress:own.gameProgress},publish);
            recordStudyProgressStage(invite.assignmentId,percentRef.current);
          }
          setAccepted(true);
        },
      });
    }catch{if(active())setStatus('error');}
  };
  if(dismissed)return null;
  const statusLabel=status==='reconnecting'?t('再接続しています','Reconnecting'):
    status==='full'?t('40人で満席です。先生に知らせてください。','This room is full (40 learners). Tell your teacher.'):
    status==='error'||status==='closed'?t('先生との接続を確認してください。','Check the connection with your teacher.'):
      t('先生に進捗を共有中','Sharing progress with your teacher');
  if(accepted&&!projected)return <aside className="study-progress-learner-pill" data-theme={theme} aria-label={t('進捗共有の状態','Progress sharing status')}>
    <button type="button" onClick={()=>setProjected(true)} aria-label={t('進捗共有を確認','Check progress sharing')}><b>{seat}</b><span role="status">{statusLabel}</span></button>
  </aside>;
  return <section className="study-progress-join" data-theme={theme} role="dialog" aria-modal="true" aria-label={t('課題の進捗確認に参加','Join assignment monitoring')}>
    <div className="study-progress-start">
      <div className="sp-join-top"><p className="sp-eyebrow">CLASSROOM / LEARNING PROGRESS</p>
        <button type="button" onClick={toggleTheme} aria-label={theme==='dark'?t('ライトモードに切り替える','Switch to light mode'):t('ダークモードに切り替える','Switch to dark mode')}>{theme==='dark'?t('ライト','Light'):t('ダーク','Dark')}</button></div>
      <h2>{accepted?t('先生への進捗共有','Sharing with your teacher'):t('課題の進捗確認に参加する','Join assignment monitoring')}</h2>
      {accepted?<p role="status"><b>{seat}</b>　{statusLabel}</p>:<p>{t('参加名、単元名、正解数、進捗を先生に共有します。参加名は先生が教室に映すことがあります。本名や答えの内容は入力しないでください。','Your teacher receives your display name, study unit, number correct, and progress. They may project your display name. Please do not enter your real name or answers.')}</p>}
      {!assignmentReady&&<p role="alert">{t('対応する課題が開かれていません。先生から配られたリンクを開き直してください。','The matching assignment is not open. Reopen your teacher’s link.')}</p>}
      {!accepted&&(status==='full'||status==='error')&&<p role="alert">{statusLabel}</p>}
      {!accepted?<form className="sp-join-form" onSubmit={e=>{e.preventDefault();join();}}>
        <label htmlFor="sp-display-name">{t('参加名','Display name')}</label>
        <input id="sp-display-name" value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={STUDY_PROGRESS_NAME_LIMIT*2} placeholder={t('ニックネーム（16文字まで）','Nickname (up to 16 characters)')} autoComplete="off" spellCheck={false} required disabled={status==='connecting'||status==='reconnecting'}/>
        {displayName&&!validName&&<small role="alert">{t('参加名は16文字以内で入力してください。','Use a valid display name with up to 16 characters.')}</small>}
        <div className="sp-join-actions">
        <button type="submit" className="sp-primary" disabled={!validName||!assignmentReady||status==='connecting'||status==='reconnecting'}>{status==='connecting'?t('接続しています…','Connecting…'):t('参加する','Join')}</button>
        <button type="button" onClick={dismiss}>{t('共有せずに進む','Continue without sharing')}</button>
      </div></form>:<div className="sp-join-actions">
        <button type="button" className="sp-primary" onClick={()=>{setProjected(false);setConfirmExit(false);}}>{t('課題に戻る','Return to assignment')}</button>
        {(status==='closed'||status==='error')&&<button type="button" disabled={!assignmentReady} onClick={join}>{t('再接続','Reconnect')}</button>}
        <button type="button" onClick={()=>confirmExit?dismiss():setConfirmExit(true)}>{confirmExit?t('共有を終了する','Confirm end sharing'):t('共有を終了','End sharing')}</button>
      </div>}
    </div>
  </section>;
}
