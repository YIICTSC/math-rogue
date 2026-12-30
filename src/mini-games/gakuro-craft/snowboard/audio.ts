import { audioService } from '../../../services/audioService';
import { registerGameAudio, resumeGameAudio } from '../../../services/webAudioSession';
import type { Run } from './slope';
export function slopeAudio() {
  const ctx = new AudioContext(),
    bus = ctx.createGain();
  bus.connect(ctx.destination);
  const unregister = registerGameAudio(ctx, () => audioService.getRhythmAudioState().active);
  const resume = () => {
    void resumeGameAudio(ctx, true, () => audioService.getRhythmAudioState().active);
  };
  window.addEventListener('pointerdown', resume, true);
  window.addEventListener('keydown', resume, true);
  const load = async (url: URL) => ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
  const glide = ctx.createBufferSource(),
    level = ctx.createGain(),
    wind = ctx.createBufferSource(),
    air = ctx.createGain(),
    filter = ctx.createBiquadFilter();
  glide.loop = wind.loop = true;
  level.gain.value = air.gain.value = 0;
  glide.connect(level).connect(bus);
  wind.connect(filter).connect(air).connect(bus);
  let thud: AudioBuffer | undefined,
    landings = 0;
  load(new URL('./slide.mp3', import.meta.url))
    .then((buf) => {
      if (ctx.state === 'closed') return;
      glide.buffer = wind.buffer = buf;
      glide.start();
      wind.start(0, 1.25);
    })
    .catch(() => {});
  load(new URL('./land.mp3', import.meta.url))
    .then((buf) => (thud = buf))
    .catch(() => {});
  return {
    update(s: Run, playing: boolean) {
      const state = audioService.getRhythmAudioState(),
        t = ctx.currentTime;
      let allowed = state.active && playing && !document.hidden && !s.paused;
      try {
        if (localStorage.getItem('gakuro-craft-sound') === 'off') allowed = false;
      } catch {}
      bus.gain.setTargetAtTime(allowed ? state.sfxVolume : 0, t, 0.025);
      const v = s.v / 30;
      glide.playbackRate.setTargetAtTime(0.62 + v * 0.58, t, 0.08);
      level.gain.setTargetAtTime(s.air ? 0 : 0.38 * v + Math.abs(s.vx) * 0.017 + (s.brake ? 0.32 : 0), t, 0.04);
      filter.frequency.value = 650 + 1100 * v;
      wind.playbackRate.value = 0.66 + v * 0.16;
      air.gain.setTargetAtTime(v * (s.air ? 0.88 : 0.39), t, 0.08);
      if (s.landings > landings && thud && allowed) {
        const src = ctx.createBufferSource();
        src.buffer = thud;
        src.playbackRate.value = s.flash === 'WIPEOUT' ? 0.79 : 1.08;
        src.connect(bus);
        src.start();
      }
      landings = s.landings;
    },
    dispose() {
      unregister();
      window.removeEventListener('pointerdown', resume, true);
      window.removeEventListener('keydown', resume, true);
      void ctx.close();
    },
  };
}
