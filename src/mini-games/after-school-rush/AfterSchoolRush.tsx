import { useRecentMiniGameGameplay } from '../../components/recentMiniGameLaunch';
import React, { useEffect, useRef, useState } from 'react';
import type { MiniGameComponentProps } from '../../components/MiniGameRouter';
import MiniGameProblemChallenge from '../../components/MiniGameProblemChallenge';
import { useGameplayGamepad, PAD } from '../../hooks/useGameplayGamepad';
import RoundBroadcast from './RoundBroadcast';
import { audioService, type BgmPlaybackOptions } from '../../services/audioService';
import { GameMode } from '../../types';
import { assetUrl } from '../../utils/assetPaths';
import { gameText, translate } from './copy';
import { CHOICE_KEYS, Sprite, type Localize } from './art';
import { stickDirection, type RushControl } from './controls';
import { VirtualControls } from './VirtualControls';
import { canPlayChapter, CHAPTER_ROUNDS, readStory, THEMES } from './catalog';
import { RUSH_BEST_KEY, STORY_KEY, type Prop } from './rules';
import { GENRES, type Genre } from './originals/model';
import ChapterMenu from './ChapterMenu';
import { readDiscovery, recordEncounter } from './discovery';
import { ActionBoard } from './action/ActionBoard';
import { OriginalBoard } from './OriginalBoard';
import { POCKET_CAMPAIGNS, POCKET_CAMPAIGN_KEYS } from './pocket/campaigns';
import { advancePocketProgress, readPocketProgress } from './pocket/campaignModel';
import type { Entry } from './catalog';
import { rushCategory } from './rushRotation';
import { S } from './action/physics';
import { CloudReleaseControl } from './action/CloudReleaseBoard';
import { cloudSpec, type ReleaseEdge } from './action/cloudRelease';
import { actionVoiceFor, castFor, directionFor, soundFor } from './direction';
import { RushPortrait } from './RoundEffects';
import { battleSpritePaths, usesDashMovement } from './actorSprite';
import { TITLE_TRACK, musicFor } from './music';
import {
  control, steer, releaseEdge, dropNotebookRoute, submitRocketTrace, difficulty, MAX_MISSES, RUSH_BLOCK, isSpeedUp, playElapsed, remainingTime, resumeAfterStudy, pause, start, step, type Mode, type Stage,
} from './engine';
import './after-school-rush.css';
import './round-effects.css';
import './playfield.css';
import './action-pieces.css';
import './depth-pieces.css';
import './arcade.css';
import './action/action.css';
import './mix-rush.css';
import './pocket/puzzles.css';
import './pocket/serviceRounds.css';
import './pocket/handheld.css';

const TITLE_ART = 'sprites/after-school-rush/title-microgame-rush-cast-v3.webp';
const TITLE_ICON = 'sprites/after-school-rush/menu-icon-microgame-rush-cast-v3.webp';
const HALL = 'sprites/backgrounds/learning-rogue/event-hallway.webp';

function readBest() {
  try {
    const n = Number(localStorage.getItem(RUSH_BEST_KEY));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

const MARQUEE: Prop[] = ['coin', 'raspberry', 'slime', 'books', 'shield', 'hourglass', 'gem', 'wind'];

export default function AfterSchoolRush({
  onBack, problemMode = GameMode.MIXED, problemModePool, answerMode, assignment, onAnswerResult,
  languageMode = 'JAPANESE', debugPreview, isUiPreview,
}: MiniGameComponentProps) {
  const [stage, setStage] = useState<Stage>({ tag: 'lobby' });
  useRecentMiniGameGameplay(stage.tag === 'play');
  const stageRef = useRef(stage);
  const mounted = useRef(true);
  const rootRef = useRef<HTMLElement>(null);
  const audioWarning = useRef(false);
  const actionAudioAt = useRef(-Infinity);
  const voicedAction = useRef(false);
  const music = useRef<ReturnType<typeof audioService.acquireBgmScene> | null>(null);
  const quizOffset = useRef(0);
  const [quizCorrect, setQuizCorrect] = useState<number | null>(null);
  const [learning, setLearning] = useState({ correct: 0, answered: 0 });
  const clockCue = useRef('');
  const heldKeys = useRef(new Set<string>());
  const padAxes = useRef({ x: 0, y: 0, ignore: false, active: false });
  const [menu, setMenu] = useState<'home' | 'story' | 'practice'>('home');
  const [scores, setScores] = useState(readStory);
  const [discovered, setDiscovered] = useState(readDiscovery);
  const discoveryRef = useRef(discovered);
  const [pocketProgress, setPocketProgress] = useState(() => readPocketProgress(POCKET_CAMPAIGN_KEYS));
  const pocketProgressRef = useRef(pocketProgress);
  const [pocketMuted,setPocketMuted]=useState(false);
  const [editionHint, setEditionHint] = useState(false);
  const [edition, setEdition] = useState<{base:Entry; level:number; total:number}|null>(null);
  const editionRef = useRef(edition);
  function commitPocket(key:string,event:Parameters<typeof advancePocketProgress>[3]){
    const next=advancePocketProgress(pocketProgressRef.current,POCKET_CAMPAIGN_KEYS,key,event);
    if(next!==pocketProgressRef.current){pocketProgressRef.current=next;setPocketProgress(next);}
  }
  function startEdition(base:Entry,level=0,total=0){
    if(!pocketProgressRef.current[base.key])return;
    const map=POCKET_CAMPAIGNS[base.key];
    const mission=map?.stages[level];
    if(!mission)return;
    const next={base,level,total};
    editionRef.current=next;setEdition(next);setEditionHint(false);
    launch({kind:'practice',entry:mission.configure?.(base)??base},mission.seed,true);
  }
  const [chapter, setChapter] = useState(0);
  const [genre, setGenre] = useState<Genre | ''>('');
  const [best, setBest] = useState(readBest);
  const l: Localize = (ja, en, hira) => translate(languageMode, [ja, en, hira]);
  const title = l('ミニゲームラッシュ', 'Mini-game Rush', 'みにげーむらっしゅ');

  // WebView audio can be interrupted or unavailable during a screen transition.
  // Its recovery must never prevent a control or a round transition from committing.
  function sound(effect: () => void) {
    const current=stageRef.current;
    if(pocketMuted&&'round' in current&&Object.hasOwn(POCKET_CAMPAIGNS,current.round.entry.key))return;
    try { effect(); } catch (error) {
      if (!audioWarning.current) { audioWarning.current = true; console.warn('Mini Rush audio is temporarily unavailable.', error); }
    }
  }
  function foley(entry: Parameters<typeof soundFor>[0], event: Parameters<typeof soundFor>[1], index = 4) {
    const clip = soundFor(entry, event, index);
    if (clip) audioService.playMiniRushFoley(clip.path, clip.duration, clip.fallback);
    return !!clip;
  }

  function show(next: Stage) {
    if (!mounted.current) return;
    const old = stageRef.current;
    if (next === old) return;
    if ((next.tag !== 'play' && next.tag !== 'ready') || next.pausedAt !== undefined) heldKeys.current.clear();
    stageRef.current = next;
    setStage(next);
    if(!debugPreview&&!isUiPreview&&next.tag==='play'&&old.tag==='ready'&&next.run.mode.kind==='rush')commitPocket(next.round.entry.key,{kind:'encounter',mode:'rush'});
    const currentEdition=editionRef.current;
    if(next.tag==='results'&&old.tag!=='results'&&currentEdition&&next.run.wins)commitPocket(currentEdition.base.key,{kind:'result',stage:currentEdition.level+1,score:currentEdition.total+next.run.score});
    if (next.tag === 'play' && next.run.mode.kind === 'story'
      && (old.tag !== 'play' || old.round.entry.key !== next.round.entry.key || old.run.number !== next.run.number)) {
      const known = recordEncounter(next.run.mode, next.round.entry, discoveryRef.current);
      if (known.length !== discoveryRef.current.length) { discoveryRef.current = known; setDiscovered(known); }
    }
    if (next.tag === 'study') setQuizCorrect(null);
    sound(() => {
    if (next.tag === 'play' && old.tag === 'play' && next.round.entry.game.action && next.round.entry.key === old.round.entry.key && next.round.state[S.HP] < old.round.state[S.HP]) {
      if (!foley(next.round.entry, 'hurt')) audioService.playMiniRushCue('tap');
    }
    if (next.tag === 'play' && old.tag === 'play' && next.round.entry.game.action && next.round.entry.key === old.round.entry.key
      && next.round.state[S.SCORE] > old.round.state[S.SCORE] && next.round.action === old.round.action) {
      if (!foley(next.round.entry, 'score')) audioService.playMiniRushCue('collect');
    }
    if ((next.tag === 'ready' || next.tag === 'play' || next.tag === 'feedback') && next.pausedAt !== undefined) {
      audioService.stopMiniRushAudio();
    } else if (next.tag === 'lobby') {
      audioService.stopMiniRushAudio();
    } else if (next.tag === 'study') {
      audioService.stopMiniRushAudio();
    } else if (next.tag === 'ready' && old.tag !== 'ready') {
      if (next.run.number > 1) audioService.playMiniRushCue(next.round.entry.game.boss ? 'boss' : isSpeedUp(next.run) ? 'speed' : 'ready');
      actionAudioAt.current = -Infinity;
      voicedAction.current = false;
      const cast = castFor(next.round.entry);
      for (const path of !next.round.entry.game.action ? [] : next.round.entry.game.action.family==='flap' ? ['sprites/paper-plane/pilots-02.webp'] : battleSpritePaths(cast.id)) {
        const image = new Image(); image.src = assetUrl(path); void image.decode().catch(() => {});
      }
      const clips = (['start', 'action', 'score', 'hurt', 'clear'] as const).flatMap(event => [soundFor(next.round.entry, event, 4), soundFor(next.round.entry, event, 5)]).filter(clip => !!clip);
      audioService.prepareMiniRushFoley(clips.map(clip => clip.path));
      const actionVoices = [actionVoiceFor(next.round.entry, 4), actionVoiceFor(next.round.entry, 5)].flatMap(voice => voice ? [voice[0]] : []);
      if (next.round.entry.game.action && next.round.entry.game.action.family!=='flap' && usesDashMovement(next.round.entry.game.action.family)) {
        for (const folder of ['heroes', 'slides']) {
          const image = new Image();
          image.src = assetUrl(`sprites/go-home-dash/${folder}/${cast.id}.webp`);
          void image.decode().catch(() => {});
        }
      }
      audioService.prepareMiniRushVoices([cast.cheer[0], cast.retry[0], ...actionVoices]);
      foley(next.round.entry, 'start');
    } else if (next.tag === 'play' && old.tag === 'ready') {
      audioService.stopMiniRushVoice();
    } else if (next.tag === 'feedback' && old.tag !== 'feedback') {
      const clear = next.outcome === 'clear';
      const cast = castFor(next.round.entry);
      audioService.playMiniRushCue(clear ? next.round.entry.game.boss ? 'finale' : 'clear'
        : next.outcome === 'time' ? 'time' : 'miss');
      if (clear) foley(next.round.entry, 'clear');
      const voice = clear ? cast.cheer : cast.retry;
      if (next.round.entry.game.boss || voice[1] <= 1400) audioService.playMiniRushVoice(...voice);
      if (next.recovered) audioService.playMiniRushCue('recover');
    }
    if (next.tag === 'play') {
      const second = Math.ceil(remainingTime(next) / 1000), key = `${next.run.number}:${second}`;
      if (second > 0 && second <= 3 && clockCue.current !== key) { clockCue.current = key; audioService.playMiniRushCue('count'); }
    }
    });
    if (next.tag === 'results' && next.run.mode.kind === 'rush' && next.run.score > readBest()) {
      try { localStorage.setItem(RUSH_BEST_KEY, String(next.run.score)); } catch { /* Storage can be unavailable. */ }
      setBest(previous => Math.max(previous, next.run.score));
    }
    if (next.tag === 'results' && next.run.mode.kind === 'story' && next.run.completed) {
      const index = next.run.mode.chapter;
      const saved = readStory();
      saved[index] = Math.max(saved[index], next.run.score);
      try { localStorage.setItem(STORY_KEY, JSON.stringify(saved)); } catch { /* Storage can be unavailable. */ }
      setScores(previous => previous.map((score, i) => Math.max(score, saved[i])));
    }
  }

  function launch(mode: Mode, seed?:number, inEdition=false) {
    if(!inEdition){editionRef.current=null;setEdition(null);}
    setQuizCorrect(null);
    setLearning({ correct: 0, answered: 0 });
    clockCue.current = '';
    heldKeys.current.clear();
    sound(() => { audioService.stopMiniRushAudio(); audioService.playMiniRushCue('start'); });
    show(start(mode, performance.now(), seed));
  }

  function openStory() {
    const next = THEMES.findIndex((_, i) => !scores[i] && canPlayChapter(i, scores));
    setChapter(next >= 0 ? next : 0);
    setMenu('story');
  }

  function input(command: RushControl) {
    const current = stageRef.current;
    const now = performance.now();
    const next = control(current, now, command);
    show(next);
    sound(() => {
    if (current.tag === 'play' && (next.tag === 'play' || next.tag === 'feedback')
      && next.round.action && next.round.action !== current.round.action && (next.tag === 'play' || next.outcome === 'clear')) {
      const direction = directionFor(next.round.entry, next.round.action.index);
      if (now - actionAudioAt.current >= 75) {
        actionAudioAt.current = now;
        if (!foley(next.round.entry, 'action', next.round.action.index)) audioService.playMiniRushCue(direction.cue);
      }
      if (next.tag === 'play' && !voicedAction.current && direction.effort) {
        const effort = actionVoiceFor(next.round.entry, next.round.action.index);
        if (effort) {
          voicedAction.current = true;
          audioService.playMiniRushVoice(...effort);
        }
      }
    }
    });
  }

  const active = stage.tag === 'play' || stage.tag === 'ready' || stage.tag === 'feedback';
  const paused = active && stage.pausedAt !== undefined;
  const roundNumber = active ? stage.run.number : 0;
  const activeKey = active ? stage.round.entry.key : '';
  const pocketActive=Boolean(activeKey&&Object.hasOwn(POCKET_CAMPAIGNS,activeKey));
  const studying = stage.tag === 'study' || stage.tag === 'results' && stage.run.mode.kind !== 'practice' && quizCorrect === null;
  const selectedMusic = active ? musicFor(stage.round.entry, stage.run.mode.kind === 'rush' ? Math.floor((stage.run.number - 1) / RUSH_BLOCK) : undefined) : undefined;
  const musicTrack = selectedMusic?.type ?? (studying ? 'math'
      : stage.tag === 'results' ? stage.run.mode.kind === 'practice' ? 'poker_shop' : stage.run.completed ? 'victory' : 'game_over'
        : menu === 'story' ? 'map' : menu === 'practice' ? 'poker_shop' : TITLE_TRACK);
  const musicTheme = selectedMusic?.options.theme ?? 'high-school';
  const musicMode = selectedMusic?.options.mode;

  useEffect(() => {
    const options: BgmPlaybackOptions = audioService.getBgmMode() === 'STUDY' ? { theme: 'high-school' }
      : { theme: 'high-school', mode: audioService.getBgmMode() === 'OLD' ? 'OLD' : 'NEW' };
    sound(() => { music.current = audioService.acquireBgmScene(TITLE_TRACK, options, 25); });
    return () => { const scope = music.current; music.current = null; sound(() => scope?.()); };
  }, []);

  useEffect(() => {
    const saved = audioService.getBgmMode();
    if(pocketActive&&pocketMuted){audioService.stopMiniRushAudio();audioService.stopBGM();return;}
    sound(() => music.current?.update(musicTrack, { theme: musicTheme, mode: saved === 'STUDY' ? undefined : musicMode ?? (saved === 'OLD' ? 'OLD' : 'NEW') }));
  }, [musicTrack, musicTheme, musicMode, pocketMuted, pocketActive]);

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
      const current = stageRef.current;
      if (document.hidden && (current.tag === 'play' || current.tag === 'ready' || current.tag === 'feedback') && current.pausedAt === undefined) {
        show(pause(current, performance.now()));
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      mounted.current = false;
      document.removeEventListener('visibilitychange', onHide);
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

  function selectOriginal(index: number) {
    const current = stageRef.current;
    if (current.tag !== 'play' || current.round.entry.game.action || current.pausedAt !== undefined) return;
    const next = step(current, performance.now(), { index });
    show(next);
    if ((next.tag === 'play' || next.tag === 'feedback') && next.round.action !== current.round.action) {
      sound(() => audioService.playMiniRushCue('tap'));
    }
  }
  function steering(x: number, y: number) {
    const current = stageRef.current;
    if ('round' in current && current.round.entry.game.action) show(steer(current, performance.now(), x, y));
  }
  function keyAxes() {
    const keys = heldKeys.current;
    steering(Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')), Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp')));
  }
  const chargeOwner = useRef<{ source: string; round: number; since: number } | null>(null);
  function charge(edge: ReleaseEdge, source: string) {
    const current = stageRef.current;
    if (current.tag !== 'play' || current.pausedAt !== undefined || !cloudSpec(current.round.entry.game.action)) { chargeOwner.current = null; return; }
    const previous = chargeOwner.current;
    const same = previous?.round === current.run.number && previous.since === current.since;
    if (edge === 'press') {
      if (same && current.round.state[S.STOP] >= 0) return;
      chargeOwner.current = { source, round: current.run.number, since: current.since };
    } else {
      if (!same || source !== 'blur' && previous.source !== source) return;
      chargeOwner.current = null;
    }
    show(releaseEdge(current, performance.now(), edge));
  }
  function keyup(event: React.KeyboardEvent) {
    const current = stageRef.current;
    if ('round' in current && cloudSpec(current.round.entry.game.action) && ['z', ' '].includes(event.key.toLowerCase()) && chargeOwner.current) {
      event.preventDefault(); event.stopPropagation();
      charge('release', 'key:'+event.key.toLowerCase());
      return;
    }
    if (event.key.startsWith('Arrow')) { heldKeys.current.delete(event.key); keyAxes(); }
  }
  function keydown(event: React.KeyboardEvent) {
    const current = stageRef.current;
    if (current.tag !== 'play' && current.tag !== 'ready' && current.tag !== 'feedback') return;
    if (event.key === 'Escape') {
      event.preventDefault(); event.stopPropagation();
      if (!event.repeat) { heldKeys.current.clear(); show(pause(current, performance.now())); }
      return;
    }
    if ((current.tag !== 'play' && current.tag !== 'ready') || current.pausedAt !== undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    if (cloudSpec(current.round.entry.game.action)) {
      const key = event.key.toLowerCase();
      if (key === 'z' || key === ' ') {
        event.preventDefault(); event.stopPropagation(); if (!event.repeat) charge('press', 'key:'+key);
      }
      return;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault(); event.stopPropagation();
      if (!current.round.entry.game.action) {
        if (!event.repeat) input(event.key.slice(5).toLowerCase() as RushControl);
      } else if (!event.repeat || heldKeys.current.has(event.key)) { heldKeys.current.add(event.key); keyAxes(); }
      return;
    }
    if (!current.round.entry.game.action && current.tag === 'play') {
      const target = event.target instanceof HTMLElement ? event.target.closest('[data-asr-choice]') : null;
      if (target && (event.key === 'Enter' || event.key === ' ')) return;
      const index = CHOICE_KEYS.indexOf(event.key.toUpperCase());
      if (index >= 0) {
        event.preventDefault(); event.stopPropagation();
        if (!event.repeat) selectOriginal(index);
        return;
      }
    }
    const key = event.key.toLowerCase(), command = ['z', ' ', 'enter'].includes(key) ? 'a' : key === 'x' ? 'b' : undefined;
    if (command) { event.preventDefault(); event.stopPropagation(); if (!event.repeat) input(command); }
  }
  useEffect(() => {
    const release = () => { heldKeys.current.clear(); steering(0, 0); charge('cancel', 'blur'); };
    window.addEventListener('blur', release);
    return () => window.removeEventListener('blur', release);
  }, []);
  useGameplayGamepad('mini-rush', pad => {
    const before = padAxes.current, current = stageRef.current;
    if (!pad.active) { if (before.active) steering(0, 0); padAxes.current = { x: 0, y: 0, ignore: before.ignore || before.active, active: false }; return; }
    if (current.tag !== 'play' && current.tag !== 'ready' && current.tag !== 'feedback') return;
    if (pad.pressed[PAD.MENU]) { heldKeys.current.clear(); show(pause(current, performance.now())); return; }
    if (current.tag !== 'play' || current.pausedAt !== undefined) {
      if (current.tag === 'ready' && current.pausedAt === undefined) {
        if (pad.pressed[PAD.A]) input('a'); else if (pad.pressed[PAD.B]) input('b');
      }
      before.ignore = Math.hypot(pad.x, pad.y) > .1; before.active = true; before.x = pad.x; before.y = pad.y; return;
    }
    if (Math.hypot(pad.x, pad.y) < .1) before.ignore = false;
    if (!before.ignore && (!before.active || Math.abs(pad.x - before.x) > .01 || Math.abs(pad.y - before.y) > .01)) {
      if (current.round.entry.game.action) steering(pad.x, pad.y);
      else {
        const direction = stickDirection(pad.x, pad.y);
        if (direction && direction !== stickDirection(before.x, before.y)) input(direction);
      }
    }
    before.x = pad.x; before.y = pad.y; before.active = true;
    if (pad.pressed[PAD.A]) input('a'); else if (pad.pressed[PAD.B]) input('b');
  });

  const game = active ? stage.round.entry.game : undefined;
  const theme = active ? THEMES[stage.round.entry.chapter] : null;
  const cast = active ? castFor(stage.round.entry) : null;
  const isBoss = Boolean(game?.boss);
  const category = active ? rushCategory(stage.round.entry) : undefined;
  const categoryName = category === 'observation' ? l('見抜く', 'OBSERVE', 'みぬく')
    : category === 'memory' ? l('覚える', 'REMEMBER', 'おぼえる')
    : category === 'timing' ? l('待つ', 'TIME IT', 'まつ')
    : category === 'planning' ? l('組み立てる', 'PLAN', 'くみたてる')
    : l('動く', 'MOVE', 'うごく');
  const isStoryResult = stage.tag === 'results' && stage.run.mode.kind === 'story';
  const resultChapter = isStoryResult && stage.run.mode.kind === 'story' ? stage.run.mode.chapter : null;
  const resultTheme = resultChapter === null ? null : THEMES[resultChapter];
  const phaseElapsed = active ? Math.max(0, stage.now - stage.since) : 0;
  const elapsed = active ? stage.tag === 'play' ? playElapsed(stage) : stage.tag === 'feedback' ? stage.resolvedAt ?? 0 : 0 : 0;
  const remaining = active ? remainingTime(stage) : 0;
  const backdrop = theme?.art ?? resultTheme?.art ?? (stage.tag === 'lobby' && menu === 'home' ? TITLE_ART : HALL);
  const skin = { '--asr-accent': isBoss ? '#ffb4b7' : theme?.color ?? '#ffdc68', '--asr-backdrop': `url("${assetUrl(backdrop)}")` } as React.CSSProperties;

  return (
    <main className="asr-root" data-asr-screen={stage.tag} data-asr-mode={'run' in stage ? stage.run.mode.kind : undefined}
      data-gamepad-live={active && !paused ? 'mini-rush' : undefined} ref={rootRef} tabIndex={-1} style={skin} onKeyDown={keydown} onKeyUp={keyup} onBlur={event=>{if (!event.currentTarget.contains(event.relatedTarget)) charge('cancel','blur');}}
      data-gamepad-navigation-root={studying ? undefined : true} data-gamepad-initial-scope={`mini-rush-${stage.tag}-${paused}-${menu}-${activeKey}`}
      data-pocket-active={pocketActive ? activeKey : undefined} data-pocket-edition={edition?.base.key} data-pocket-stage={edition?edition.level+1:undefined}
      aria-label={title} lang={languageMode === 'ENGLISH' ? 'en' : 'ja'}>
      {stage.tag === 'lobby' && <div className="asr-lobby">
        <header className="asr-top">
          <button type="button" className="asr-quiet" data-gamepad-back onClick={menu !== 'home' ? () => setMenu('home') : onBack}>
            ← {menu !== 'home' ? l('タイトルへ', 'Title', 'タイトルへ') : l('ゲーム一覧', 'Games', 'ゲームいちらん')}
          </button>
          <span className="asr-best"><Sprite name="coin" />{l('最高', 'BEST', 'さいこう')} <b>{best}</b></span>
        </header>
        {menu !== 'home' ? <ChapterMenu view={menu} chapter={chapter} setChapter={setChapter}
          scores={scores} discovered={discovered} pocketProgress={pocketProgress} onPocketLaunch={startEdition} launch={launch} l={l} mode={languageMode} genre={genre} setGenre={setGenre} /> : <section className="asr-title-card">
          <div className="asr-title-art" aria-hidden="true">
            <img className="asr-title-key-art" src={assetUrl(TITLE_ART)} alt="" fetchPriority="high" />
          </div>
          <div className="asr-title-copy">
            <div className="asr-title-kicker"><img src={assetUrl(TITLE_ICON)} alt="" /><small>LEARNING ROGUE / ARCADE</small></div>
            <h1>{title}</h1>
            <p>{l('跳んだ次は、覚える。その次は、見破る。数秒ごとに別の勝ち方が待っている！',
              'Jump, then remember, then spot what changed. Every few seconds, a new way to win.',
              'とんだ つぎは、おぼえる。そのつぎは、みぬく。すうびょうごとに べつの あそび！')}</p>
            <div className="asr-menu">
              <button type="button" className="asr-primary" data-gamepad-initial-choice onClick={() => launch({ kind: 'rush' })}>
                {l('ミックスラッシュ', 'Mix Rush', 'ミックスラッシュ')} <small>{l('勝ち方が変わる・8本ごとにボス！', 'Switch it up. Boss every 8!', 'かちかたが かわる・8ほんごとに ボス！')}</small>
              </button>
              <button type="button" className="asr-secondary" onClick={openStory}>{l('ストーリー', 'Story', 'ストーリー')}</button>
              <button type="button" className="asr-secondary" onClick={() => { setChapter(0); setGenre(''); setMenu('practice'); }}>{l('お題図鑑', 'Game Library', 'おだいずかん')}</button>
            </div>
          </div>
          <div className="asr-marquee" aria-hidden="true">{MARQUEE.map(art => <Sprite key={art} name={art} />)}</div>
        </section>}
      </div>}

      {active && game && <>
        <header className="asr-top" inert={paused}>
          <div className="asr-hud">
            <span>{stage.run.mode.kind === 'practice' ? stage.run.mode.endless ? `∞ ${stage.run.wins} · ${Math.floor(((stage.run.elapsed??0)+(stage.tag==='play'?phaseElapsed:0))/1000)}s` : l('練習', 'PRACTICE', 'れんしゅう') : `ROUND ${String(stage.run.number).padStart(2, '0')}${stage.run.mode.kind === 'story' ? ` / ${CHAPTER_ROUNDS}` : ''}`}</span>
            {stage.run.mode.kind !== 'practice' && <span className="asr-lives"
              aria-label={`${l('残りライフ', 'Lives left', 'のこりライフ')} ${MAX_MISSES - stage.run.misses}`}>
              {Array.from({ length: MAX_MISSES }, (_, i) => <i key={i} data-lost={i >= MAX_MISSES - stage.run.misses} aria-hidden="true">♥</i>)}
            </span>}
          </div>
          <div className="asr-hud">
            <span>{stage.run.score} <small>PTS</small></span>
            <button type="button" className="asr-quiet" data-gamepad-back
              data-gamepad-initial-choice={stage.tag !== 'play' && !paused || undefined}
              aria-label={pocketActive ? l('メニュー・一時停止','Menu · Pause','メニュー・いちじていし') : l('一時停止', 'Pause', 'いちじていし')} onClick={() => show(pause(stageRef.current, performance.now()))}>{pocketActive?'MENU':'Ⅱ'}</button>
          </div>
        </header>
        <section className="asr-cabinet" data-asr-phase={stage.tag} data-asr-paused={paused || undefined}
          data-asr-outcome={stage.outcome} data-asr-category={category} data-asr-presentation={game.action ? 'action' : 'decision'} aria-label={isBoss && theme ? l(...theme.boss) : gameText(languageMode, game.title)} inert={paused}>
          <div className="asr-cabinet-top">
            <span><Sprite name={isBoss ? 'shield' : category === 'memory' ? 'books' : game.action?.item ?? game.icon} />{isBoss && theme ? l(...theme.boss) : gameText(languageMode, game.title)}</span>
            {!isBoss && <span className="asr-category-chip" aria-label={l('判断の種類', 'Challenge type', 'あそびのしゅるい')}>{categoryName}</span>}
            {cast && <div className="asr-cast-credit" data-actor={cast.id}>
              <RushPortrait id={cast.id} /><span>{l(...cast.name)}</span>
            </div>}
          </div>
          <div className="asr-phase-label">
            {stage.tag === 'ready' ? l('出番！', 'You’re up!', 'でばん！')
              : l(...GENRES[game.genre])}
            {!isBoss && stage.run.mode.kind !== 'practice' && ` · LV ${difficulty(stage.run) + 1}`}
          </div>
          <div className="asr-block-progress" aria-hidden="true">{Array.from({ length: RUSH_BLOCK }, (_, i) => <i key={i} data-done={i < (stage.run.number - 1) % RUSH_BLOCK} data-current={i === (stage.run.number - 1) % RUSH_BLOCK}>{i === RUSH_BLOCK - 1 ? '◆' : '●'}</i>)}</div>
          {stage.tag === 'play' && <div className="asr-time" data-urgent={remaining <= 2000}>
            <meter aria-label={l('残り時間', 'Time remaining', 'のこりじかん')} min={0} max={stage.round.duration / stage.round.speed} value={remaining} />
            <b aria-hidden="true">{(Math.ceil(remaining / 100) / 10).toFixed(1)}</b>
          </div>}
          {stage.tag === 'feedback' && <div className="asr-verdict" role="status" data-outcome={stage.outcome}>
            <Sprite name={stage.outcome === 'clear' ? 'bell' : 'hourglass'} />
            <h2>{stage.outcome === 'clear' ? l('クリア！', 'Clear!', 'クリア！')
              : stage.outcome === 'time' ? l('時間切れ！', 'Time’s up!', 'じかんぎれ！') : l('ミス！', 'Miss!', 'ミス！')}</h2>
            {stage.outcome === 'clear' && <b>+{stage.points} PTS {stage.run.streak > 1 && `· ${stage.run.streak} COMBO`}</b>}
            {stage.recovered && <span className="asr-life-recovered">♥ +1</span>}
          </div>}
          {edition && <small aria-label={l('ステージ','Stage','ステージ')}>{edition.level+1} / {POCKET_CAMPAIGNS[edition.base.key].stages.length} · {gameText(languageMode, POCKET_CAMPAIGNS[edition.base.key].stages[edition.level].title)}</small>}
          <h2>{gameText(languageMode, game.cue)}</h2>
          {edition&&stage.tag==='play'&&POCKET_CAMPAIGNS[edition.base.key].stages[edition.level].hint&&<div className="asr-edition-hint">
           <button type="button" className="asr-quiet" aria-expanded={editionHint} onClick={()=>setEditionHint(v=>!v)}>{l('ヒント','Hint','ヒント')}</button>
           {editionHint&&<span role="status">{gameText(languageMode,POCKET_CAMPAIGNS[edition.base.key].stages[edition.level].hint!(stage.round.state).text)}</span>}
          </div>}
          {game.action ? <ActionBoard routeEnabled={stage.tag==='play'&&!paused} onTraceSubmit={points=>show(submitRocketTrace(stageRef.current,performance.now(),points))} onRouteDrop={(piece,slot)=>show(dropNotebookRoute(stageRef.current,performance.now(),piece,slot))} key={`${roundNumber}-${activeKey}`} entry={stage.round.entry} state={stage.round.state}
            onCombatAspect={aspect=>{const current=stageRef.current;if(!('round' in current)||Math.abs((current.round.state[S.COMBAT_ASPECT]||0)-aspect)<.01)return;const state=[...current.round.state];state[S.COMBAT_ASPECT]=aspect;const next={...current,round:{...current.round,state}};stageRef.current=next;setStage(next);}}
            elapsed={stage.tag === 'feedback' ? stage.resolvedAt ?? 0 : elapsed}
            action={stage.round.action} outcome={stage.outcome} feedbackElapsed={stage.tag === 'feedback' ? phaseElapsed : 0} mode={languageMode} />
            : stage.tag === 'ready' ? null : <OriginalBoard key={`${roundNumber}-${activeKey}`}
              entry={stage.round.entry} state={stage.round.state} elapsed={elapsed} mode={languageMode}
              select={selectOriginal} action={stage.round.action} outcome={stage.outcome}
              pocket={pocketActive} cursor={stage.round.cursor ?? 0} feedbackElapsed={stage.tag === 'feedback' ? phaseElapsed : 0} />}
          {(pocketActive || game.action?.notebookRoute || game.action?.rocketTrace) ? null : cloudSpec(game.action) ? <CloudReleaseControl key={`cloud-${roundNumber}-${activeKey}`} mode={languageMode}
            enabled={stage.tag==='play'&&!paused} held={stage.round.state[S.STOP]>=0} onEdge={charge}/> :
          <VirtualControls key={`controls-${roundNumber}-${activeKey}`} entry={stage.round.entry} state={stage.round.state}
            elapsed={elapsed} mode={languageMode} cursor={stage.round.cursor ?? 0} canUndo={!!stage.round.history?.length}
            enabled={(stage.tag === 'play' || stage.tag === 'ready') && !paused} onControl={input} onSteer={steering} />}
          {pocketActive ? stage.tag==='ready'&&<div className="asr-pocket-ready" role="status">{l('スタート！','READY','スタート！')}</div> : <RoundBroadcast stage={stage} mode={languageMode} />}
        </section>
        {paused && <div className="asr-pause" role="dialog" aria-modal="true" aria-label={l('一時停止', 'Paused', 'いちじていし')} data-gamepad-modal>
          <section>
            <h2>{l('一時停止', 'Paused', 'いちじていし')}</h2>
            <p>{gameText(languageMode, stage.round.entry.game.cue)}</p>
            {pocketActive?<small>{l('画面のボタンを直接タップ。キーボードは矢印とZ/X。','Tap the play controls directly. Keyboard: arrows and Z/X.','がめんを タップ。やじるしと Z/Xも つかえます。')}</small>:<small>{l('スティックで移動・選択、Aで操作、Bで補助。矢印キーとZ・Xにも対応。', 'Move or choose with the stick, act with A, use B for the second action. Keyboard: arrows + Z / X.', 'スティックで いどう・せんたく、Aでそうさ、Bでほじょ。やじるしキーとZ・Xもつかえる。')}</small>}
            {pocketActive&&<button type="button" className="asr-secondary" aria-pressed={pocketMuted} onClick={()=>setPocketMuted(v=>!v)}>{pocketMuted?l('消音中','Sound off','おと なし'):l('音あり','Sound on','おと あり')}</button>}
            <button type="button" className="asr-primary" data-asr-resume data-gamepad-initial-choice
              onClick={() => show(pause(stageRef.current, performance.now()))}>{l('続ける', 'Resume', 'つづける')}</button>
            <button type="button" className="asr-secondary" onClick={() => show({ tag: 'lobby' })}>
              {menu === 'story' ? l('章一覧へ', 'Chapter list', 'しょういちらんへ')
                : menu === 'practice' ? l('お題図鑑へ', 'Game library', 'おだいずかんへ') : l('タイトルへ', 'Title', 'タイトルへ')}
            </button>
          </section>
        </div>}
      </>}

      {studying && (stage.tag === 'results' || stage.tag === 'study') && <div className="asr-quiz" data-asr-quiz>
        <MiniGameProblemChallenge key={`${stage.tag}-${quizOffset.current}`} mode={problemMode} modePool={problemModePool} answerMode={answerMode}
          assignment={assignment} languageMode={languageMode} problemOffset={quizOffset.current}
          rewardHint={stage.tag === 'study' ? l('ひと息ついて3問！ 次はスピードアップ', 'Three questions, then the next gear!', 'ひといきついて3もん！ つぎはスピードアップ') : stage.run.completed
            ? l('章クリア！ 3問にチャレンジ', 'Chapter cleared! Try three questions.', 'しょうクリア！ 3もんに チャレンジ')
            : l('ゲームオーバー。最後に3問！', 'Game over. Three final questions!', 'ゲームオーバー。さいごに 3もん！')}
          onAnswerResult={onAnswerResult} onComplete={correct => {
            if (!mounted.current) return;
            quizOffset.current += 3;
            sound(() => audioService.stopMiniRushVoice());
            setLearning(previous => ({ correct: previous.correct + correct, answered: previous.answered + 3 }));
            if (stageRef.current.tag === 'study') { setQuizCorrect(null); show(resumeAfterStudy(stageRef.current, performance.now())); }
            else setQuizCorrect(correct);
          }} />
      </div>}
      {stage.tag === 'results' && edition && <section className="asr-results" data-pocket-results>
        <div className="asr-results-summary"><Sprite name={stage.run.wins?'gem':'hourglass'}/>
        <h1>{stage.run.wins ? edition.level+1===POCKET_CAMPAIGNS[edition.base.key].stages.length ? l('完全クリア！','Campaign complete!','かんぜん クリア！') : l('ステージクリア！','Stage cleared!','ステージ クリア！') : l('ステージ失敗','Stage failed','ステージ しっぱい')}</h1>
        <p>{gameText(languageMode,POCKET_CAMPAIGNS[edition.base.key].stages[edition.level].title)} · {edition.level+1} / {POCKET_CAMPAIGNS[edition.base.key].stages.length}</p>
        <p>{gameText(languageMode,POCKET_CAMPAIGNS[edition.base.key].stages[edition.level].summary)}</p>
        <strong>{edition.total+stage.run.score} <small>PTS</small></strong></div>
        <div className="asr-menu">
          {stage.run.wins&&edition.level+1<POCKET_CAMPAIGNS[edition.base.key].stages.length && <button type="button" className="asr-primary" data-gamepad-initial-choice onClick={()=>startEdition(edition.base,edition.level+1,edition.total+stage.run.score)}>{l('次のステージ','Next stage','つぎの ステージ')}</button>}
          {!stage.run.wins && <button type="button" className="asr-primary" data-gamepad-initial-choice onClick={()=>startEdition(edition.base,edition.level,edition.total)}>{l('このステージを再挑戦','Retry this stage','この ステージを もういちど')}</button>}
          <button type="button" className="asr-secondary" onClick={()=>startEdition(edition.base)}>{l('最初から','Restart campaign','さいしょから')}</button>
          <button type="button" className="asr-secondary" data-gamepad-back onClick={()=>{editionRef.current=null;setEdition(null);show({tag:'lobby'});}}>{l('図鑑へ戻る','Return to library','ずかんへ もどる')}</button>
        </div></section>}
      {stage.tag === 'results' && !studying && !edition && <section className="asr-results"><div className="asr-results-summary">
        <Sprite name={stage.run.wins ? 'gem' : 'hourglass'} />
        <h1>{resultTheme ? stage.run.completed ? l('章クリア！', 'Chapter clear!', 'しょうクリア！')
          : l('ゲームオーバー', 'Game over', 'ゲームオーバー')
          : stage.run.mode.kind === 'rush' ? l('ゲームオーバー', 'Game over', 'ゲームオーバー') : l('今回の記録', 'Your result', 'こんかいの きろく')}</h1>
        {resultTheme && <p>{stage.run.completed ? l(...resultTheme.clear)
          : l('3回ミスする前にボスまでたどり着き、章の最後のお題をクリアしよう。', 'Reach the boss before three misses and clear the chapter’s final challenge.', '3かい ミスする まえに ボスへ すすみ、しょうの さいごの おだいを クリアしよう。')}</p>}
        {learning.answered > 0 && <p className="asr-quiz-score">{l(`問題は${learning.answered}問中${learning.correct}問正解`, `${learning.correct} of ${learning.answered} questions correct`, `もんだいは ${learning.answered}もんちゅう ${learning.correct}もん せいかい`)}</p>}
        <strong>{stage.run.score} <small>PTS</small></strong>
        <dl>
          <div><dt>{l('クリア数', 'Cleared', 'クリアすう')}</dt><dd>{stage.run.wins}</dd></div>
          <div><dt>{l('最高連続', 'Best streak', 'さいこうれんぞく')}</dt><dd>{stage.run.bestStreak}</dd></div>
          {stage.run.mode.kind === 'rush' && <div><dt>{l('ボス撃破', 'Bosses cleared', 'ボスげきは')}</dt><dd>{stage.run.bosses}</dd></div>}
          {stage.run.mode.kind === 'rush' && <div><dt>{l('自己ベスト', 'Personal best', 'じこベスト')}</dt><dd>{best}</dd></div>}
        </dl>
        </div><div className="asr-menu">
          {resultChapter !== null && stage.run.completed && resultChapter + 1 < THEMES.length
            ? <button type="button" className="asr-primary" data-gamepad-initial-choice onClick={() => { setChapter(resultChapter + 1); show({ tag: 'lobby' }); }}>
              {l('次の章へ', 'Next chapter', 'つぎの しょうへ')}
            </button>
            : <button type="button" className="asr-primary" data-gamepad-initial-choice onClick={() => launch(stage.run.mode)}>
              {l('もう一度', 'Play again', 'もういちど')}
            </button>}
          <button type="button" className="asr-secondary" data-gamepad-back onClick={() => show({ tag: 'lobby' })}>
            {stage.run.mode.kind === 'practice' ? l('お題を選ぶ', 'Choose a game', 'おだいを えらぶ')
              : stage.run.mode.kind === 'story' ? l('章一覧へ', 'Chapter list', 'しょういちらんへ') : l('タイトルへ', 'Title', 'タイトルへ')}
          </button>
        </div>
      </section>}
    </main>
  );
}
