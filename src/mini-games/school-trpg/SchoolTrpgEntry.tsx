import { useRecentMiniGameGameplay } from '../../components/recentMiniGameLaunch';
import React, { lazy, useCallback, useEffect, useRef, useState } from 'react';
import { audioService } from '../../services/audioService';
import type { MiniGameComponentProps } from '../../components/MiniGameRouter';
import { loadSchoolTrpgCampaign } from './schoolTrpgSave';
import FrontierTitleScreen from './FrontierTitleScreen';
import { useFrontierSoundtrack, type FrontierBgmScene } from './frontierSoundtrack';
import { useBattleSound } from './adventure/BattleEffects';
import { useFrontierHeroBattleVoice } from './adventure/battleHeroVoice';
import { heroVoiceFor, unlockFrontierHeroVoice } from './adventure/frontierHeroVoice';
import { battleTiming, finalBattleFrame, type BattleCue, type BattleEvent } from './adventure/battleFeedback';
import Creator from './adventure/Creator';
import AdventurePlay from './adventure/Play';
import OneBlock from './adventure/OneBlock';
import { loadOneBlock, saveOneBlock, startOneBlock, type OneBlock as Island, type IslandSave } from './adventure/oneBlockState';
import { adventureTransition } from './adventure/engine';
import { deleteAdventure, loadAdventures, saveAdventure, type SaveResult } from './adventure/save';
import { startAdventure, type Action, type Adventure, type Character } from './adventure/state';
import { copyFor } from './adventure/ui';
import { FrontierGraphicsProvider } from './adventure/graphicsQuality';
import './adventure/adventure.css';
import './adventure/frontierLayout.css';
import './adventure/cityField.css';
import './adventure/cityInterior.css';
import './adventure/regionExpedition.css';
import './adventure/communityCoop.css';
import './adventure/publicWorks.css';
import './adventure/workshopCatalog.css';
import './adventure/townPlaza.css';
import './adventure/frontierCombat.css';
import './adventure/frontierParameters.css';
import './adventure/frontierHeroVoice.css';
import './adventure/oneBlockVoice.css';

const LegacyCampaign = lazy(() => import('./SchoolTrpgGame'));

export default function SchoolTrpgEntry(props: MiniGameComponentProps) {
  return <FrontierGraphicsProvider><FrontierEntryContent {...props}/></FrontierGraphicsProvider>;
}

function FrontierEntryContent(props: MiniGameComponentProps) {
  const {
    languageMode = 'JAPANESE',
    onBack,
    problemMode,
    problemModePool,
    answerMode,
    assignment,
    onAnswerResult,
  } = props;
  const t = copyFor(languageMode);
  const [mode, setMode] = useState<'title' | 'create' | 'play' | 'story' | 'oneBlock'>('title');
  const [slots, setSlots] = useState(loadAdventures);
  const [createKind, setCreateKind] = useState<'adventure' | 'oneBlock'>('adventure');
  const [island, setIsland] = useState<Island | null>(loadOneBlock);
  const [islandSave, setIslandSave] = useState<IslandSave>('saved');
  const [campaign, setCampaign] = useState<Adventure | null>(null);
  const [adventureMusic, setAdventureMusic] = useState<FrontierBgmScene>('town');
  const [storyMusic, setStoryMusic] = useState<FrontierBgmScene>('storyTitle');
  useRecentMiniGameGameplay((mode === 'play' && Boolean(campaign)) || (mode === 'oneBlock' && Boolean(island)));
  const [battleCue, setBattleCue] = useState<BattleCue | null>(null);
  const [saveResult, setSaveResult] = useState<SaveResult>('saved');
  const current = useRef<Adventure | null>(null);
  const actingUntil = useRef(0);
  const savedRevision = useRef<number | null>(null);
  const [hasStory, setHasStory] = useState(() => Boolean(loadSchoolTrpgCampaign()));

  useFrontierSoundtrack(mode === 'play' || mode === 'oneBlock' ? adventureMusic : mode === 'story' ? storyMusic : 'title');
  useBattleSound(battleCue);
  const unlockBattleVoice=useFrontierHeroBattleVoice(mode==='play'?campaign:null,battleCue);
  useEffect(() => {
    if (!battleCue) return;
    const timer = window.setTimeout(() => setBattleCue(null), battleCue.duration);
    return () => window.clearTimeout(timer);
  }, [battleCue]);

  const persist = useCallback((next: Adventure) => {
    const result = saveAdventure(next, savedRevision.current);
    if (result === 'saved') savedRevision.current = next.revision;
    setSaveResult(result);
  }, []);

  const send = useCallback(
    (action: Action) => {
      const prior = current.current;
      if (!prior || actingUntil.current > performance.now()) return false;
      const events: BattleEvent[] = [];
      const next = adventureTransition(prior, action, events);
      if (next === prior) return false;
      current.current = next;
      persist(next);
      setCampaign(next);
      const timing = battleTiming(events);
      actingUntil.current = timing.alliesAct ? performance.now() + timing.duration : 0;
      setBattleCue(events.length ? {
        revision: next.revision,
        events,
        ...timing,
        ending: prior.delve?.encounter && !next.delve?.encounter
          ? finalBattleFrame(prior, events) : undefined,
      } : null);
      if (events.length || action.type === 'trail-freight-step') return true;
      const top = next.journal[0];
      if (action.type === 'auto-combat') {
        if (!next.delve?.encounter)
          audioService.playSound(top?.tone === 'risk' ? 'wrong' : 'correct');
      } else if (action.type === 'bypass-encounter' || action.type === 'combat' || top?.check) {
        audioService.playSound(
          top?.tone === 'risk' ? 'wrong' : top?.tone === 'good' ? 'correct' : 'select',
        );
      } else if (action.type !== 'move') audioService.playSound('select');
      return true;
    },
    [persist],
  );

  function goToTitle() {
    current.current = null;
    actingUntil.current = 0;
    setCampaign(null);
    setBattleCue(null);
    setSlots(loadAdventures());
    setIsland(loadOneBlock());
    setIslandSave('saved');
    setHasStory(Boolean(loadSchoolTrpgCampaign()));
    setMode('title');
  }
  function open(slot: Adventure, saved: boolean) {
    if (heroVoiceFor(slot.character).enabled && audioService.canPlayConversationVoice()) unlockFrontierHeroVoice();
    current.current = slot;
    setCampaign(slot);
    setAdventureMusic(slot.fallenAt !== null
      ? slot.delve ? 'resultDelve' : 'resultTown'
      : slot.delve?.encounter ? 'battle' : slot.delve ? 'delve' : 'town');
    savedRevision.current = saved ? slot.revision : null;
    if (saved) setSaveResult('saved');
    else persist(slot);
    audioService.playSound('select');
    setMode('play');
  }
  function begin(character: Character,homestead=true) {
    const id =
      globalThis.crypto?.randomUUID?.() ??
      Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    if (createKind === 'oneBlock') {
      const fresh = startOneBlock(character, id);
      if (fresh) {
        setIslandSave(saveOneBlock(fresh, null));
        setIsland(fresh);
        setAdventureMusic('town');
        setMode('oneBlock');
        audioService.playSound('select');
      }
      return;
    }
    const slot = startAdventure(character, id, homestead?'homestead':true);
    if (slot) open(slot, false);
  }

  if (mode === 'story') {
    return (
      <React.Suspense
        fallback={
          <div className="sa-app sa-loading">
            {t(['読み込み中…', 'Loading…', 'よみこみちゅう…'])}
          </div>
        }
      >
        <LegacyCampaign {...props} onBack={goToTitle} onMusicScene={setStoryMusic} />
      </React.Suspense>
    );
  }
  return (
    <div
      className={'sa-app' + (mode === 'play' ? ' sa-playing' : '')}
      data-frontier-screen={mode}
      data-adventure-screen
      data-mini-game-scope="school-adventure"
      data-gamepad-navigation-root
      onPointerDownCapture={mode==='play'?unlockBattleVoice:undefined}
      onKeyDownCapture={mode==='play'?unlockBattleVoice:undefined}
    >
      {mode === 'create' ? (
        <Creator t={t} onBack={goToTitle} onBegin={begin} allowHomestead={createKind==='adventure'}/>
      ) : mode === 'oneBlock' && island ? (
        <OneBlock initial={island} initialResult={islandSave} t={t} back={goToTitle}
          language={languageMode} mode={problemMode} modePool={problemModePool} answerMode={answerMode}
          assignment={assignment} onAnswerResult={onAnswerResult} onMusicScene={setAdventureMusic} />
      ) : mode === 'play' && campaign ? (
        <AdventurePlay
          state={campaign}
          battleCue={battleCue}
          onMusicScene={setAdventureMusic}
          send={send}
          t={t}
          language={languageMode}
          mode={problemMode}
          modePool={problemModePool}
          answerMode={answerMode}
          assignment={assignment}
          onAnswerResult={onAnswerResult}
          back={goToTitle}
          saveResult={saveResult}
          retrySave={() => {
            if (current.current) persist(current.current);
          }}
        />
      ) : (
        <FrontierTitleScreen
          t={t}
          slots={slots}
          hasStory={hasStory}
          back={onBack}
          create={() => {setCreateKind('adventure');setMode('create');}}
          island={island}
          oneBlock={() => {
            const latest = loadOneBlock();
            if (latest) {setIsland(latest);setIslandSave('saved');setAdventureMusic('town');setMode('oneBlock');}
            else {setCreateKind('oneBlock');setMode('create');}
          }}
          story={() => { setStoryMusic('storyTitle'); setMode('story'); }}
          resume={(slot) => open(slot, true)}
          remove={(id) => {
            if (!deleteAdventure(id)) return false;
            setSlots(loadAdventures());
            return true;
          }}
        />
      )}
    </div>
  );
}
