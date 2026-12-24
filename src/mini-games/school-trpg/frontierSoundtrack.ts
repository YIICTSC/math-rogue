import { useEffect, useRef, useSyncExternalStore } from 'react';
import { audioService } from '../../services/audioService';

// Each scene keeps the stock BGM type it used before the Frontier soundtrack.
// The last column marks the adventure's original scoped scenes (the old
// story campaign instead used unscoped BGM, including local Creator mixes).
const scenes = {
  title: ['menu', '01-title', true],
  town: ['map', '02-explore', true],
  delve: ['dungeon_library', '02-explore', true],
  battle: ['battle', '03-battle', true],
  townCamp: ['map', '04-camp', true],
  fieldCamp: ['dungeon_library', '04-camp', true],
  resultTown: ['map', '05-results', true],
  resultDelve: ['dungeon_library', '05-results', true],
  study: ['math', null, true],
  storyTitle: ['menu', '01-title', false],
  storyMap: ['map', '02-explore', false],
  storyEvent: ['event', '02-explore', false],
  storyBattle: ['battle', '03-battle', false],
  storyStudy: ['math', null, false],
  storyReward: ['reward', '05-results', false],
  storyResult: ['event', '05-results', false],
  storyVictory: ['victory', '05-results', false],
  storyDefeat: ['game_over', '05-results', false],
} as const;
export type FrontierBgmScene = keyof typeof scenes;

const subscribe = (onChange: () => void) => audioService.subscribeNativePocketAudioSettings(onChange);
const getMode = () => audioService.getBgmMode();

export function useFrontierSoundtrack(scene: FrontierBgmScene) {
  const [fallback, cue, legacyScoped] = scenes[scene];
  const mode = useSyncExternalStore(subscribe, getMode, getMode);
  const lease = useRef<ReturnType<typeof audioService.acquireBgmScene> | null>(null);

  useEffect(() => () => {
    lease.current?.();
    lease.current = null;
  }, []);

  useEffect(() => {
    const dedicated = mode === 'NEW' && cue;
    if (!legacyScoped && !dedicated) {
      lease.current?.();
      lease.current = null;
      void audioService.playBGM(fallback);
      return;
    }
    const options = dedicated ? { newModeAsset: `bgm-new/frontier/ace/${cue}.mp3` as const } : {};
    if (lease.current) lease.current.update(fallback, options);
    else lease.current = audioService.acquireBgmScene(fallback, options, 24);
  }, [fallback, cue, mode, legacyScoped]);
}
