import React,{useCallback,useEffect,useRef,useState} from 'react';
import {deferredScreen} from '../utils/deferredScreen';
import type {LanguageMode} from '../types';
import type {ClassroomUnitCommand} from './classroomUnits';
import {joinStudyProgressRoom,type StudyProgressGuest,type StudyProgressStatus,type StudyProgressUpdate} from './progressRoom';
import {bindStudyProgressTelemetry,isStudyProgressUnitLabel,recordStudyProgressStage,STUDY_PROGRESS_NOT_STARTED} from './progressTelemetry';
import {forgetStudyProgressInvite,readStudyProgressSession,rememberStudyProgressSession,supersedeStudyProgressSession,type StudyProgressInvite} from './progressInvite';
import {readStudyProgressAttendanceNumber,rememberStudyProgressAttendanceNumber,studyProgressAttendanceNumber,studyProgressName,STUDY_PROGRESS_ATTENDANCE_NUMBERS,STUDY_PROGRESS_NAME_LIMIT} from './progressIdentity';
import {useStudyProgressTheme} from './useStudyProgressTheme';
import './studyProgress.css';

const ClassroomLesson=deferredScreen(()=>import('./ClassroomLesson'),{pending:({languageMode})=><aside className="study-progress-lesson-wait" role="status">{languageMode==='ENGLISH'?'Loading your teacher’s unit…':languageMode==='HIRAGANA'?'せんせいが えらんだ たんげんを じゅんびちゅう':'先生の指定単元を準備中'}</aside>});
type Props={invite:StudyProgressInvite;assignmentReady:boolean;percent:number;english?:boolean;languageMode?:LanguageMode;
  canStartTeacherLesson?:boolean;practiceBoundary?:number;inOrdinaryPractice?:boolean;
  onClassroomLessonActive?(active:boolean):void;onClassroomCorrectAnswers?(mode:string,count:number):void;};
export default function StudyProgressLearner({invite,assignmentReady,percent,english,languageMode,canStartTeacherLesson=false,
  practiceBoundary=0,inOrdinaryPractice=false,onClassroomLessonActive,onClassroomCorrectAnswers}:Props){
  const t=(ja:string,en:string)=>english?en:ja;
  const [theme,toggleTheme]=useStudyProgressTheme();
  const [restored]=useState(()=>{const prior=readStudyProgressSession();return prior?.invite.code===invite.code?prior:null;});
  const [teacherConsent,setTeacherConsent]=useState(restored?.teacherUnitConsent===true);
  const [queued,setQueued]=useState<{command:ClassroomUnitCommand;afterBoundary:number}|null>(null);
  const lessonQueue=useRef(queued);lessonQueue.current=queued;
  const [lesson,setLesson]=useState<ClassroomUnitCommand|null>(null);
  const openedRevision=useRef(0),boundaryRef=useRef(practiceBoundary);
  boundaryRef.current=practiceBoundary;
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
  const hasLesson=!!lesson&&!ended&&!dismissed;
  useEffect(()=>{
    onClassroomLessonActive?.(hasLesson);
    return()=>{if(hasLesson)onClassroomLessonActive?.(false);};
  },[hasLesson,onClassroomLessonActive]);
  useEffect(()=>{
    if(!queued||!accepted||ended||dismissed)return;
    if(lesson&&openedRevision.current===lesson.revision)return;
    if(!lesson&&!canStartTeacherLesson&&!(inOrdinaryPractice&&practiceBoundary>queued.afterBoundary))return;
    setLesson(queued.command);setQueued(null);
  },[queued,accepted,ended,dismissed,lesson,canStartTeacherLesson,inOrdinaryPractice,practiceBoundary]);
  const acknowledgeOpen=useCallback((revision:number)=>{
    openedRevision.current=revision;
    guest.current?.acknowledgeClassroomUnit(revision,'opened');
  },[]);
  const acknowledgeAnswer=useCallback((revision:number)=>guest.current?.acknowledgeClassroomUnit(revision,'answered'),[]);
  const nextLesson=useCallback(()=>{const queued=lessonQueue.current;if(queued){setLesson(queued.command);setQueued(null);}},[]);
  const dismiss=()=>{
    version.current++;cleanup();setLesson(null);setQueued(null);setDismissed(true);forgetStudyProgressInvite(invite);
  };
  const join=(permission=teacherConsent)=>{
    const allowTeacher=permission&&!!invite.teacherKey;
    if(!ready||ended||guest.current||!validName||attendanceNumber===null)return;
    const current=++version.current,active=()=>alive.current&&current===version.current;
    setStatus('connecting');
    try{
      guest.current=joinStudyProgressRoom(invite.code,{
        displayName:validName,attendanceNumber,teacherKey:invite.teacherKey,teacherUnitConsent:allowTeacher?true:undefined,
        onClassroomUnit:command=>{if(active()&&allowTeacher)setQueued({command,afterBoundary:boundaryRef.current});},
        onAttendanceMismatch:original=>{
          if(active()){setAttendanceNumber(original);rememberStudyProgressAttendanceNumber(invite.code,original);}
        },
        onStatus:next=>{
          if(!active())return;
          setStatus(next);
          if(next==='closed'){forgetStudyProgressInvite(invite);setLesson(null);setQueued(null);setEnded(true);}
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
              rememberStudyProgressSession({invite,displayName:validName,attendanceNumber:own.attendanceNumber,snapshot:draft,teacherUnitConsent:allowTeacher?true:undefined});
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
      setTeacherConsent(allowTeacher);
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
  const enableTeacherUnits=()=>{version.current++;cleanup();join(true);};
  const lessonSurface=hasLesson?<ClassroomLesson key={lesson.revision} command={lesson} languageMode={languageMode??(english?'ENGLISH':'JAPANESE')}
    theme={theme} switching={!!queued} onOpened={acknowledgeOpen} onAnswered={acknowledgeAnswer} onBoundary={nextLesson}
    onCorrectAnswers={onClassroomCorrectAnswers} onManage={()=>setProjected(true)}/>:null;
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
  if(accepted&&!projected)return <>{lessonSurface}<aside className="study-progress-learner-pill" data-theme={theme} aria-label={t('進捗共有の状態','Progress sharing status')}>
    <button type="button" onClick={()=>setProjected(true)} aria-label={t('進捗共有を確認','Check progress sharing')}><b>{attendanceLabel}</b><span role="status">{queued?t('先生の単元切替を待機中','Teacher’s unit change is queued'):statusLabel}</span></button>
  </aside></>;
  return <>{lessonSurface}<section className="study-progress-join" data-theme={theme} role="dialog" aria-modal="true" aria-label={t('課題の進捗確認に参加','Join assignment monitoring')}>
    <div className="study-progress-start">
      <div className="sp-join-top"><p className="sp-eyebrow">CLASSROOM / LEARNING PROGRESS</p>
        <button type="button" onClick={toggleTheme} aria-label={theme==='dark'?t('ライトモードに切り替える','Switch to light mode'):t('ダークモードに切り替える','Switch to dark mode')}>{theme==='dark'?t('ライト','Light'):t('ダーク','Dark')}</button></div>
      <h2>{accepted?t('先生への進捗共有','Sharing with your teacher'):t('課題の進捗確認に参加する','Join assignment monitoring')}</h2>
      {accepted?<p role="status"><b>{attendanceLabel}</b>　{statusLabel}</p>:<p>{t('参加後は課題の達成や単元の切り替え後も、出席番号・参加名・現在の単元・累計正解数・進捗を先生と共有します。共有はいつでも終了できます。本名や答えの内容は入力しないでください。','Your attendance number, display name, current unit, total correct answers and progress are shared while you are in the room, even after completing the assignment or switching units. You can end sharing anytime. Do not enter your real name or answers.')}</p>}
      {!accepted&&invite.teacherKey&&<p className="sp-teacher-consent">{t('「参加する」を押すと、この部屋の先生が追加確認なしで実施単元を変更できます。回答や対戦の途中は区切りまで待ちます。','By joining, you allow this room’s teacher to change your study unit without asking again. Active questions and games wait for a safe point.')}</p>}
      {accepted&&invite.teacherKey&&!teacherConsent&&!ended&&<p className="sp-teacher-consent">{t('以前の参加設定では進捗だけ共有しています。先生からの単元切替も許可できます。','Your earlier consent shares progress only. You can also allow teacher unit changes.')}</p>}
      {!ready&&<p role="alert">{t('対応する課題が開かれていません。先生から配られたリンクを開き直してください。','The matching assignment is not open. Reopen your teacher’s link.')}</p>}
      {!accepted&&(ended||status!=='closed'&&status!=='connected'&&!waiting)&&<p role="alert">{statusLabel}</p>}
      {!accepted?<form className="sp-join-form" onSubmit={e=>{e.preventDefault();join(true);}}>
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
        {!ended&&(status==='closed'||status==='error')&&<button type="button" disabled={!ready} onClick={()=>join()}>{t('再接続','Reconnect')}</button>}
        {invite.teacherKey&&!teacherConsent&&!ended&&!waiting&&<button type="button" onClick={enableTeacherUnits}>{t('単元切替も許可する','Allow teacher unit changes')}</button>}
        <button type="button" onClick={()=>confirmExit?dismiss():setConfirmExit(true)}>{confirmExit?t('共有を終了する','Confirm end sharing'):t('共有を終了','End sharing')}</button>
      </div>}
    </div>
  </section></>;
}
