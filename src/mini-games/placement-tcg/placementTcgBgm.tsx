import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { audioService } from '../../services/audioService';

// A deck-edit theme is shared across the two editors, but the original NEW
// fallback / OLD / oscillator cues remain specific to their original screens.
const scenes = {
  TITLE: ['menu', '01-title'],
  TITLE_DECK: ['menu', '02-deck'],
  BATTLE: ['battle', '03-battle'],
  BOSS: ['boss', '04-boss'],
  REWARD: ['reward', '05-reward'],
  REWARD_DECK: ['reward', '02-deck'],
  VICTORY: ['victory', '06-victory'],
} as const;

type PlacementTcgBgmScene = keyof typeof scenes;
const HostedScene = createContext<((scene: PlacementTcgBgmScene) => void) | null>(null);

// This existing notification also fires after the global mode is set. React
// reads only the mode, so changes to SFX/volume do not restart a track.
const subscribeAudioSettings = (listener: () => void) => audioService.subscribeNativePocketAudioSettings(listener);
const getMode = () => audioService.getBgmMode();

function useScenePlayback(scene: PlacementTcgBgmScene | null, active: boolean) {
  const mode = useSyncExternalStore(subscribeAudioSettings, getMode, getMode);
  const lease = useRef<ReturnType<typeof audioService.acquireBgmScene> | null>(null);

  useEffect(() => () => {
    lease.current?.();
    lease.current = null;
  }, []);

  useEffect(() => {
    if (!active || mode !== 'NEW') {
      lease.current?.();
      lease.current = null;
      // OLD/OSCILLATOR keep the former unscoped path, including any local
      // Creator mix and selected menu music. A cover never overrode those.
      if (active && scene) void audioService.playBGM(scenes[scene][0]);
      return;
    }
    const [legacy, track] = scenes[scene ?? 'TITLE'];
    const options = { newModeAsset: `bgm-new/placement-tcg/ace/${track}.mp3` as const };
    if (lease.current) lease.current.update(legacy, options);
    else lease.current = audioService.acquireBgmScene(legacy, options, 30);
  }, [active, mode, scene]);
}

export function PlacementTcgBgmScope({ children }: PropsWithChildren) {
  const [scene, setScene] = useState<PlacementTcgBgmScene | null>(null);
  useScenePlayback(scene, true);
  return <HostedScene.Provider value={setScene}>{children}</HostedScene.Provider>;
}

export function usePlacementTcgBgm(scene: PlacementTcgBgmScene) {
  const setHostedScene = useContext(HostedScene);
  // Direct mounts use the same behavior without requiring the illustrated entry.
  useScenePlayback(scene, !setHostedScene);
  useEffect(() => {
    setHostedScene?.(scene);
  }, [setHostedScene, scene]);
}
