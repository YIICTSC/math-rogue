import { useEffect, useRef, useSyncExternalStore } from 'react';
import { audioService, type BgmPlaybackOptions } from '../../services/audioService';

type KotobaContext = { entered: boolean; town: boolean; quiz: boolean };
type KotobaCue = '01-title' | '02-home' | '03-town' | '04-study';
type KotobaLegacyTrack = 'rest' | 'shop' | 'math';

// Keep the original scene/type mapping in every mode. Only NEW receives a
// dedicated asset; setup, conversation panels and closed dialogs are part of
// their surrounding scene, not new tracks of their own.
export function kotobaMusicFor({ entered, town, quiz }: KotobaContext, useNew: boolean): { type: KotobaLegacyTrack; options: BgmPlaybackOptions; cue: KotobaCue } {
  const type = quiz ? 'math' : town ? 'shop' : 'rest';
  const cue = quiz ? '04-study' : town ? '03-town' : entered ? '02-home' : '01-title';
  const options: BgmPlaybackOptions = useNew
    ? { theme: 'high-school', newModeAsset: `bgm-new/kotoba-life/ace/${cue}.mp3` }
    : { theme: 'high-school' };
  return { type, options, cue };
}

const subscribe = (change: () => void) => audioService.subscribeNativePocketAudioSettings(change);
const getMode = () => audioService.getBgmMode();

export function useKotobaMusic(context: KotobaContext) {
  const mode = useSyncExternalStore(subscribe, getMode, getMode);
  const {type, options} = kotobaMusicFor(context, mode === 'NEW');
  const scope = useRef<ReturnType<typeof audioService.acquireBgmScene> | null>(null);
  // The one lease retains the inherited music, even while moving between rooms.
  useEffect(() => {
    const owner = audioService.acquireBgmScene(type, options, 30);
    scope.current = owner;
    return () => { owner(); scope.current = null; };
  }, []);
  // In OLD and OSCILLATOR the title and the home both use 'rest'. The dependency
  // set deliberately does not include the NEW cue so that legacy playback
  // retains its identity and position across those same-track UI changes.
  useEffect(() => { scope.current?.update(type, options); }, [type, options.theme, options.newModeAsset]);
}
