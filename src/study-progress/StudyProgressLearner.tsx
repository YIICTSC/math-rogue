import React,{useEffect,useRef,useState} from 'react';
import {joinStudyProgressRoom,type StudyProgressGuest,type StudyProgressStatus,type StudyProgressUpdate} from './progressRoom';
import {bindStudyProgressTelemetry,isStudyProgressUnitLabel,recordStudyProgressStage,STUDY_PROGRESS_NOT_STARTED} from './progressTelemetry';
import {forgetStudyProgressInvite,readStudyProgressSession,rememberStudyProgressSession,supersedeStudyProgressSession,type StudyProgressInvite} from './progressInvite';
import {readStudyProgressAttendanceNumber,rememberStudyProgressAttendanceNumber,studyProgressAttendanceNumber,studyProgressName,STUDY_PROGRESS_ATTENDANCE_NUMBERS,STUDY_PROGRESS_NAME_LIMIT} from './progressIdentity';
import {useStudyProgressTheme} from './useStudyProgressTheme';
import './studyProgress.css';

type Props={invite:StudyProgressInvite;assignmentReady:boolean;percent:number;english?:boolean};
export default function StudyProgressLearner({invite,assignmentReady,percent,english}:Props){
  const t=(ja:string,en:string)=>english?en:ja;
  const [theme,toggleTheme]=useStudyProgressTheme();
  const [restored]=useState(()=>{const prior=readStudyProgressSession();return prior?.invite.code===invite.code?prior:null;});
  const [displayName,setDisplayName]=useState(restored?.displayName??'');
  const [attendanceNumber,setAttendanceNumber]=useState<number|null>(()=>restored?.attendanceNumber??readStudyProgressAttendanceNumber(invite.code));
  const validName=studyProgressName(displayName);
  const guest=useRef<StudyProgressGuest|null>(null),unlisten=useRef<(()=>void)|null>(null);
  const alive=useRef(false),version=useRef(0),percentRef=useRef(percent);
  const [status,setStatus]=useState<StudyProgressStatus>('closed'),[accepted,setAccepted]=useState(false);
  const [dismissed,setDismissed]=useState(false),[confirmExit,setConfirmExit]=useState(false);
  const [projected,setProjected]=useState(false),[ended,setEnded]=useState(false);
  const ready=invite.assignmentId===null||assignmentReady||accepted||!!restored;
  percentRef.current=percent;
  const cleanup=()=>{
    unlisten.current?.();unlisten.current=null;
    guest.current?.close();guest.current=null;
  };
  useEffect(()=>{
    alive.current=true;
    supersedeStudyProgressSession(invite);
    return()=>{alive.current=false;version.current++;cleanup();};
  },[invite.code,invite.assignmentId]);
  useEffect(()=>{
    if(accepted&&unlisten.current)recordStudyProgressStage(invite.code,percent);
  },[accepted,invite.code,percent]);
  const dismiss=()=>{
    version.current++;cleanup();setDismissed(true);forgetStudyProgressInvite(invite);
  };
  const join=()=>{
    if(!ready||ended||guest.current||!validName||attendanceNumber===null)return;
    const current=++version.current,active=()=>alive.current&&current===version.current;
    setStatus('connecting');
    try{
      guest.current=joinStudyProgressRoom(invite.code,{
        displayName:validName,attendanceNumber,
        onAttendanceMismatch:original=>{
          if(active()){setAttendanceNumber(original);rememberStudyProgressAttendanceNumber(invite.code,original);}
        },
        onStatus:next=>{
          if(!active())return;
          setStatus(next);
          if(next==='closed'){forgetStudyProgressInvite(invite);setEnded(true);}
          if(next!=='connecting'&&next!=='reconnecting'&&next!=='connected'){
            unlisten.current?.();unlisten.current=null;
            guest.current=null;
          }
        },
        onResume:own=>{
          if(!active())return;
          setAttendanceNumber(own.attendanceNumber);
          rememberStudyProgressAttendanceNumber(invite.code,own.attendanceNumber);
          if(!unlisten.current){
            const previous=readStudyProgressSession();
            const local=previous?.invite.code===invite.code&&previous.attendanceNumber===own.attendanceNumber?previous.snapshot:undefined;
            const localUnit=local&&local.correct>=own.correct&&local.gameProgress>=own.gameProgress?local.unit:undefined;
            const unit=isStudyProgressUnitLabel(localUnit)?localUnit:
              isStudyProgressUnitLabel(own.unit)?own.unit:STUDY_PROGRESS_NOT_STARTED;
            const publish=(draft:StudyProgressUpdate)=>{
              rememberStudyProgressSession({invite,displayName:validName,attendanceNumber:own.attendanceNumber,snapshot:draft});
              guest.current?.report(draft);
            };
            unlisten.current=bindStudyProgressTelemetry(invite.code,{
              unit,correct:Math.max(local?.correct??0,own.correct),gameProgress:Math.max(local?.gameProgress??0,own.gameProgress),
            },publish);
            recordStudyProgressStage(invite.code,percentRef.current);
          }
          setAccepted(true);
        },
      });
    }catch{if(active())setStatus('error');}
  };
  useEffect(()=>{
    if(!restored)return;
    let cancelled=false;
    queueMicrotask(()=>{if(!cancelled)join();});
    return()=>{cancelled=true;};
  },[invite.code]);
  useEffect(()=>{
    if(!accepted)return;
    const resume=(event:PageTransitionEvent)=>{if(event.persisted&&!guest.current&&!ended)join();};
    window.addEventListener('pageshow',resume);
    return()=>window.removeEventListener('pageshow',resume);
  },[accepted,ended,invite.code,attendanceNumber,displayName]);
  if(dismissed)return null;
  const attendanceLabel=t('出席番号 '+attendanceNumber,'Attendance no. '+attendanceNumber);
  const waiting=status==='connecting'||status==='reconnecting';
  const statusLabel=status==='reconnecting'?t('再接続しています','Reconnecting'):
    status==='full'?t('40人で満席です。先生に知らせてください。','This room is full (40 learners). Tell your teacher.'):
    status==='attendance-in-use'?t('この出席番号は使用中です。別の番号を選ぶか、先生に確認してください。','This attendance number is taken. Choose another number or ask your teacher.'):
    status==='attendance-mismatch'?t('前回の出席番号を選び直しました。もう一度「参加する」を押してください。','Your previous number has been restored. Select Join again.'):
    status==='update-needed'?t('先生用の確認画面が古いようです。先生に新しいリンクを作ってもらってください。','Ask your teacher to reload the teacher screen and create a new link.'):
    ended?t('先生が部屋を終了しました。','This progress room has ended.'):
    status==='error'||status==='closed'?t('先生との接続を確認してください。','Check the connection with your teacher.'):
      t('先生に進捗を共有中','Sharing progress with your teacher');
  if(accepted&&!projected)return <aside className="study-progress-learner-pill" data-theme={theme} aria-label={t('進捗共有の状態','Progress sharing status')}>
    <button type="button" onClick={()=>setProjected(true)} aria-label={t('進捗共有を確認','Check progress sharing')}><b>{attendanceLabel}</b><span role="status">{statusLabel}</span></button>
  </aside>;
  return <section className="study-progress-join" data-theme={theme} role="dialog" aria-modal="true" aria-label={t('課題の進捗確認に参加','Join assignment monitoring')}>
    <div className="study-progress-start">
      <div className="sp-join-top"><p className="sp-eyebrow">CLASSROOM / LEARNING PROGRESS</p>
        <button type="button" onClick={toggleTheme} aria-label={theme==='dark'?t('ライトモードに切り替える','Switch to light mode'):t('ダークモードに切り替える','Switch to dark mode')}>{theme==='dark'?t('ライト','Light'):t('ダーク','Dark')}</button></div>
      <h2>{accepted?t('先生への進捗共有','Sharing with your teacher'):t('課題の進捗確認に参加する','Join assignment monitoring')}</h2>
      {accepted?<p role="status"><b>{attendanceLabel}</b>　{statusLabel}</p>:<p>{t('参加後は課題の達成や単元の切り替え後も、出席番号・参加名・現在の単元・累計正解数・進捗を先生と共有します。共有はいつでも終了できます。本名や答えの内容は入力しないでください。','Your attendance number, display name, current unit, total correct answers and progress are shared while you are in the room, even after completing the assignment or switching units. You can end sharing anytime. Do not enter your real name or answers.')}</p>}
      {!ready&&<p role="alert">{t('対応する課題が開かれていません。先生から配られたリンクを開き直してください。','The matching assignment is not open. Reopen your teacher’s link.')}</p>}
      {!accepted&&(ended||status!=='closed'&&status!=='connected'&&!waiting)&&<p role="alert">{statusLabel}</p>}
      {!accepted?<form className="sp-join-form" onSubmit={e=>{e.preventDefault();join();}}>
        <label htmlFor="sp-attendance-number">{t('出席番号','Attendance number')}</label>
        <select id="sp-attendance-number" value={attendanceNumber??''} required disabled={waiting}
          onChange={e=>{setAttendanceNumber(studyProgressAttendanceNumber(Number(e.target.value)));setStatus('closed');}}>
          <option value="" disabled>{t('1〜40から選ぶ','Select 1–40')}</option>
          {STUDY_PROGRESS_ATTENDANCE_NUMBERS.map(number=><option key={number} value={number}>{number}</option>)}
        </select>
        <label htmlFor="sp-display-name">{t('参加名','Display name')}</label>
        <input id="sp-display-name" value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={STUDY_PROGRESS_NAME_LIMIT*2} placeholder={t('ニックネーム（16文字まで）','Nickname (up to 16 characters)')} autoComplete="off" spellCheck={false} required disabled={waiting}/>
        {displayName&&!validName&&<small role="alert">{t('参加名は16文字以内で入力してください。','Use a valid display name with up to 16 characters.')}</small>}
        <div className="sp-join-actions">
        <button type="submit" className="sp-primary" disabled={!validName||attendanceNumber===null||!ready||waiting||ended}>{status==='connecting'?t('接続しています…','Connecting…'):t('参加する','Join')}</button>
        <button type="button" onClick={dismiss}>{t('共有せずに進む','Continue without sharing')}</button>
      </div></form>:<div className="sp-join-actions">
        <button type="button" className="sp-primary" onClick={()=>{setProjected(false);setConfirmExit(false);}}>{t('学習に戻る','Return to learning')}</button>
        {!ended&&(status==='closed'||status==='error')&&<button type="button" disabled={!ready} onClick={join}>{t('再接続','Reconnect')}</button>}
        <button type="button" onClick={()=>confirmExit?dismiss():setConfirmExit(true)}>{confirmExit?t('共有を終了する','Confirm end sharing'):t('共有を終了','End sharing')}</button>
      </div>}
    </div>
  </section>;
}
