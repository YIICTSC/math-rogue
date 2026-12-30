import { BilliardsAudio } from './billiardsAudio';
import { useEffect, useRef } from 'react';
import type { HomeGame } from './homeGames';
import { audioService } from '../../services/audioService';
import {
  gameAudioSnapshot,
  gameAudioEvents,
  GAME_SOUND_BANK,
  type GameAudioSnapshot,
  type HobbySound,
} from './gameAudio';
export default function useGameAudio(
  g: HomeGame | undefined,
  selfId: string,
  active: boolean,
  worldTime = 0,
) {
  const studio = useRef<BilliardsAudio | undefined>(undefined);
  useEffect(() => {
    if (g?.kind !== 'billiards') return;
    const bus = audioService.getHobbySfxBus();
    if (!bus || !bus.context.createStereoPanner) return;
    const mixer = new BilliardsAudio(bus.context, bus.output);
    studio.current = mixer;
    if (g.pool) mixer.update(g.pool, false);
    void mixer.load();
    const hide = () => {
      if (document.hidden) mixer.stop();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      mixer.dispose();
      studio.current = undefined;
    };
  }, [g?.kind, g?.key]);
  const pending = useRef(new Set<number>());
  const previous = useRef<GameAudioSnapshot>(undefined),
    last = useRef<Partial<Record<HobbySound, number>>>({});
  useEffect(() => {
    if (!g) {
      previous.current = undefined;
      return;
    }
    const now = gameAudioSnapshot(g, selfId),
      cues = gameAudioEvents(previous.current, now);
    previous.current = now;
    let mixed = false;
    if (g.kind === 'billiards' && g.pool && studio.current) {
      const state = audioService.getRhythmAudioState();
      let enabled = active && state.active && state.sfxVolume > 0 && !document.hidden;
      try {
        enabled = enabled && localStorage.getItem('gakuro-craft-sound') !== 'off';
      } catch {}
      mixed = studio.current.update(g.pool, enabled);
    }
    if (!active) return;
    const time = performance.now();
    for (const cue of cues) {
      if (mixed && (cue.startsWith('pool-') || cue === 'miss')) continue;
      if (
        time - (last.current[cue] ?? -Infinity) <
        (cue === 'dozer-shower'
          ? 1000
          : cue === 'dozer-gem'
            ? 500
            : cue === 'dozer-collect'
              ? 180
              : cue === 'pool-hit' || cue === 'pool-rail'
                ? 90
                : 60)
      )
        continue;
      last.current[cue] = time;
      if (cue === 'race-move' || cue === 'board-flip') {
        const timer = window.setTimeout(
          () => {
            pending.current.delete(timer);
            audioService.playHobbySound(cue);
          },
          cue === 'race-move' ? 220 : 90,
        );
        pending.current.add(timer);
      } else audioService.playHobbySound(cue);
    }
  }, [g, selfId, active, worldTime]);
  useEffect(() => {
    if (!active || !g) return;
    void audioService.preloadHobbySounds(GAME_SOUND_BANK[g.kind]);
    return () => {
      pending.current.forEach(clearTimeout);
      pending.current.clear();
      audioService.stopHobbySounds();
    };
  }, [g?.key, g?.kind, active]);
  useEffect(() => {
    if (!active) return;
    const unlock = () => audioService.init();
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, [active]);
  const signal = g?.party?.signal;
  useEffect(() => {
    if (!active || g?.phase !== 'playing' || g.kind !== 'reaction' || !signal) return;
    const timer = window.setTimeout(
      () => audioService.playHobbySound('signal'),
      Math.max(0, (signal.at - worldTime) * 1000),
    );
    return () => clearTimeout(timer);
  }, [g?.key, signal?.at, active]);
}
