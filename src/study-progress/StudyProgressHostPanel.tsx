import React, {useEffect,useRef,useState} from 'react';
import {
  buildStudyProgressInvite, createStudyProgressHost, MAX_STUDY_PROGRESS_PARTICIPANTS,
  type StudyProgressHost, type StudyProgressRow, type StudyProgressStatus,
} from './progressRoom';
import {orderedStudyProgressNumbers,type StudyProgressOrder} from './progressIdentity';
import {classroomUnit} from './classroomUnits';
import ClassroomUnitPicker from './ClassroomUnitPicker';
import {isStudyProgressUnitLabel,STUDY_PROGRESS_NOT_STARTED} from './progressTelemetry';
import {useStudyProgressTheme} from './useStudyProgressTheme';
import './studyProgress.css';

type Props = {
  assignmentUrl:string;
  hasAssignment?:boolean;
  english?:boolean;
  onClose():void;
};
export default function StudyProgressHostPanel({assignmentUrl,hasAssignment=true,english,onClose}:Props){
  const t=(ja:string,en:string)=>english?en:ja;
  const [theme,toggleTheme]=useStudyProgressTheme();
  const [teacherNames,setTeacherNames]=useState(true),[projectionNames,setProjectionNames]=useState(false);
  const [rows,setRows]=useState<StudyProgressRow[]>([]),[order,setOrder]=useState<StudyProgressOrder>('attendance');
  const [status,setStatus]=useState<StudyProgressStatus>('closed');
  const [link,setLink]=useState(''),[projection,setProjection]=useState(false);
  const showNames=projection?projectionNames:teacherNames;
  const [notice,setNotice]=useState(''),[confirmClose,setConfirmClose]=useState(false);
  const [unitTarget,setUnitTarget]=useState<'all'|number|null>(null),[unitNotice,setUnitNotice]=useState('');
  const host=useRef<StudyProgressHost|null>(null),alive=useRef(false),version=useRef(0),busy=useRef(false);
  const surface=useRef<HTMLElement>(null),input=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    alive.current=true;
    return ()=>{alive.current=false;version.current++;host.current?.close();host.current=null;};
  },[]);
  const start=async()=>{
    if(busy.current||host.current)return;
    busy.current=true;const attempt=++version.current;
    const active=()=>alive.current&&version.current===attempt;
    setStatus('connecting');setNotice('');
    try{
      const room=await createStudyProgressHost({
        onUpdate:next=>{if(active())setRows(next);},
        onStatus:next=>{if(active())setStatus(next);},
      });
      if(!active()){room.close();return;}
      host.current=room;
      setLink(buildStudyProgressInvite(assignmentUrl,room.code,room.teacherKey));
    }catch{
      if(active()){host.current?.close();host.current=null;setStatus('error');}
    }finally{busy.current=false;}
  };
  const copy=async()=>{
    if(!link)return;
    try{await navigator.clipboard.writeText(link);setNotice(t('URLをコピーしました','Link copied'));}
    catch{input.current?.focus();input.current?.select();setNotice(t('選択したURLをコピーしてください。','Copy the selected link.'));}
  };
  const project=()=>{
    setTeacherNames(false);setProjectionNames(false);setProjection(true);setNotice('');setUnitTarget(null);
    if(surface.current?.requestFullscreen&&!document.fullscreenElement)
      void surface.current.requestFullscreen().catch(()=>{});
  };
  const stopProject=()=>{
    if(document.fullscreenElement===surface.current)void document.exitFullscreen().catch(()=>{});
    setProjection(false);
  };
  useEffect(()=>{
    if(!projection)return;
    const exit=(e:KeyboardEvent)=>{if(e.key==='Escape')stopProject();};
    const fullscreen=()=>{if(!document.fullscreenElement)setProjection(false);};
    window.addEventListener('keydown',exit);
    document.addEventListener('fullscreenchange',fullscreen);
    return()=>{
      window.removeEventListener('keydown',exit);
      document.removeEventListener('fullscreenchange',fullscreen);
    };
  },[projection]);
  const close=()=>{
    stopProject();version.current++;host.current?.close();host.current=null;onClose();
  };
  const byAttendance=new Map(rows.map(row=>[row.attendanceNumber,row]));
  const numbers=orderedStudyProgressNumbers(rows,order);
  const connected=rows.filter(row=>row.connected).length;
  const eligible=rows.filter(row=>row.teacherUnitConsent===true).length;
  const eligibleTarget=unitTarget==='all'?eligible:rows.some(row=>row.attendanceNumber===unitTarget&&row.teacherUnitConsent===true)?1:0;
  const applyUnit=(unitId:string)=>{
    const unit=classroomUnit(unitId);
    if(unitTarget===null||!unit||projection)return;
    const n=host.current?.setClassroomUnit(unitTarget,unitId)??0;
    setUnitNotice(n?t(unit.label+'を '+n+' 人に指定しました。',unit.label+' was sent to '+n+' learners.'):
      t('単元を指定できる参加者がいません。','There are no eligible learners.'));
    setUnitTarget(null);
  };
  const average=rows.length?Math.round(rows.reduce((sum,row)=>sum+row.gameProgress,0)/rows.length):0;
  return <section className="study-progress" ref={surface} data-study-progress-host data-theme={theme} data-projection={projection||undefined} role="dialog" aria-modal="true" aria-label={t('学習進捗確認','Learning progress')}>
    <header className="study-progress-header">
      <div className="study-progress-title"><small>{projection?t('教室への投影','Classroom display'):t('課題送信 · 先生用','Assignment · Teacher view')}</small>
        <h1>{t('学習進捗確認','Learning progress')}</h1></div>
      {link&&<div className="study-progress-stats" aria-label={t('全体の状況','Class overview')}>
        <span><b>{connected}/{MAX_STUDY_PROGRESS_PARTICIPANTS}</b> {t('接続中','online')}</span>
        <span><b>{average}%</b> {t('平均進捗','avg. progress')}</span>
        <select className="sp-order" aria-label={t('表示順','Display order')} value={order}
          onChange={e=>setOrder(e.currentTarget.value==='score'?'score':'attendance')}>
          <option value="attendance">{t('出席番号順','Attendance order')}</option>
          <option value="score">{t('スコア順','Score order')}</option>
        </select>
      </div>}
      <div className="study-progress-actions">
        {link&&<button type="button" aria-pressed={showNames} onClick={()=>projection?setProjectionNames(!showNames):setTeacherNames(!showNames)}>{showNames?t('参加名を非表示','Hide display names'):t('参加名を表示','Show display names')}</button>}
        <button type="button" onClick={toggleTheme} aria-label={theme==='dark'?t('ライトモードに切り替える','Switch to light mode'):t('ダークモードに切り替える','Switch to dark mode')}>{theme==='dark'?t('ライト','Light'):t('ダーク','Dark')}</button>
        {projection?<button type="button" onClick={stopProject}>{t('投影を終了','Exit display')}</button>:<>
          {link&&!confirmClose&&<button type="button" disabled={!eligible} onClick={()=>setUnitTarget('all')}>{t('全体の単元変更','Change class unit')}</button>}
          {link&&!confirmClose&&<button type="button" onClick={project} className="sp-primary">{t('全体を映す','Project class view')}</button>}
          {confirmClose&&<button type="button" onClick={()=>setConfirmClose(false)}>{t('戻る','Cancel')}</button>}
          <button type="button" onClick={()=>link&&!confirmClose?setConfirmClose(true):close()}>{!link?t('閉じる','Close'):confirmClose?t('結果を消去して終了','End and clear progress'):t('部屋を終了','End room')}</button>
        </>}
      </div>
    </header>
    {!link?<div className="study-progress-start">
      <p className="sp-eyebrow">CLASSROOM / 40 LEARNERS</p>
      <h2>{t('クラスの取り組みが、一画面で見える','See your class’s work at a glance')}</h2>
      <p>{t('児童・生徒は配布URLから出席番号（1〜40）を選びます。参加名、単元、正解数、進捗は出席番号順に確認できます。教室に投影するときは、参加名は最初は非表示です。','Learners select attendance numbers (1–40) from the invite. Their display names, units, correct answers and progress appear in attendance order. Names start hidden in classroom display.')}</p>
      <p>{hasAssignment?t('課題達成後も、取り組んでいる単元と正解数の集計を続けます。','The current unit and total correct answers are tracked after the assignment goal is met.'):
        t('単元指定なし。参加者が選んだ単元と正解数を確認できます。','No units assigned. See each learner’s selected unit and total correct answers.')}</p>
      <p>{t('先生の画面を開いたままにしてください。部屋を閉じると、このモニターの結果は残りません。','Keep this teacher screen open. Monitoring results are not saved after you close the room.')}</p>
      <button type="button" className="sp-primary" disabled={status==='connecting'} onClick={()=>void start()}>{status==='connecting'?t('準備しています…','Preparing…'):t('進捗確認の部屋を作る','Create progress room')}</button>
      {(status==='error'||status==='closed'&&notice)&&<p role="alert">{t('部屋を作れませんでした。通信環境を確認してください。','Could not create the room. Check your connection.')}</p>}
    </div>:<>
      {!projection&&<div className="study-progress-link">
        <label htmlFor="study-progress-share">{hasAssignment ? t('児童・生徒に配る課題URL','Assignment invite for learners') : t('児童・生徒に配る進捗確認URL','Progress invite for learners')}</label>
        <input id="study-progress-share" ref={input} value={link} readOnly onFocus={e=>e.currentTarget.select()}/>
        <button type="button" onClick={()=>void copy()}>{t('URLをコピー','Copy URL')}</button>
        <span role="status">{status==='reconnecting'?t('通信を再接続中','Reconnecting'):notice}</span>
      </div>}
      <ol className="study-progress-grid" aria-label={order==='score'?t('スコア順の学習進捗','Learning progress by score'):t('出席番号順の学習進捗（1〜40）','Learning progress by attendance number (1–40)')}>
        {numbers.map(n=>{
          const row=byAttendance.get(n),instruction=row?.unitCommand;
          const commandLabel=instruction&&classroomUnit(instruction.unitId)?.label;
          const state=instruction?t(({pending:'切替待ち',opened:'出題済み',answered:'回答済み'} as const)[instruction.state],
            ({pending:'Waiting to switch',opened:'Question shown',answered:'Answered'} as const)[instruction.state]):'';
          const topic=row?.unit&&row.unit!==STUDY_PROGRESS_NOT_STARTED?(isStudyProgressUnitLabel(row.unit)?row.unit:t('学習中','Studying')):t('まだ回答なし','No answers yet');
          return <li key={n} className="study-progress-seat" aria-label={t('出席番号 '+n,'Attendance no. '+n)} data-filled={!!row||undefined} data-online={row?.connected||undefined} data-unit-state={instruction?.state}>
            {!projection&&!confirmClose&&row?.teacherUnitConsent&&<button type="button" className="sp-seat-action" onClick={()=>setUnitTarget(n)}
              aria-label={t('出席番号 '+n+' の単元を変更','Change the unit for attendance no. '+n)}/>}
            <div className="sp-seat-head"><b className="sp-seat-id">{t(n+'番','#'+n)}</b>{showNames&&row?.displayName&&<span className="sp-display-name" title={row.displayName}>{row.displayName}</span>}{commandLabel&&state&&<span className="sp-unit-state" title={state+'：'+commandLabel} aria-label={state+'：'+commandLabel}>{english?({pending:'WAIT',opened:'OPEN',answered:'DONE'} as const)[instruction!.state]:({pending:'待',opened:'出',answered:'答'} as const)[instruction!.state]}</span>}<span title={row?.connected?t('接続中','Online'):t('オフライン','Offline')} className="sp-light" aria-hidden="true"/></div>
            {row?<><span className="sp-unit" title={topic}>{topic}</span>
            <div className="sp-metrics">
              <span title={t('累計正解数','Total correct answers')}><small>{t('正解','OK')}</small><b>{row.correct}</b></span>
              <span title={t('学習・ゲームの進捗','Game progress')}><small>{t('進捗','Prog.')}</small><b>{hasAssignment||row.gameProgress>0?row.gameProgress+'%':'—'}</b></span>
              <span title={t('スコア','Score')}><small>{t('得点','Pts')}</small><b>{row.score}</b></span>
            </div>
            <div className="sp-meter" role="progressbar" aria-label={t('進捗','Progress')} aria-valuenow={row.gameProgress} aria-valuemin={0} aria-valuemax={100}><i style={{width:row.gameProgress+'%'}}/></div></>:<span className="sp-empty">{t('参加待ち','Waiting')}</span>}
          </li>;
        })}
      </ol>
      <footer className="study-progress-foot">{t('得点 = 正解数 × 10 ＋ 進捗（0〜100）。','Score = correct answers × 10 + progress (0–100).')}{order==='score'&&t(' 同点は出席番号順。',' Ties use attendance order.')}{!projection&&unitNotice&&<span className="sp-unit-notice" role="status">{unitNotice}</span>}</footer>
    </>}
    {unitTarget!==null&&!projection&&<ClassroomUnitPicker target={unitTarget} available={eligibleTarget} english={english}
      onClose={()=>setUnitTarget(null)} onApply={applyUnit}/>}
  </section>;
}
