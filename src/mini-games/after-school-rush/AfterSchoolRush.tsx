import {readPocketPalette,savePocketPalette} from './pocket/appearance';
import { LicensedPocketGame } from './pocket/LicensedPocketGame';
import { ARDUDEMON_STARVAULT_KEY, BANANA_ROCKER_BALANCE_KEY, HOLLOW_KEY, INCHER_KEY, JUMP_BOY_2_KEY, PACKER_KEY, STELLAR_KEY, TILES_MOSAIC_KEY, UNDERTOW_BEACON_KEY } from './pocket/licensedEntries';
import {KLONDIKE_WORKSHOP_KEY,OBSERVATORY_BALLOON_KEY,SWING_CLOUD_RELAY_KEY,DIVIDING_POND_LAB_KEY,FIVE_PATH_BLOCKADE_KEY,BIT_SIGNAL_SURVEY_KEY,SPECIMEN_HOIST_WORKSHOP_KEY,RESTORING_FLOOR_COURIER_KEY,TROLLEY_BRAKE_TRIAL_KEY,HIDDEN_GLIMMER_SURVEY_KEY,QUICK_BUZZ_QUIZ_MEET_KEY,FORKED_FIELD_NOTEBOOK_KEY,WALL_LATCH_SURVEY_KEY,TWO_STAGE_LAB_CONTEST_KEY,PERIMETER_ENVELOPE_ARCHIVE_KEY,DRIFTING_FOOTBRIDGE_RELAY_KEY,REOPENING_CORRIDOR_SURVEY_KEY,MISFILED_SPECIMEN_RECOVERY_KEY,FALLING_TWIN_CLUSTER_LAB_KEY,LINKED_NOTCH_RECORD_RACE_KEY,HIDDEN_SHAPE_MATCH_KEY,isLicensedPocketKey,readWavePocket,saveWavePocket,type LicensedPocketKey,type WavePocketKey,type WavePocketProgress} from './pocket/licensedEntries';
import { SpirePilot } from './pocket/spire/SpirePilot';
import { PocketLibraryPlayer } from './pocket/PocketLibraryPlayer';
import { SPIRE_KEY,SPIRE_TRIAL_SCORE,readSpireProgress,saveSpireProgress,type SpireProgress } from './pocket/spire/spireEntry';
import { useRecentMiniGameGameplay } from '../../components/recentMiniGameLaunch';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MiniGameComponentProps } from '../../components/MiniGameRouter';
import MiniGameProblemChallenge from '../../components/MiniGameProblemChallenge';
import { useGameplayGamepad, PAD } from '../../hooks/useGameplayGamepad';
import { audioService, type BgmPlaybackOptions } from '../../services/audioService';
import { GameMode } from '../../types';
import { assetUrl } from '../../utils/assetPaths';
import { gameText, translate } from './copy';
import { Sprite, type Localize } from './art';
import { POCKET_RUSH_BEST_KEY } from './rules';
import { POCKET_GENRES,POCKET_GENRE_IDS,POCKET_ORIGINS,pocketList,type PocketGenre } from './pocket/genreCatalog';
import { TITLE_TRACK, musicFor } from './music';
import { PocketNativeAudio, PocketNativeAudioContext } from './pocket/nativeAudio';
import { nativeOwnsRushAudio } from './rushAudioOwnership';
import {
  concedeJikkuri, finishPocketTrial, difficulty, MAX_MISSES, RUSH_BLOCK, hasRoundDeadline, isSpeedUp, pocketRun, remainingTime, resumeAfterStudy, pause, pruneJikkuriDeck, startPocketJikkuri, startPocketRush, unseenJikkuriGames, step, type Stage,
} from './engine';
import './after-school-rush.css';
import './arcade.css';
import './mix-rush.css';
import './pocket/pocketOnly.css';
import './rushMobileLayout.css';
import { RushTitle } from './RushTitle';
import { RushGameplayThumb } from './pocket/RushGameplayThumb';
import { RUSH_OBJECTIVES } from './pocket/rushObjectives';

// Compare only scores earned under native trials. Retired Rush saves are retained untouched.
// These cabinets do not expose a separate effect switch in their original menus.
const LIBRARY_SOUND_KEYS: ReadonlySet<LicensedPocketKey> = new Set([SPIRE_KEY,HOLLOW_KEY,ARDUDEMON_STARVAULT_KEY,BANANA_ROCKER_BALANCE_KEY,INCHER_KEY,JUMP_BOY_2_KEY,PACKER_KEY,STELLAR_KEY,TILES_MOSAIC_KEY,UNDERTOW_BEACON_KEY]);
type PocketPlayMode = 'rush' | 'jikkuri';
const HALL = 'sprites/backgrounds/learning-rogue/event-hallway.webp';

function readBest() {
  try {
    const n = Number(localStorage.getItem(POCKET_RUSH_BEST_KEY));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export default function AfterSchoolRush(props:MiniGameComponentProps) {
  const [nativeAudio] = useState(() => new PocketNativeAudio(() => {
    const levels = audioService.getRhythmAudioState();
    return { bgm: levels.active && audioService.getBgmMode() !== 'STUDY' ? levels.volume : 0,
      sfx: levels.active ? levels.sfxVolume : 0 };
  }));
  return <PocketNativeAudioContext.Provider value={nativeAudio}>
    <AfterSchoolRushScene {...props} nativeAudio={nativeAudio}/>
  </PocketNativeAudioContext.Provider>;
}

function AfterSchoolRushScene({
  onBack, problemMode = GameMode.MIXED, problemModePool, answerMode, assignment, onAnswerResult,
  languageMode = 'JAPANESE', debugPreview, isUiPreview, nativeAudio,
}: MiniGameComponentProps & {nativeAudio: PocketNativeAudio}) {
  const [stage, setStage] = useState<Stage>({ tag: 'lobby' });
  useRecentMiniGameGameplay(stage.tag === 'play');
  const stageRef = useRef(stage);
  const mounted = useRef(true);
  const rootRef = useRef<HTMLElement>(null);
  const audioWarning = useRef(false);
  const music = useRef<ReturnType<typeof audioService.acquireBgmScene> | null>(null);
  const cabinetWasAudibleOwner = useRef(false);
  const quizOffset = useRef(0);
  const [quizCorrect, setQuizCorrect] = useState<number | null>(null);
  const [learning, setLearning] = useState({ correct: 0, answered: 0 });
  const clockCue = useRef('');
  const [pocketOpen,setPocketOpen]=useState<LicensedPocketKey|null>(null);
  const libraryReturnFocus=useRef<LicensedPocketKey|null>(null);
  const [spireProgress,setSpireProgress]=useState<SpireProgress|null>(readSpireProgress);
  const spireRef=useRef(spireProgress);
  function encounterSpire(verified=false){
   const live=stageRef.current;
   if(debugPreview||isUiPreview||live.tag!=='play'||live.pausedAt!==undefined||(!pocketRun(live.run)||live.run.mode.kind==='jikkuri'&&!verified)||live.round.entry.key!==SPIRE_KEY||spireRef.current)return;
   const next={encountered:true,best:0} as const;spireRef.current=next;setSpireProgress(next);saveSpireProgress(next);
  }
  function recordSpire(score:number){
   if(!spireRef.current||score<=spireRef.current.best||score>10000000)return;
   const next={encountered:true,best:score} as const;spireRef.current=next;setSpireProgress(next);saveSpireProgress(next);
  }
  const [wavePocket,setWavePocket]=useState<WavePocketProgress>(readWavePocket);
  const waveRef=useRef(wavePocket);
  function encounterPocket(key:WavePocketKey,verified=false){
   const live=stageRef.current;
   if(debugPreview||isUiPreview||live.tag!=='play'||live.pausedAt!==undefined||(!pocketRun(live.run)||live.run.mode.kind==='jikkuri'&&!verified)||live.round.entry.key!==key||waveRef.current[key])return;
   const next={...waveRef.current,[key]:{best:0}};waveRef.current=next;setWavePocket(next);saveWavePocket(next);
  }
  function recordPocket(key:WavePocketKey,score:number){
   const previous=waveRef.current[key];
   if(!previous||!Number.isSafeInteger(score)||score<=previous.best||score>10_000_000)return;
   const next={...waveRef.current,[key]:{best:score}};waveRef.current=next;setWavePocket(next);saveWavePocket(next);
  }
  const [pocketPalette,setPocketPalette]=useState(readPocketPalette);
  const togglePocketPalette=()=>{const next=pocketPalette==='original'?'pocket':'original';setPocketPalette(next);savePocketPalette(next);};
  const [menu, setMenu] = useState<'home' | 'start' | 'library'>('home');
  const [modeChoice,setModeChoice]=useState<PocketPlayMode>('rush');
  const [concede,setConcede]=useState(false);
  const sequence=useRef(0);
  const [genre, setGenre] = useState<PocketGenre|undefined>();
  const [best, setBest] = useState(readBest);
  const l: Localize = (ja, en, hira) => translate(languageMode, [ja, en, hira]);
  const title = l('ミニゲームラッシュ', 'Mini-game Rush', 'みにげーむらっしゅ');

  // WebView audio can be interrupted or unavailable during a screen transition.
  // Its recovery must never prevent a control or a round transition from committing.
  function sound(effect: () => void) {
    try { effect(); } catch (error) {
      if (!audioWarning.current) { audioWarning.current = true; console.warn('Mini Rush audio is temporarily unavailable.', error); }
    }
  }
  // Close either audio route before a new cabinet or the shell can make a sound.
  // On return, the layout pass selects the correct shell track before lifting the lease silence.
  function switchAudioOwner(next: Stage, hasFullCabinet: boolean) {
    const cabinet = nativeOwnsRushAudio(next, hasFullCabinet, isLicensedPocketKey);
    if (cabinet && !cabinetWasAudibleOwner.current) {
      sound(() => { music.current?.setSilent(true); audioService.stopMiniRushAudio(); });
    }
    cabinetWasAudibleOwner.current = cabinet;
    const nativePaused = !hasFullCabinet && 'pausedAt' in next && next.pausedAt !== undefined;
    // The child remains mounted but paused behind native feedback. Allow its final
    // one-shot SE to ring through; do not keep a cabinet soundtrack running.
    sound(() => nativeAudio.setAudible(cabinet && !nativePaused, hasFullCabinet || next.tag !== 'feedback'));
    return cabinet;
  }
  function openLibraryCabinet(id: LicensedPocketKey) {
    switchAudioOwner(stageRef.current, true);
    setPocketOpen(id);
  }

  function show(next:Stage){
    if(!mounted.current||next===stageRef.current)return;
    const old=stageRef.current;
    stageRef.current=next;
    const cabinetOwnsAudio = switchAudioOwner(next, Boolean(pocketOpen));
    setStage(next);
    if('pausedAt' in old&&old.pausedAt!==undefined&&(!('pausedAt' in next)||next.pausedAt===undefined))setConcede(false);
    if(next.tag==='study')setQuizCorrect(null);
    sound(()=>{
      if(next.tag==='ready'&&old.tag!=='ready')audioService.playMiniRushCue(isSpeedUp(next.run)?'speed':'ready');
      if(next.tag==='feedback'&&old.tag!=='feedback'&&!cabinetOwnsAudio){
        audioService.playMiniRushCue(next.outcome==='clear'?next.round.entry.game.boss?'finale':'clear':next.outcome==='time'?'time':'miss');
        if(next.recovered)audioService.playMiniRushCue('recover');
      }
      if(next.tag==='lobby'||next.tag==='study'||'pausedAt' in next&&next.pausedAt!==undefined)audioService.stopMiniRushAudio();
      if(next.tag==='play'&&!cabinetOwnsAudio){
        const second=Math.ceil(remainingTime(next)/1000),key=next.run.number+':'+second;
        if(second>0&&second<=3&&clockCue.current!==key){clockCue.current=key;audioService.playMiniRushCue('count');}
      }
    });
    if(next.tag==='results'&&next.run.mode.kind==='rush'&&!debugPreview&&!isUiPreview&&next.run.score>readBest()){
      try{localStorage.setItem(POCKET_RUSH_BEST_KEY,String(next.run.score));}catch{/* Storage can be unavailable. */}
      setBest(previous=>Math.max(previous,next.run.score));
    }
  }

  function knownOf(wave:WavePocketProgress,spire:SpireProgress|null) {
    return new Set<string>([...Object.keys(wave),...(spire?.encountered?[SPIRE_KEY]:[])]);
  }
  function refreshKnown() {
    const freshWave=readWavePocket(),freshSpire=readSpireProgress();
    // Retain in-session progress if storage is blocked. Do not overwrite a better cross-tab record.
    const wave={...waveRef.current};
    for(const [k,v] of Object.entries(freshWave)){
      const key=k as WavePocketKey;if(v&&(!wave[key]||v.best>wave[key]!.best))wave[key]=v;
    }
    const spire=!spireRef.current||freshSpire&&freshSpire.best>spireRef.current.best?freshSpire:spireRef.current;
    waveRef.current=wave;spireRef.current=spire;setWavePocket(wave);setSpireProgress(spire);
    return knownOf(wave,spire);
  }
  function launch(trialGenre?:PocketGenre,mode:PocketPlayMode=modeChoice){
    const known=refreshKnown();
    const now=performance.now(),next=mode==='jikkuri'?startPocketJikkuri(now,known,trialGenre):startPocketRush(now,trialGenre);
    if(next.tag==='lobby'){setModeChoice(mode);setMenu('start');show(next);return;}
    sequence.current++;
    setMenu('home');
    setQuizCorrect(null);
    setLearning({correct:0,answered:0});
    clockCue.current='';
    sound(()=>{audioService.stopMiniRushAudio();audioService.playMiniRushCue('start');});
    show(next);
  }
  function resolvePocket(id:LicensedPocketKey,round:number,session:number,won:boolean){
    const live=stageRef.current;
    if(sequence.current!==session||live.tag!=='play'||live.run.number!==round)return;
    const next=finishPocketTrial(live,performance.now(),id,won);
    if(next.tag==='feedback'&&next.outcome==='clear'&&live.run.mode.kind==='jikkuri'){
      if(id===SPIRE_KEY)encounterSpire(true);else encounterPocket(id,true);
    }
    show(next);
  }

  const active = stage.tag === 'play' || stage.tag === 'ready' || stage.tag === 'feedback';
  const paused = active && stage.pausedAt !== undefined;
  const session=sequence.current;
  const roundNumber = active ? stage.run.number : 0;
  const activeKey = active ? stage.round.entry.key : '';
  const studying = stage.tag === 'study' || stage.tag === 'results' && !stage.exhausted && quizCorrect === null;
  const selectedMusic = active ? musicFor(stage.round.entry, pocketRun(stage.run) ? Math.floor((stage.run.number - 1) / RUSH_BLOCK) : undefined) : undefined;
  const musicTrack = selectedMusic?.type ?? (studying?'math':stage.tag==='results'?'game_over':menu==='library'?'poker_shop':TITLE_TRACK);
  const musicTheme = selectedMusic?.options.theme ?? 'high-school';
  const musicMode = selectedMusic?.options.mode;

  useLayoutEffect(() => {
    const options: BgmPlaybackOptions = audioService.getBgmMode() === 'STUDY' ? { theme: 'high-school' }
      : { theme: 'high-school', mode: audioService.getBgmMode() === 'OLD' ? 'OLD' : 'NEW' };
    sound(() => { music.current = audioService.acquireBgmScene(TITLE_TRACK, options, 25); });
    const unsubscribe = audioService.subscribeNativePocketAudioSettings(() => sound(() => nativeAudio.refresh()));
    return () => {
      unsubscribe();
      cabinetWasAudibleOwner.current = false;
      const scope = music.current; music.current = null;
      sound(() => nativeAudio.setAudible(false));
      sound(() => scope?.());
    };
  }, [nativeAudio]);

  useLayoutEffect(() => {
    if (switchAudioOwner(stageRef.current, Boolean(pocketOpen))) return;
    const saved = audioService.getBgmMode();
    const scope = music.current;
    sound(() => {
      scope?.update(musicTrack, { theme: musicTheme, mode: saved === 'STUDY' ? undefined : musicMode ?? (saved === 'OLD' ? 'OLD' : 'NEW') });
      scope?.setSilent(false);
    });
  }, [musicTrack, musicTheme, musicMode, stage.tag, paused, pocketOpen]);

  useEffect(() => {
    if (!active || paused) return;
    let raf = 0;
    let last = -Infinity;
    const frame = (now: number) => {
      // Reserve the next frame before notification/media work. A one-off
      // callback failure must not leave READY or feedback frozen indefinitely.
      raf = requestAnimationFrame(frame);
      if (now - last >= 24) {
        last = now;
        show(step(stageRef.current, now));
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [active, paused]);

  useEffect(() => {
    mounted.current = true;
    const onHide = () => {
      sound(() => nativeAudio.refresh());
      const current = stageRef.current;
      if (document.hidden && (current.tag === 'play' || current.tag === 'ready' || current.tag === 'feedback') && current.pausedAt === undefined) {
        show(pause(current, performance.now()));
      }
    };
    const onStorage=()=>show(pruneJikkuriDeck(stageRef.current,refreshKnown()));
    window.addEventListener('storage',onStorage);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      mounted.current = false;
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('storage',onStorage);
      sound(() => audioService.stopMiniRushAudio());
    };
  }, []);

  useEffect(() => {
    if (studying) return;
    const root = rootRef.current;
    const selector = paused ? '[data-asr-resume]' : stage.tag === 'play'
      ? '[data-asr-button=a]' : '[data-gamepad-initial-choice]';
    (root?.querySelector<HTMLElement>(selector) ?? root)?.focus({ preventScroll: true });
  }, [stage.tag, roundNumber, activeKey, paused, menu, studying]);

  useEffect(() => {
    if (pocketOpen || !libraryReturnFocus.current) return;
    const returnedId = libraryReturnFocus.current;
    libraryReturnFocus.current = null;
    const cards = rootRef.current?.querySelectorAll<HTMLButtonElement>('[data-asr-library-entry]');
    const card = cards && Array.from(cards).find(button => button.dataset.asrLibraryEntry === returnedId);
    card?.focus();
  }, [pocketOpen]);

  function keydown(event:React.KeyboardEvent){
    const current=stageRef.current;
    if(event.key!=='Escape'||!('round' in current))return;
    event.preventDefault();event.stopPropagation();
    if(!event.repeat)show(pause(current,performance.now()));
  }
  useGameplayGamepad('mini-rush',pad=>{
    const current=stageRef.current;
    if(pad.active&&pad.pressed[PAD.MENU]&&'round' in current)show(pause(current,performance.now()));
  });
  const pocketActive=active&&isLicensedPocketKey(stage.round.entry.key)?stage.round.entry.key:null;
  const game=active?stage.round.entry.game:undefined;
  const origin=pocketActive?POCKET_ORIGINS[pocketActive]:undefined;
  const isFinale=Boolean(game?.boss);
  const untimed=active&&!hasRoundDeadline(stage.run);
  const remaining=stage.tag==='play'&&!untimed?remainingTime(stage):0;
  const seconds=(Math.ceil(remaining/100)/10).toFixed(1);
  const timerText=l(`${seconds} 秒`,`${seconds} s`,`${seconds} びょう`);
  const skin={'--asr-accent':isFinale?'#ffb4b7':'#ffdc68','--asr-backdrop':'url("'+assetUrl(HALL)+'")'} as React.CSSProperties;
  const archiveRecords=useMemo(()=>pocketList(genre),[genre]);
  const known=useMemo(()=>knownOf(wavePocket,spireProgress),[wavePocket,spireProgress]);
  const unseenTotal=useMemo(()=>unseenJikkuriGames(known).length,[known]);
  const unseenByGenre=useMemo(()=>new Map(POCKET_GENRE_IDS.map(id=>[id,unseenJikkuriGames(known,id).length])),[known]);
  const resultGenre=stage.tag==='results'&&(stage.run.mode.kind==='rush'||stage.run.mode.kind==='jikkuri')?stage.run.mode.genre:undefined;
  const resultRemaining=stage.tag==='results'&&stage.run.mode.kind==='jikkuri'?(resultGenre?unseenByGenre.get(resultGenre)??0:unseenTotal):0;
  const openLibrary=()=>{setGenre(undefined);setMenu('library');if(stageRef.current.tag!=='lobby')show({tag:'lobby'});};
  const progressFor=(id:LicensedPocketKey)=>id===SPIRE_KEY?spireProgress:wavePocket[id];
  if(pocketOpen) return (
    <PocketLibraryPlayer key={pocketOpen} languageMode={languageMode} soundKey={LIBRARY_SOUND_KEYS.has(pocketOpen)?pocketOpen:undefined} onBack={()=>{
      libraryReturnFocus.current=pocketOpen;
      setPocketOpen(null);
    }}>
      {pocketOpen===SPIRE_KEY
        ? <SpirePilot languageMode={languageMode} onScore={recordSpire} palette={pocketPalette}/>
        : <LicensedPocketGame id={pocketOpen} palette={pocketPalette}
          onScore={score=>recordPocket(pocketOpen,score)} languageMode={languageMode}/>}
    </PocketLibraryPlayer>
  );
  return (
    <main className="asr-root" data-asr-screen={stage.tag} data-asr-menu={stage.tag==='lobby'?menu:undefined} data-asr-selected-mode={stage.tag==='lobby'&&menu==='start'?modeChoice:undefined} data-asr-mode={'run' in stage ? stage.run.mode.kind : undefined}
      data-gamepad-live={active && !paused ? 'mini-rush' : undefined} ref={rootRef} tabIndex={-1} style={skin} onKeyDown={keydown}
      data-gamepad-navigation-root={studying ? undefined : true} data-gamepad-initial-scope={`mini-rush-${stage.tag}-${paused}-${menu}-${activeKey}`}
      aria-label={title} lang={languageMode === 'ENGLISH' ? 'en' : 'ja'}>
      {stage.tag === 'lobby' && <div className="asr-lobby">
        <header className="asr-top">
          <button type="button" className="asr-quiet" data-gamepad-back onClick={menu !== 'home' ? () => setMenu('home') : onBack}>
            ← {menu !== 'home' ? l('タイトルへ', 'Title', 'タイトルへ') : l('ゲーム一覧', 'Games', 'ゲームいちらん')}
          </button>
          <span className="asr-best"><Sprite name="coin" />{l('最高', 'BEST', 'さいこう')} <b>{best}</b></span>
        </header>
        {menu==='library' ? <section className="asr-practice asr-pocket-shelf">
          <header className="asr-pocket-shelf-head">
            <h2>{l('お題図鑑','Game Library','おだいずかん')}</h2>
            <button type="button" className="asr-pocket-palette" aria-pressed={pocketPalette==='pocket'} onClick={togglePocketPalette}>{pocketPalette==='pocket'?l('ポケットカラー','Pocket color','ポケットカラー'):l('モノクロ','Monochrome','モノクロ')}</button>
          </header>
          <nav className="asr-native-genres" aria-label={l('図鑑のジャンル','Library genre','ずかんの ジャンル')}>
            <button type="button" aria-pressed={!genre} data-gamepad-initial-choice={!genre||undefined} onClick={()=>setGenre(undefined)}>{l('すべて','All','すべて')}</button>
            {POCKET_GENRE_IDS.map(id=><button key={id} type="button" data-pocket-genre={id} aria-pressed={id===genre} data-gamepad-initial-choice={id===genre||undefined} onClick={()=>setGenre(id)}>{gameText(languageMode,POCKET_GENRES[id])}</button>)}
          </nav>
          <div className="asr-pocket-shelf-list">
            {archiveRecords.map(entry=>{
              if(!isLicensedPocketKey(entry.key))return null;
              const id=entry.key;
              // Locked entries never mount their own media or expose their game-specific copy.
              if(!progressFor(id))return <button key={id} type="button" data-asr-library-entry="" data-asr-locked="true" disabled>
                <span className="asr-game-thumb-frame asr-locked-thumb" aria-hidden="true"><span>?</span></span>
                <span className="asr-pocket-shelf-copy">
                  <b>{l('未発見のゲーム','Undiscovered game','まだ みつけていない ゲーム')}</b>
                  <small data-pocket-status>{l('ラッシュで出会うか、じっくりでクリアして解放','Encounter in Rush or clear in Discovery to unlock','ラッシュで であうか、じっくりで クリアして かいほう')}</small>
                </span>
              </button>;
              const meta=POCKET_ORIGINS[id];
              return <button key={id} type="button" data-asr-library-entry={id} data-asr-locked="false" onClick={()=>openLibraryCabinet(id)}>
                <RushGameplayThumb id={id}/>
                <span className="asr-pocket-shelf-copy">
                  <b>{meta.title}</b><span>{gameText(languageMode,entry.game.title)}</span>
                  <small className="asr-pocket-byline">{l('原作','Original','げんさく')}：{meta.author}</small>
                  <small data-pocket-status>{l('全編を遊ぶ','Play full game','ぜんぺんを あそぶ')}</small>
                </span>
              </button>;
            })}
          </div>
        </section> : menu === 'home' ? (
          <RushTitle l={l} title={title} onStart={() => setMenu('start')}
            onLibrary={openLibrary} />
        ) : <section className="asr-title-card asr-pocket-title asr-setup">
          <div className="asr-title-copy">
            <header className="asr-setup-intro">
              <h1>{l('遊び方を選ぶ','Choose a mode','あそびかたを えらぶ')}</h1>
              <p>{l('8本ごとに問題でひと休み。','Take a study break every 8 rounds.','8ほんごとに もんだいで ひとやすみ。')}</p>
            </header>
            <div className="asr-menu" role="group" aria-label={l('モード','Mode','モード')}>
              <button type="button" className="asr-setup-mode-card" data-asr-mode-choice="rush" aria-pressed={modeChoice==='rush'}
                onClick={()=>setModeChoice('rush')}>
                <b>{l('ラッシュ','Rush','ラッシュ')}</b><span>{l('制限時間内に連続クリア','Clear a series of timed games','じかんないに れんぞくクリア')}</span>
              </button>
              <button type="button" className="asr-setup-mode-card" data-asr-mode-choice="jikkuri" aria-pressed={modeChoice==='jikkuri'}
                aria-describedby="asr-jikkuri-status" onClick={()=>setModeChoice('jikkuri')}>
                <b>{l('じっくり','Discovery','じっくり')}</b><span>{l('未発見のゲームだけ・時間制限なし','Only undiscovered games, no time limit','まだの ゲームだけ・じかんせいげんなし')}</span>
              </button>
            </div>
            <p id="asr-jikkuri-status" role="status" data-asr-unseen={unseenTotal}>{modeChoice==='jikkuri'
              ? unseenTotal ? l(`未発見：${unseenTotal}本`, `${unseenTotal} undiscovered`, `まだ ${unseenTotal}ほん`)
                : l('コンプリート！ 図鑑で遊ぶか、ラッシュに切り替えられます。','Complete! Play from the Library or switch to Rush.','コンプリート！ ずかんか ラッシュで あそべます。')
              : l('ジャンルをえらぶか、すべてのジャンルで始めよう。','Choose a genre or start with all genres.','ジャンルを えらぶか、ぜんぶで はじめよう。')}</p>
            <div className="asr-menu asr-setup-actions">
              <button type="button" className="asr-primary" data-asr-start-mode={modeChoice}
                data-gamepad-initial-choice={modeChoice==='rush'||unseenTotal>0||undefined} onClick={()=>launch()}
                disabled={modeChoice==='jikkuri'&&!unseenTotal}>
                {modeChoice==='rush'?l('ミックスラッシュ','Mix Rush','ミックスラッシュ'):l('じっくりを始める','Start Discovery','じっくりを はじめる')}
              </button>
              {modeChoice==='jikkuri'&&!unseenTotal&&<button type="button" className="asr-secondary" data-gamepad-initial-choice onClick={openLibrary}>{l('図鑑へ','Library','ずかんへ')}</button>}
              {modeChoice==='jikkuri'&&!unseenTotal&&<button type="button" className="asr-secondary" onClick={()=>setModeChoice('rush')}>{l('ラッシュへ','Rush','ラッシュへ')}</button>}
            </div>
            <h2>{l('ジャンル別ステージ','Genre stages','ジャンルべつ ステージ')}</h2>
            <div className="asr-native-genres">
              {POCKET_GENRE_IDS.map(id=>{
                const done=modeChoice==='jikkuri'&&!unseenByGenre.get(id);
                return <button key={id} type="button" data-pocket-stage={id} disabled={done} onClick={()=>launch(id)}>
                  {gameText(languageMode,POCKET_GENRES[id])}{done&&(' · '+l('コンプリート','Complete','コンプリート'))}
                </button>;
              })}
            </div>
          </div>
        </section>}
      </div>}
      
      {active && game && <>
        <header className="asr-top" inert={paused}>
          <div className="asr-hud">
            <span>{l('ラウンド','Round','ラウンド')} {String(stage.run.number).padStart(2,'0')}</span>
            <span className="asr-lives" aria-label={l('残りライフ','Lives left','のこりライフ')+' '+(MAX_MISSES-stage.run.misses)}>
              {Array.from({length:MAX_MISSES},(_,i)=><i key={i} data-lost={i>=MAX_MISSES-stage.run.misses} aria-hidden="true">♥</i>)}
            </span>
          </div>
          <div className="asr-hud">
            <span>{stage.run.score} <small>PTS</small></span>
            <button type="button" className="asr-quiet" data-gamepad-back
              data-gamepad-initial-choice={stage.tag !== 'play' && !paused || undefined}
              aria-label={l('一時停止', 'Pause', 'いちじていし')} onClick={() => show(pause(stageRef.current, performance.now()))}>Ⅱ</button>
          </div>
        </header>
        <section className="asr-cabinet asr-native-cabinet" data-asr-phase={stage.tag} data-asr-paused={paused || undefined}
          data-asr-outcome={stage.outcome} data-asr-entry={pocketActive} data-asr-round={stage.run.number}
          data-asr-genre={origin?.genre} data-asr-finale={isFinale||undefined} aria-label={origin?.title} inert={paused}>
          <div className="asr-cabinet-top">
            <span>{origin?.title}<small>{gameText(languageMode,game.title)}</small></span>
            {origin&&<span className="asr-category-chip">{gameText(languageMode,POCKET_GENRES[origin.genre])}</span>}
          </div>
          <div className="asr-phase-label">
            {isFinale?l('最終ラウンド','Final round','さいしゅう ラウンド'):stage.tag==='ready'?l('出番！','You’re up!','でばん！'):l('挑戦中','In play','ちょうせんちゅう')} · {l('ステージ','Stage','ステージ')} {difficulty(stage.run)+1}
          </div>
          <div className="asr-block-progress" aria-hidden="true">{Array.from({ length: RUSH_BLOCK }, (_, i) => <i key={i} data-done={i < (stage.run.number - 1) % RUSH_BLOCK} data-current={i === (stage.run.number - 1) % RUSH_BLOCK}>{i === RUSH_BLOCK - 1 ? '◆' : '●'}</i>)}</div>
          {stage.tag === 'play' && untimed && <div className="asr-time" data-asr-untimed>{l('時間制限なし','No time limit','じかんせいげんなし')}</div>}
          {stage.tag === 'play' && !untimed && <div className="asr-time" data-asr-clock data-urgent={remaining <= 2000}>
            <span aria-hidden="true">{l('残り', 'Time', 'のこり')}</span>
            <meter aria-label={l('残り時間', 'Time remaining', 'のこりじかん')} aria-valuetext={timerText}
              min={0} max={stage.round.duration / stage.round.speed} value={remaining} />
            <b aria-hidden="true">{seconds}</b><small aria-hidden="true">{l('秒','s','びょう')}</small>
          </div>}
          {stage.tag === 'feedback' && <div className="asr-verdict" role="status" data-outcome={stage.outcome}>
            <Sprite name={stage.outcome === 'clear' ? 'bell' : 'hourglass'} />
            <h2>{stage.outcome === 'clear' ? l('クリア！', 'Clear!', 'クリア！')
              : stage.outcome === 'time' ? l('時間切れ！', 'Time’s up!', 'じかんぎれ！') : l('ミス！', 'Miss!', 'ミス！')}</h2>
            {stage.outcome === 'clear' && <b>+{stage.points} PTS {stage.run.streak > 1 && `· ${stage.run.streak} COMBO`}</b>}
            {stage.recovered && <span className="asr-life-recovered">♥ +1</span>}
          </div>}
          {pocketActive ? <h2 className="asr-round-objective" data-asr-objective={pocketActive}>{gameText(languageMode, RUSH_OBJECTIVES[pocketActive])}</h2>
            : <h2>{gameText(languageMode, game.cue)}</h2>}
          <div className="asr-cabinet-content">
          {pocketActive&&stage.tag==='ready'&&<div className="asr-round-showcase" aria-hidden="true"><RushGameplayThumb id={pocketActive} opening/></div>}
          {pocketActive&&stage.tag!=='ready' ? pocketActive===SPIRE_KEY ? <SpirePilot languageMode={languageMode} key={roundNumber} embedded palette={pocketPalette} paused={paused||stage.tag==='feedback'} seed={(stage.run.seed+stage.run.number)>>>0} limit={SPIRE_TRIAL_SCORE} onBack={()=>{}} onPlayable={()=>encounterSpire()} onNativePause={()=>{const live=stageRef.current;if(live.tag==='play'&&live.pausedAt===undefined)show(pause(live,performance.now()));}} onTrialEnd={won=>resolvePocket(SPIRE_KEY,roundNumber,session,won)}/> :
            <LicensedPocketGame key={roundNumber} id={pocketActive} embedded palette={pocketPalette} paused={paused||stage.tag==='feedback'}
              seed={pocketActive===KLONDIKE_WORKSHOP_KEY?stage.run.seed:(pocketActive===OBSERVATORY_BALLOON_KEY||pocketActive===SWING_CLOUD_RELAY_KEY||pocketActive===DIVIDING_POND_LAB_KEY||pocketActive===FIVE_PATH_BLOCKADE_KEY||pocketActive===BIT_SIGNAL_SURVEY_KEY||pocketActive===SPECIMEN_HOIST_WORKSHOP_KEY||pocketActive===RESTORING_FLOOR_COURIER_KEY||pocketActive===TROLLEY_BRAKE_TRIAL_KEY||pocketActive===HIDDEN_GLIMMER_SURVEY_KEY||pocketActive===QUICK_BUZZ_QUIZ_MEET_KEY||pocketActive===FORKED_FIELD_NOTEBOOK_KEY||pocketActive===WALL_LATCH_SURVEY_KEY||pocketActive===TWO_STAGE_LAB_CONTEST_KEY||pocketActive===PERIMETER_ENVELOPE_ARCHIVE_KEY||pocketActive===DRIFTING_FOOTBRIDGE_RELAY_KEY||pocketActive===REOPENING_CORRIDOR_SURVEY_KEY||pocketActive===MISFILED_SPECIMEN_RECOVERY_KEY||pocketActive===FALLING_TWIN_CLUSTER_LAB_KEY||pocketActive===LINKED_NOTCH_RECORD_RACE_KEY||pocketActive===HIDDEN_SHAPE_MATCH_KEY)?(stage.run.seed+stage.run.number)>>>0:1} untimedTrial={untimed} hostTimedOut={!untimed&&stage.tag==='feedback'&&stage.outcome==='time'}
              onPlayable={()=>encounterPocket(pocketActive)}
              onTrialEnd={won=>resolvePocket(pocketActive,roundNumber,session,won)}
              languageMode={languageMode}/> : null}
          </div>
        </section>
        {paused && <div className="asr-pause" role="dialog" aria-modal="true" aria-label={l('一時停止', 'Paused', 'いちじていし')} data-gamepad-modal>
          <section>
            <h2>{l('一時停止', 'Paused', 'いちじていし')}</h2>
            <p>{gameText(languageMode, stage.round.entry.game.cue)}</p>
            <small>{l('スティックで移動・選択、Aで操作、Bで補助。矢印キーとZ・Xにも対応。', 'Move or choose with the stick, act with A, use B for the second action. Keyboard: arrows + Z / X.', 'スティックで いどう・せんたく、Aでそうさ、Bでほじょ。やじるしキーとZ・Xもつかえる。')}</small>
            {pocketActive&&<button type="button" className="asr-pocket-palette" aria-pressed={pocketPalette==='pocket'} onClick={togglePocketPalette}>{pocketPalette==='pocket'?l('画面色：ポケットカラー','LCD: Pocket color','がめんいろ：ポケットカラー'):l('画面色：モノクロ','LCD: Monochrome','がめんいろ：モノクロ')}</button>}
            <button type="button" className="asr-primary" data-asr-resume data-gamepad-initial-choice
              onClick={() => show(pause(stageRef.current, performance.now()))}>{l('続ける', 'Resume', 'つづける')}</button>
            {untimed&&stage.tag==='play'&&!concede&&<button type="button" className="asr-secondary" data-asr-concede onClick={()=>setConcede(true)}>{l('このゲームをあきらめる','Give up this game','この ゲームを あきらめる')}</button>}
            {untimed&&stage.tag==='play'&&concede&&<div role="group" aria-label={l('あきらめる確認','Confirm surrender','あきらめる かくにん')}>
              <p>{l('ライフを1つ失います。このゲームは解放されません。','Lose one life. This game will remain locked.','ライフが 1つ へります。このゲームは かいほうされません。')}</p>
              <button type="button" className="asr-secondary" data-asr-confirm-concede onClick={()=>show(concedeJikkuri(stageRef.current,performance.now()))}>{l('あきらめる','Give up','あきらめる')}</button>
              <button type="button" className="asr-quiet" onClick={()=>setConcede(false)}>{l('取り消す','Cancel','とりけす')}</button>
            </div>}
            <button type="button" className="asr-secondary" onClick={() => show({ tag: 'lobby' })}>
              {l('タイトルへ','Title','タイトルへ')}
            </button>
          </section>
        </div>}
      </>}

      {studying && (stage.tag === 'results' || stage.tag === 'study') && <div className="asr-quiz" data-asr-quiz>
        <MiniGameProblemChallenge key={`${stage.tag}-${quizOffset.current}`} mode={problemMode} modePool={problemModePool} answerMode={answerMode}
          assignment={assignment} languageMode={languageMode} problemOffset={quizOffset.current}
          rewardHint={stage.tag==='study'?l('ひと休みして3問！ 次のステージへ','Three questions, then on to the next stage!','ひとやすみして3もん！ つぎの ステージへ'):l('ゲームオーバー。最後に3問！','Game over. Three final questions!','ゲームオーバー。さいごに 3もん！')}
          onAnswerResult={onAnswerResult} onComplete={correct => {
            if (!mounted.current) return;
            quizOffset.current += 3;
            sound(() => audioService.stopMiniRushVoice());
            setLearning(previous => ({ correct: previous.correct + correct, answered: previous.answered + 3 }));
            if (stageRef.current.tag === 'study') { setQuizCorrect(null); show(resumeAfterStudy(stageRef.current, performance.now())); }
            else setQuizCorrect(correct);
          }} />
      </div>}
      {stage.tag === 'results' && !studying && <section className="asr-results"><div className="asr-results-summary">
        <Sprite name={stage.run.wins ? 'gem' : 'hourglass'} />
        <h1>{stage.exhausted&&!resultRemaining?l('コンプリート！','Complete!','コンプリート！'):l('今回の記録','Your result','こんかいの きろく')}</h1>
        {stage.exhausted&&<p>{resultRemaining?l('残りの未発見ゲームは、次の回で再挑戦できます。','Retry the remaining undiscovered games in a new session.','まだの ゲームは、つぎの かいで もういちど あそべます。'):
          l('このコースの未発見ゲームはありません。図鑑で遊ぶか、ラッシュへ。','No undiscovered games remain in this selection. Try the Library or Rush.','このコースで まだの ゲームは ありません。ずかんか ラッシュへ。')}</p>}
        {learning.answered > 0 && <p className="asr-quiz-score">{l(`問題は${learning.answered}問中${learning.correct}問正解`, `${learning.correct} of ${learning.answered} questions correct`, `もんだいは ${learning.answered}もんちゅう ${learning.correct}もん せいかい`)}</p>}
        <strong>{stage.run.score} <small>PTS</small></strong>
        <dl>
          <div><dt>{l('クリア数', 'Cleared', 'クリアすう')}</dt><dd>{stage.run.wins}</dd></div>
          <div><dt>{l('最高連続', 'Best streak', 'さいこうれんぞく')}</dt><dd>{stage.run.bestStreak}</dd></div>
          {pocketRun(stage.run) && <div><dt>{l('最終ラウンドのクリア', 'Final rounds cleared', 'さいしゅう ラウンドの クリア')}</dt><dd>{stage.run.bosses}</dd></div>}
          {stage.run.mode.kind === 'rush' && <div><dt>{l('自己ベスト', 'Personal best', 'じこベスト')}</dt><dd>{best}</dd></div>}
        </dl>
        </div><div className="asr-menu">
          {!(stage.run.mode.kind==='jikkuri'&&!resultRemaining)&&<button type="button" className="asr-primary" data-gamepad-initial-choice onClick={()=>launch(resultGenre,stage.run.mode.kind==='jikkuri'?'jikkuri':'rush')}>{l('もう一度','Play again','もういちど')}</button>}
          {stage.run.mode.kind==='jikkuri'&&!resultRemaining&&<button type="button" className="asr-primary" data-gamepad-initial-choice onClick={openLibrary}>{l('図鑑へ','Library','ずかんへ')}</button>}
          {stage.run.mode.kind==='jikkuri'&&!resultRemaining&&<button type="button" className="asr-secondary" onClick={()=>{setModeChoice('rush');setMenu('start');show({tag:'lobby'});}}>{l('ラッシュへ','Rush','ラッシュへ')}</button>}
          <button type="button" className="asr-secondary" data-gamepad-back onClick={() => show({ tag: 'lobby' })}>
            {l('タイトルへ','Title','タイトルへ')}
          </button>
        </div>
      </section>}
    </main>
  );
}
