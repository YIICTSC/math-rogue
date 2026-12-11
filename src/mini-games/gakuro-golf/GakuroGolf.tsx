import GolfCoursePreview from './GolfCoursePreview';
import CoursePicker from './CoursePicker';
import {storageService} from '../../services/storageService';
import SportsPresentation from '../shared/SportsPresentation';
import {recordMiniGameScore} from '../../services/miniGameRankingRecords';
import {initialTutorialMissTracker, recordTutorialShot} from './tutorialMisses';
import {useSportsInvitation} from '../shared/useSportsInvitation';
import {useSessionResultExit} from '../../services/useSessionResultExit';
import {golfAdvanceCommand} from './keyboard';
import InviteJoin from '../shared/InviteJoin';
import {golfInviteUrl} from './invite';
import WaitingHomeDash from '../shared/WaitingHomeDash';
import GameTitleScreen from '../shared/GameTitleScreen';
import GameTitleLogo from '../shared/GameTitleLogo';
import SportsSetupScreen from '../shared/SportsSetupScreen';
import SportsInviteBox from '../shared/SportsInviteBox';
import {useGameplayGamepad,PAD,openControllerMenu} from '../../hooks/useGameplayGamepad';
import GameplayGamepadHint from '../../components/GameplayGamepadHint';
import {initialTransport,shareRoomCode,validRoomAddress} from '../../services/onlineTransport';
import type {OnlineTransport} from '../../services/onlineTransport';
import TransportPicker from '../shared/TransportPicker';
import StorybookQuality from '../../three/StorybookQuality';
import '../shared/lobby.css';
import HostSpectator, { useSpectatorTarget } from '../shared/HostSpectator';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import TranslatedUiTree from '../../components/TranslatedUiTree';
import { trans } from '../../utils/textUtils';
import type { LanguageMode } from '../../types';
import { buildLesson, type LessonSelection } from '../gakuro-kart/questions';
import { benefits, CLUBS, MAX_PLAYERS, type Club, type GolfCommand, type GolfView } from './engine';
import { HOLES, isSideCourse, courseHoles, holeFor, distance, surface, type CourseId } from './course';
import { GolfRoom } from './network';
import GolfCanvas from './GolfCanvas';
import ShotMeter from './ShotMeter';
import CourseHud, { ClubIcon, CourseMap } from './CourseHud';
import { predictShot } from './motion';
import LessonPicker from './LessonPicker';
import QuizPanel from './QuizPanel';
import AvatarCreator from '../gakuro-kart/AvatarCreator';
import { loadAvatar, validAvatar, type KartAvatar } from '../gakuro-kart/avatar';
import './golf.css';
import { useGolfAudio } from './useGolfAudio';
const SideGolf=React.lazy(()=>import('./side-golf/SideGolf'));
const lies = { green: 'グリーン', fairway: 'フェアウェイ', rough: 'ラフ', sand: 'バンカー', water: '池', ob: 'OB' };
export default function GakuroGolf({ onClose, languageMode = 'JAPANESE', inviteCode='', inviteName, backLabel='学習ローグへ' }: { onClose: () => void; languageMode?: LanguageMode; inviteCode?:string;inviteName?:string;backLabel?:string }) {
  const [transport,setTransport]=useState<OnlineTransport>(initialTransport);
  const [view, setView] = useState<GolfView | null>(null), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const [name, setName] = useState(inviteName??(inviteCode?'':'Player')), [code, setCode] = useState(inviteCode), [picker, setPicker] = useState<'practice' | 'host' | 'change' | null>(null);
  const [club, setClub] = useState<Club>('driver'), [power, setPower] = useState(.7), [offset, setOffset] = useState(0), [overview, setOverview] = useState(false), [showScores, setShowScores] = useState(false);
  const [spin, setSpin] = useState(0), [meterActive, setMeterActive] = useState(false);
  const [shotTutorialDone, setShotTutorialDone] = useState(() => { try { return localStorage.getItem('gakuro-golf-shot-tutorial-v1') === 'done'; } catch { return false; } });
  const [specialTutorialDone,setSpecialTutorialDone]=useState(()=>{try{return localStorage.getItem('gakuro-golf-special-tutorial-v2')==='done';}catch{return false;}});
  const tutorialShotPending = useRef(false);
  const tutorialMisses = useRef(initialTutorialMissTracker());
  const [avatar, setAvatar] = useState<KartAvatar>(() => { try { const saved = JSON.parse(localStorage.getItem('gakuro-golf-avatar-v1') || 'null'); return validAvatar(saved) ? saved : loadAvatar(); } catch { return loadAvatar(); } });
  const [showCreator, setShowCreator] = useState(false);
  const [entry,setEntry]=useState<'title'|'practice'|'host'|'join'>('title');
  const [course,setCourse]=useState<CourseId>('classic');
  const [holeCount, setHoleCount] = useState(18);
  const room = useRef<GolfRoom | null>(null), mounted = useRef(true);
  const invite=view&&room.current?.code?golfInviteUrl(window.location.href,shareRoomCode(room.current.code,room.current.transport)):'';

  useEffect(() => { if (view) room.current?.send({ type: 'avatar', avatar }); }, [avatar, view?.phase]);
  useEffect(()=>{if(view?.phase==='result')setHoleCount(view.holeCount);if(view?.phase==='lobby')setShowScores(false);},[view?.phase,view?.holeCount]);
  const changeAvatar = (value: KartAvatar) => { setAvatar(value); try { localStorage.setItem('gakuro-golf-avatar-v1', JSON.stringify(value)); } catch { /* Session editing still works. */ } };
  const t = (s: string) => trans(s, languageMode);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; room.current?.close(); room.current = null; }; }, []);
  const self = room.current?.selfId || '', own = view?.players.find(p => p.id === self);
  const recordedRound = useRef(false);
  useEffect(() => {
    if (own?.phase !== 'finished') { recordedRound.current = false; return; }
    if (recordedRound.current || own.spectator || own.scores.length !== HOLES.length ||
      !own.scores.every(strokes => strokes > 0)) return;
    recordedRound.current = true;
    const underPar = HOLES.reduce((total, hole, index) => total + hole.par - own.scores[index], 0);
    recordMiniGameScore('sports_golf_under_par', underPar);
  }, [own]);
  const spectating = !!own?.spectator;
  const pointRecorded=useRef(new Set<string>());
  useEffect(()=>{const q=view?.quiz;if(!q||spectating||q.selected===null||q.answer===null)return;const receipt=`golf:${self}:${q.shotId}:${q.index}:${q.question.id}`;if(pointRecorded.current.has(receipt))return;pointRecorded.current.add(receipt);storageService.saveAssignmentAnswer({pointReceipt:receipt,mode:q.question.mode,problemId:q.question.problemId,problemKey:q.question.id,question:q.question.question,correct:q.selected===q.answer,correctAnswer:q.question.options[q.answer],selectedAnswer:q.question.options[q.selected],answeredAt:new Date().toISOString(),elapsedMs:0});},[view?.quiz?.shotId,view?.quiz?.index,view?.quiz?.selected,view?.quiz?.answer,spectating,self]);
  const candidates = (view?.players || []).filter(p => p.id !== self && p.connected && !p.spectator);
  const spectators = useSpectatorTarget(spectating, candidates.map(p => p.id));
  const viewId = spectating ? spectators.target || self : self;
  const me = view?.practicePlayer?.id===viewId ? view.practicePlayer : view?.players.find(p => p.id === viewId), hole = me?holeFor(me):courseHoles(course)[0];
  useEffect(() => {
    if (view?.phase !== 'playing' || !own || own.spectator) { tutorialMisses.current = initialTutorialMissTracker(); return; }
    const result = recordTutorialShot(tutorialMisses.current, own.shotId, own.shotQuality);
    tutorialMisses.current = result.tracker;
    if (result.restart) setShotTutorialDone(false);
  }, [view?.phase, own?.id, own?.spectator, own?.shotId, own?.shotQuality]);
  useEffect(() => { if (!spectating && me?.phase === 'moving' && tutorialShotPending.current) { tutorialShotPending.current = false; setShotTutorialDone(true); try { localStorage.setItem('gakuro-golf-shot-tutorial-v1', 'done'); } catch { /* The session still remembers completion. */ } } }, [me?.phase, spectating]);
  useEffect(() => { room.current?.observe(spectating ? spectators.target : null); }, [spectating, spectators.target]);
  useGolfAudio(view, me);
  const starShot=(me?.starEnergy??0)>=.999;
  const specialTutorial=!spectating&&starShot&&!specialTutorialDone;
  useEffect(()=>{if(!spectating&&own?.phase==='moving'&&own.shotSpecial){setSpecialTutorialDone(true);try{localStorage.setItem('gakuro-golf-special-tutorial-v2','done');}catch{/* Session completion is retained. */}}},[own?.shotId,own?.phase,own?.shotSpecial,spectating]);
  const remaining = me ? distance(me, hole.cup) : hole.cup.z;
  const baseAngle = me ? Math.atan2(hole.cup.x - me.x, hole.cup.z - me.z) : 0;
  const angle = Math.atan2(Math.sin(baseAngle - offset * Math.PI / 180), Math.cos(baseAngle - offset * Math.PI / 180));
  useEffect(() => { if (me?.phase === 'aim') { setOffset(0); setPower(.7); setClub(remaining < 22 ? 'putter' : remaining < 55 ? 'wedge' : remaining < 110 ? 'iron' : 'driver'); } }, [me?.phase, me?.shotId]);
  const leave = () => { tutorialShotPending.current = false; tutorialMisses.current = initialTutorialMissTracker(); setShowCreator(false); const old = room.current; room.current = null; old?.close(); setView(null); setMessage(''); setPicker(null);setEntry('title'); setBusy(false); };
  useSessionResultExit('golf', leave);
  const createRoom = () => {
    const next = new GolfRoom(v => { if (mounted.current && room.current === next) setView(v); }, m => { if (mounted.current && room.current === next) setMessage(m); });
    next.transport=transport;room.current = next; return next;
  };
  const selectLesson = async (selection: LessonSelection) => {
    const intent = picker; if (!intent || busy) return; setBusy(true); setMessage('');
    let current = room.current;
    try {
      // Yield so the preparation state is painted before building a large question pool.
      await new Promise(resolve => setTimeout(resolve, 0)); if (!mounted.current) return;
      buildLesson(selection);
      if (intent !== 'change') { current = createRoom(); if (intent === 'host') await current.create(name); else current.practice(name); }
      if (!current || room.current !== current || !mounted.current) return;
      current.setLesson(history => buildLesson(selection, 3, history), selection);
      if (intent !== 'change') {current.setCourse(course);current.setHoleCount(holeCount);} setPicker(null);
    } catch (e) { if (mounted.current) { if (intent !== 'change' && current && room.current === current) { room.current = null; current.close(); setView(null); } setMessage(e instanceof Error ? e.message : '問題を準備できませんでした。'); } }
    finally { if (mounted.current) setBusy(false); }
  };
  const join = async () => {
    if (busy) return; setBusy(true); setMessage(''); const current = createRoom();
    try { await current.join(code, name.trim()); if(mounted.current&&room.current===current&&inviteCode&&!inviteName)setShowCreator(true); }
    catch (e) { if (mounted.current && room.current === current) { room.current = null; current.close(); setView(null); setMessage(e instanceof Error ? e.message : '接続できませんでした。'); } }
    finally { if (mounted.current) setBusy(false); }
  };
  useSportsInvitation(inviteCode,inviteName,join);
  const prepareShot=()=>{if(overview){setOverview(false);return false;}const event=new Event('learning-rogue:golf-address',{cancelable:true});window.dispatchEvent(event);return !event.defaultPrevented;};
  const send = (c: GolfCommand) => { if (!spectating && !view?.paused) room.current?.send(c); };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || showCreator || showScores || picker || overview || spectating || view?.paused || view?.phase !== 'playing' || !me || !['ready', 'holed'].includes(me.phase) || !['Enter', ' '].includes(event.key) || (event.target as Element)?.closest('button,input,textarea,select,[contenteditable=true],[role=dialog]')) return;
      const command = golfAdvanceCommand(me.phase, event.key);
      if(command) {event.preventDefault(); room.current?.send(command);}
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [showCreator, showScores, picker, overview, spectating, view?.paused, view?.phase, me?.phase]);
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(isSideCourse(view?.course)||showCreator||spectating||view?.paused||me?.phase!=='aim'||meterActive||(e.target as Element)?.closest('input,textarea,select,[role=dialog]'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setOffset(n=>Math.max(-180,Math.min(180,n+(e.key==='ArrowLeft'?-2:2))));}else if((e.key==='ArrowUp'||e.key==='ArrowDown')&&club!=='putter'){e.preventDefault();setSpin(n=>Math.max(-1,Math.min(1,Math.round((n+(e.key==='ArrowUp'?.1:-.1))*10)/10)));}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[showCreator,spectating,view?.course,view?.paused,me?.phase,meterActive,club]);
  const bonus = benefits(me?.correct ?? 0);
  const controllerAimTime=useRef(0);
  useGameplayGamepad('golf',pad=>{
    if(isSideCourse(view?.course))return;
    const meter=(action:'tap'|'cancel')=>window.dispatchEvent(new CustomEvent('learning-rogue:golf-meter',{detail:action}));
    if(!pad.active){meter('cancel');controllerAimTime.current=0;return;}
    if(pad.pressed[PAD.MENU]){meter('cancel');openControllerMenu();return;}
    if(pad.pressed[PAD.B]){meter('cancel');setOverview(false);return;}
    if(pad.pressed[PAD.X]){meter('cancel');setShowScores(v=>!v);return;}
    if(pad.pressed[PAD.Y]){meter('cancel');setOverview(v=>!v);return;}
    if(pad.pressed[PAD.A])meter('tap');
    if(overview)return;
    if(meterActive)return;
    const clubs=Object.keys(CLUBS) as Club[];
    if(pad.pressed[PAD.LB])setClub(clubs[(clubs.indexOf(club)+clubs.length-1)%clubs.length]);
    if(pad.pressed[PAD.RB])setClub(clubs[(clubs.indexOf(club)+1)%clubs.length]);
    controllerAimTime.current+=pad.dt;
    if(controllerAimTime.current>=.05){const dt=controllerAimTime.current;controllerAimTime.current=0;
      if(pad.x)setOffset(n=>Math.max(-180,Math.min(180,Math.round(n+pad.x*dt*80))));
      if(pad.y&&club!=='putter')setSpin(n=>Math.max(-1,Math.min(1,Math.round((n-pad.y*dt*1.5)*10)/10)));
    }
  });
  const projected = useMemo(()=>me?.phase==='aim'&&!isSideCourse(me.course) ? predictShot(me,club,angle,power,club === 'putter' ? 0 : spin,0,starShot).at(-1) : undefined,[me?.course,me?.phase,me?.hole,me?.x,me?.z,me?.correct,club,angle,power,spin,starShot]);
  const carry = me&&projected ? distance(me,projected) : 0;
  const scoreRows = [...(view?.players || [])].filter(p => !p.spectator).sort((a, b) => {
    const completeA = a.phase === 'finished', completeB = b.phase === 'finished';
    return Number(completeB) - Number(completeA) || b.scores.length - a.scores.length || a.scores.reduce((s, n) => s + n, 0) - b.scores.reduce((s, n) => s + n, 0) || a.slot - b.slot;
  });
  const creator = showCreator && <div className="gg-character-overlay" onKeyDown={e => {
      if (e.key === 'Escape') setShowCreator(false);
      if (e.key === 'Tab') {
        const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    }}><section className="gg-character-dialog gg-panel" role="dialog" aria-modal="true" aria-label={t('キャラクタークリエイト')}><header><b>YOUR GOLFER</b><button autoFocus onClick={() => setShowCreator(false)}>{t('確定')}</button></header><div className="gg-character-preview"><GolfCanvas view={null} selfId="" aim={0} overview={false} avatar={avatar} portrait /></div><AvatarCreator value={avatar} onChange={changeAvatar} languageMode={languageMode} activity="golf" /></section></div>;
  if(!view&&(inviteCode||entry==='join'))return <InviteJoin title="GAKURO GOLF" closeLabel={inviteName?t('スポーツへ戻る'):undefined} name={name} onName={setName} code={code} onCode={inviteCode?undefined:setCode} onJoin={join} onClose={()=>{leave();if(inviteCode)onClose();}} busy={busy} error={t(message)} languageMode={languageMode}/>;
  if(!view&&entry==='title'&&!picker)return <GameTitleScreen backLabel={backLabel} kind="golf" title="GAKURO GOLF" logo={<GameTitleLogo kind="golf" languageMode={languageMode}/>} subtitle={t('学んで、狙って、カップイン。')} languageMode={languageMode} onClose={onClose} backdrop={<GolfCanvas view={null} selfId="" aim={0} overview={false}/>} actions={[{label:t('ひとりで練習'),onClick:()=>setEntry('practice')},{label:t('オンラインの部屋を作る'),onClick:()=>setEntry('host')},{label:t('招待に参加する'),onClick:()=>setEntry('join')}]}/>;
  if(!view&&!picker)return <><SportsSetupScreen sport="golf" brand="GAKURO GOLF" title={t(entry==='practice'?'ひとりで練習':entry==='host'?'オンラインの部屋を作る':'招待に参加する')} languageMode={languageMode} onBack={()=>setEntry('title')} preview={<GolfCoursePreview course={course} avatar={avatar}/>} caption={t('学んで、狙って、カップイン。')} footer={<><button aria-label={t(entry==='join'?'参加する':entry==='host'?'問題を選んで部屋を作る':'ひとりで練習')} className="online-entry-primary" disabled={busy||!name.trim()||(entry==='join'&&!validRoomAddress(code))} onClick={()=>entry==='join'?void join():setPicker(entry==='host'?'host':'practice')}>{t(entry==='join'?'参加する':entry==='host'?'問題を選んで部屋を作る':'ひとりで練習')} →</button>{busy&&<p role="status">{t(transport==='server'?'サーバーを起動しています。初回は最大3分お待ちください。':'接続中…')}</p>}</>}>
    <div className="sp-player"><label>{t('参加名')}<input value={name} maxLength={16} onChange={e=>setName(e.target.value)} disabled={busy}/></label><button disabled={busy} onClick={()=>setShowCreator(true)}>{t('キャラクタークリエイト')}</button></div>
    <div className="sp-options">{entry!=='join'&&<CoursePicker value={course} onChange={setCourse} disabled={busy} t={t}/>}{entry==='join'?<label>{t('ルームコード')}<input aria-label={t('ルームコード')} placeholder="123456" maxLength={8} inputMode="numeric" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} disabled={busy}/></label>:<label>{t('プレイするホール数')}<select value={holeCount} disabled={busy} onChange={e=>setHoleCount(Number(e.target.value))}>{Array.from({length:18},(_,i)=><option key={i} value={i+1}>{i+1} H / PAR {courseHoles(view?.course||course).slice(0,i+1).reduce((n,h)=>n+h.par,0)}</option>)}</select></label>}</div>
    {entry==='host'&&<TransportPicker compact game="golf" value={transport} onChange={setTransport} disabled={busy} languageMode={languageMode}/>}
    {message&&<p role="alert">{t(message)}</p>}
    <details><summary>{t('遊び方')}</summary><p>{t('開始時と3ショットごとに、選んだ範囲から3問。')}</p><p>{t('0・1・2・3問正解で最大パワー55・70・85・100%。')}</p><p>{t('クラブと方向を選んでカップを狙おう。池とOBは1打罰。')}</p></details>
  </SportsSetupScreen>{creator}</>;
  if(view?.phase==='lobby'&&!picker)return <><SportsSetupScreen sport="golf" brand="GAKURO GOLF" title={t('スタート前の集合')} languageMode={languageMode} onBack={leave} members={view.players} selfId={self} capacity={MAX_PLAYERS} previewActions={<WaitingHomeDash languageMode={languageMode}/>} preview={<GolfCoursePreview course={view.course||'classic'} view={view} selfId={self} avatar={avatar}/>} footer={<div className="sp-footer-row">{room.current?.code&&<button onClick={()=>room.current?.setSpectator(!own?.spectator)}>{t(own?.spectator?'出場する':'観戦する')}</button>}{room.current?.host?<button className="online-entry-primary" aria-label={t('ラウンド開始')} disabled={!view.title||busy||!view.players.some(p=>p.connected&&!p.spectator)} onClick={()=>room.current?.start()}>{t('ラウンド開始')} →</button>:<p role="status">{t('ホストの開始を待っています。')}</p>}</div>}>
    {room.current?.code&&<SportsInviteBox compact code={shareRoomCode(room.current.code,room.current.transport)} url={invite} t={t}/>}
    <div className="sp-lesson"><p data-allow-japanese="true">{view.title}</p>{room.current?.host&&<button disabled={busy} onClick={()=>setPicker('change')}>{t('問題の範囲を変更')}</button>}</div>
    <div className="sp-player"><CoursePicker value={view.course||'classic'} onChange={value=>room.current?.setCourse(value)} disabled={!room.current?.host||busy} t={t}/><label>{t('プレイするホール数')}<select value={view.holeCount} disabled={!room.current?.host||busy} onChange={e=>room.current?.setHoleCount(Number(e.target.value))}>{Array.from({length:18},(_,i)=><option key={i} value={i+1}>{i+1} H / PAR {courseHoles(view?.course||course).slice(0,i+1).reduce((n,h)=>n+h.par,0)}</option>)}</select></label><button onClick={()=>setShowCreator(true)}>{t('キャラクタークリエイト')}</button></div>
    {message&&<p role="alert">{t(message)}</p>}
  </SportsSetupScreen>{creator}</>;
  if(view&&isSideCourse(view.course)&&view.phase!=='lobby'&&me&&view.sideState)return <React.Suspense fallback={<div className="sports-loading">LOADING…</div>}><SideGolf view={view} player={me} selfId={self} send={send} onClose={leave} languageMode={languageMode} avatar={spectating?me.avatar||avatar:avatar} onAvatar={changeAvatar} host={!!room.current?.host} onRematch={()=>room.current?.rematch(view.holeCount)} spectating={spectating} onSpectateNext={spectators.next}/></React.Suspense>;
  return <TranslatedUiTree mode={languageMode}><main className={`gg-root ${view?.phase==='lobby'?'gg-collecting':''} ${!view?'gg-title-screen':''} ${view&&view.phase!=='lobby'&&!picker?'gg-playing':''} ${spectating?'gg-spectating':''} ${overview?'gg-overview':''}`} data-gamepad-live={view?.phase==='playing'&&me?.phase==='aim'&&!spectating&&!view.paused&&!showScores&&!showCreator&&!picker?'golf':undefined} data-gamepad-initial-scope="gakuro-golf">
    <SportsPresentation sport="golf" stream={view?.phase==='playing'?'golf-live':null} events={view?.sportsEvents} actors={view?.players??[]} paused={!!view?.paused||!!view?.quiz||showScores||showCreator||!!picker} languageMode={languageMode} focusActor={viewId}/>
    <GameplayGamepadHint mode="golf"/>
    <header className="gg-header"><button onClick={() => { if (!view) setEntry('title'); else { leave(); onClose(); } }}>{t('タイトルへ')}</button><div className="gg-brand">GAKURO <strong>GOLF</strong><small>LEARN · AIM · SWING</small></div><span className="gg-debug"><StorybookQuality languageMode={languageMode}/></span><span className="gg-debug">{t('オンライン')}</span></header>
    {view && room.current?.host && room.current.code && (view.phase==='lobby'||spectating) && <HostSpectator enabled={spectating} canChangeMode={view.phase === 'lobby'} onChange={value => room.current?.setSpectator(value)} name={spectators.target ? me?.name : undefined} count={candidates.length} onNext={spectators.next} languageMode={languageMode}>{me && spectators.target && <><span>HOLE {me.hole + 1} / {view.holeCount}</span><span>{t('打数')} {me.strokes}</span><span>{t('残り')} {remaining.toFixed(1)} m</span><span>{t(me.phase === 'quiz' ? '問題に挑戦中' : me.phase === 'aim' ? 'ショットを準備する' : me.phase === 'moving' ? 'ボールの行方を見よう' : me.phase === 'finished' ? '完走' : me.phase === 'holed' ? 'カップイン！' : 'プレイ中')}</span></>}</HostSpectator>}
    {message && <div role="alert" className="gg-message">{t(message)}</div>}
    {picker ? <LessonPicker languageMode={languageMode} busy={busy} error={message} onSelect={selectLesson} onBack={() => { if (!busy) { setPicker(null); setMessage(''); } }} /> : <>
      <section className={`gg-stage ${!view || view.phase === 'lobby' ? 'gg-preview' : ''} ${me?.phase === 'aim' ? 'gg-aiming' : ''}`}>
        <GolfCanvas view={view?.practicePlayer?{...view,players:view.players.map(p=>p.id===view.practicePlayer!.id?view.practicePlayer!:p)}:view} selfId={viewId} spectator={spectating} aim={angle} overview={overview} club={club} power={power} spin={club === 'putter' ? 0 : spin} special={starShot} avatar={spectating ? me?.avatar || avatar : avatar} />
        {view && view.phase !== 'lobby' && me && <>
          <CourseHud player={me} hole={hole} remaining={remaining} aim={angle} players={view.players} holeCount={view.holeCount} t={t}/>

          <div className="gg-lie"><span>{t(lies[surface(hole, me)])}</span>{me.penalty&&<span role="status">{t('池・OB：1打罰で元の位置へ')}</span>}<span>{view.players.filter(p => p.connected).length} / {MAX_PLAYERS}</span></div>
          {view.paused && <p className="gg-paused" role="status">{t('ホストの画面が戻るまで一時停止しています。')}</p>}
          <div className={`gg-control-dock ${!spectating && me.phase === 'aim' ? 'gg-aim-dock' : ''}`}>
          <div className="gg-course-tools" data-meter-ignore="true"><StorybookQuality languageMode={languageMode}/><button aria-pressed={overview} onClick={() => setOverview(!overview)}>{t(overview ? 'ボールを追う' : 'コース全景')}</button><button aria-expanded={showScores} onClick={() => setShowScores(!showScores)}>{t('スコアボード')}</button><CourseMap player={me} hole={hole} aim={angle} players={view.players} t={t}/></div>
          {overview && <p className="gg-overview-hint">{t('スワイプでコースを動かして確認')}</p>}
          {view.phase === 'playing' && <div className={`gg-play-ui${view.practicePlayer?' gg-practicing':''}`}>
            {!spectating && me.phase === 'ready' && <section className="gg-shot gg-panel"><h2>{t('次のショットを強くしよう')}</h2>{me.penalty && <p role="status">{t('池・OB：1打罰で元の位置へ')}</p>}<p>{t('3問の効果は次の3ショットに適用。罰打は回数に含みません。')}</p><button className="gg-primary" disabled={view.paused} onClick={() => send({ type: 'quiz' })}>{t('3問に挑戦')}</button></section>}
            {view.quiz && (!spectating || view.observedId === spectators.target) && <QuizPanel quiz={view.quiz} languageMode={languageMode} disabled={view.paused || spectating} send={send} />}
            {!spectating && me.phase === 'aim' && <div className="gg-shot-controls" data-meter-active={meterActive} data-special-ready={starShot}>
              <section className="gg-shot-setup gg-panel" data-meter-ignore="true" aria-label={t('クラブと打点')}>
                <div className="gg-contact"><button className="gg-contact-ball" aria-label={t('打点：上でトップスピン、下でバックスピン')} disabled={view.paused || meterActive || club === 'putter'} onPointerDown={e => { if(e.button!==0)return; const r=e.currentTarget.getBoundingClientRect();e.currentTarget.setPointerCapture(e.pointerId);setSpin(Math.max(-1,Math.min(1,1-2*(e.clientY-r.top)/r.height))); }} onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const r=e.currentTarget.getBoundingClientRect();setSpin(Math.max(-1,Math.min(1,1-2*(e.clientY-r.top)/r.height)));}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}} onClick={e=>{if(e.detail===0)setSpin(0);}}><i style={{top:`${50-(club === 'putter' ? 0 : spin)*35}%`}}/></button><label><span>{t(club === 'putter' || spin === 0 ? '中央の打点' : spin > 0 ? 'トップスピン' : 'バックスピン')}</span><input aria-label={t('打点')} type="range" min={-1} max={1} step={.1} value={club === 'putter' ? 0 : spin} disabled={view.paused || meterActive || club === 'putter'} onChange={e => setSpin(Number(e.target.value))}/></label></div>
                <label className="gg-club-switch"><ClubIcon club={club}/><span><strong>{t(CLUBS[club].name)}</strong><b>{carry.toFixed(0)} m</b><small>{t('タッチでクラブ変更')} ▾</small></span><select aria-label={t('クラブを変更')} value={club} disabled={view.paused || meterActive} onChange={e=>setClub(e.target.value as Club)}>{(Object.keys(CLUBS) as Club[]).map(c=><option key={c} value={c}>{t(CLUBS[c].name)}</option>)}</select></label>
                <p className="gg-shot-bonus" title={`${me.correct} / 3 ${t('正解')} · ${t('方向の誤差')} ±${bonus.spread}°`}>{t('効果残り')} {me.shotsLeft} / 3</p>
              </section>
              <section className="gg-shot-meter gg-panel" aria-label={t('ショット')} data-special-ready={starShot}>
                <div className="gg-shot-topline" data-meter-ignore="true"><label className="gg-aim-control">{t('狙う方向')} <b>{offset}°</b><input aria-label={t('狙う方向')} type="range" min={-180} max={180} step={1} value={offset} onChange={e => setOffset(Number(e.target.value))} disabled={view.paused || meterActive}/></label><div className="gg-star-gauge" role="progressbar" aria-label={t('必殺ゲージ')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((me.starEnergy??0)*100)} title={t(starShot?'パワーMAX＋黄色で必殺！外すと飛びすぎる危険':'6問正解で必殺ゲージ満タン')}><i style={{width:`${Math.round((me.starEnergy??0)*100)}%`}}/><span>★ {Math.round((me.starEnergy??0)*100)}%</span></div></div>
                {starShot&&<p className="gg-star-status">{t('パワーMAX＋黄色で必殺')}</p>}
                <ShotMeter onPrepare={prepareShot} limit={bonus.power} key={me.shotId} tutorial={!shotTutorialDone||specialTutorial} specialTutorial={specialTutorial} disabled={showScores || showCreator || view.paused || !me.connected} t={t} onActive={setMeterActive} onPower={setPower} onShot={(power,impact) => { if (!shotTutorialDone) tutorialShotPending.current = true; send({ type: 'shot', shotId: me.shotId, club, angle, power, impact, spin: club === 'putter' ? 0 : spin }); }}/>
              </section>
            </div>}
            {me.phase === 'moving' && <p className="gg-flying" role="status">{me.shotQuality && me.shotQuality !== 'good' && <strong className={`gg-shot-quality ${me.shotQuality}`}>{me.shotSpecial ? 'SPECIAL SHOT!' : me.shotQuality === 'nice' ? 'NICE SHOT!' : 'MISS'}</strong>}{t(me.shotSpecial?'強烈なスピンでカップを狙う！':'ボールの行方を見よう')}</p>}
            {!spectating && me.phase === 'holed' && <section className="gg-shot gg-panel"><p className="gg-eyebrow">HOLE {me.hole + 1} / COMPLETE</p><h2>{t(me.capped ? '打数上限でホール終了' : 'カップイン！')}</h2><p>{me.strokes} {t('打')} · PAR {hole.par} · {me.strokes - hole.par > 0 ? '+' : ''}{me.strokes - hole.par}</p><button className="gg-primary" disabled={view.paused} onClick={() => send({ type: 'next' })}>{t(me.hole === view.holeCount - 1 ? 'ラウンド結果へ' : '次のホール')}</button></section>}
            {view.practicePlayer && <p className="gg-flying" role="status">{t('練習ラウンド・公式スコアは確定済み')}</p>}
          </div>}
          </div>
          {(showScores || view.phase === 'result') && <section className={`gg-scores gg-panel ${view.phase==='result'?'gg-round-result':''}`}><header><h2>{t(view.phase === 'result' ? 'ラウンド結果' : 'スコアボード')}</h2>{view.phase !== 'result' && <button onClick={() => setShowScores(false)}>{t('閉じる')}</button>}</header><p className="gg-muted">{t('選んだホールの合計打数が少ない人が勝ち。同点は同順位です。')}</p><div className="gg-result-grid"><div className="gg-score-scroll"><table><thead><tr><th>{t('順位')}</th><th>{t('参加名')}</th>{courseHoles(view.course).slice(0,view.holeCount).map((_, i) => <th key={i}>H{i + 1}</th>)}<th>{t('合計')}</th><th>{t('状態')}</th></tr></thead><tbody>{scoreRows.map(p => <tr key={p.id} className={p.id === me.id ? 'is-self' : ''}><td>{p.phase === 'finished' ? 1 + scoreRows.filter(other => other.phase === 'finished' && other.scores.reduce((s, n) => s + n, 0) < p.scores.reduce((s, n) => s + n, 0)).length : '—'}</td><td data-allow-japanese="true">{p.name}</td>{courseHoles(view.course).slice(0,view.holeCount).map((_, i) => <td key={i}>{p.scores[i] ?? '—'}</td>)}<td>{p.scores.reduce((s, n) => s + n, 0)}</td><td>{t(!p.connected && p.phase !== 'finished' ? '途中退出' : p.phase === 'finished' ? '完走' : 'プレイ中')}</td></tr>)}</tbody></table></div>{view.phase === 'result' && <aside className="gg-result-actions">{room.current?.host?<><label>{t('プレイするホール数')}<select value={holeCount} onChange={e=>setHoleCount(Number(e.target.value))}>{Array.from({length:18},(_,i)=><option key={i} value={i+1}>{i+1} H</option>)}</select></label><button className="gg-primary" onClick={()=>{setShowScores(false);room.current?.rematch(holeCount);}}>{t('次のラウンドへ')}</button></>:<p>{t('ホストの開始を待っています。')}</p>}<button onClick={leave}>{t('クラブハウスへ')}</button></aside>}</div></section>}
        </>}
      </section>
    </>}
    {creator}
  </main></TranslatedUiTree>;
}
