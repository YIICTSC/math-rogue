import { audioService } from '../../services/audioService';

import type {Dungeons2HeroId} from './dungeons2Guests';
export type ChronicleVoiceHero = 'ronin' | 'akari' | 'ren' | Dungeons2HeroId;
export type ChronicleVoiceCue = 'attack' | 'spell' | 'finisher' | 'jump' | 'dash' | 'hurt' | 'swap' | 'victory';
const joinIds = {
  akariJoinRonin: 'ronin/join-akari-ronin', akariJoinAkari: 'akari/join-akari-akari',
  renJoinRen: 'ren/join-ren-ren', renJoinRonin: 'ronin/join-ren-ronin',
} as const;
export type ChronicleJoinCue = keyof typeof joinIds;

const techniques = {
  ronin: { spell: 'dawnSigil', finisher: 'dawnCleave' },
  akari: { spell: 'paperMoon', finisher: 'meridianBloom' },
  ren: { spell: 'hushVeil', finisher: 'echoLance' },
} as const;
const policy: Record<ChronicleVoiceCue, [priority: number, cooldown: number]> = {
  jump: [0, 3600], dash: [0, 2600], attack: [1, 1600], hurt: [2, 1500],
  swap: [2, 1100], spell: [3, 850], finisher: [4, 850], victory: [5, 1800],
};

// Vite indexes *actual* files at build time: no eager bytes, runtime manifest
// request, candidate 404, or unrelated speaker fallback, even in sparse builds.
export const chronicleVoiceFiles: ReadonlySet<string> = new Set(
  Object.keys(import.meta.glob('/public/sfx/rechronicle/*/*.ogg'))
    .map(path => path.slice('/public/sfx/rechronicle/'.length, -'.ogg'.length)),
);

export type ChronicleVoicePort = {
  random?: () => number; ready: () => boolean; now: () => number;
  speak: (id: string, dialogue: boolean) => Promise<boolean>; stop: () => void;
};

export function createChronicleVoicePlayer(files: ReadonlySet<string>, port: ChronicleVoicePort) {
  const last = new Map<string, number>();
  let active: { priority: number; id: string } | null = null;
  let lastRoutine = -Infinity;
  function hush() {
    if (!active) return;
    active = null;
    port.stop();
  }
  function start(id: string, priority: number, dialogue: boolean) {
    const turn = active = { priority, id };
    const done = () => { if (turn === active) active = null; };
    try { void port.speak(id, dialogue).then(done, done); } catch { done(); }
    return () => { if (active === turn) hush(); };
  }
  function action(hero: ChronicleVoiceHero, cue: ChronicleVoiceCue, techniqueId?: string) {
    const ability = cue === 'spell' || cue === 'finisher';
    const key = ability ? hero in techniques?techniques[hero as keyof typeof techniques][cue]:hero+'-'+cue : cue;
    if (!key || (ability && techniqueId !== undefined && key !== techniqueId)) return;
    const id = hero + '/' + key;
    if (!files.has(id) || !port.ready()) return;
    const [priority, cooldown] = policy[cue];
    const now = port.now();
    if (active && active.priority >= priority) return;
    if (now - (last.get(id) ?? -Infinity) < cooldown || (priority <= 1 && now - lastRoutine < 850)) return;
    if ((cue === 'jump' || cue === 'attack') && (port.random ?? Math.random)() >= (cue === 'jump' ? .2 : .3)) return;
    hush();
    last.set(id, now);
    if (priority <= 1) lastRoutine = now;
    start(id, priority, false);
  }
  function join(cue: ChronicleJoinCue) {
    hush();
    const id = joinIds[cue];
    if (!id || !files.has(id) || !port.ready()) return () => {};
    return start(id, 10, true);
  }
  function stop() { hush(); last.clear(); lastRoutine = -Infinity; }
  return { action, join, stop };
}

const player = createChronicleVoicePlayer(chronicleVoiceFiles, {
  ready: () => typeof window !== 'undefined' && audioService.canPlayConversationVoice(),
  now: () => performance.now(),
  speak: (id, dialogue) => audioService.playReChronicleVoiceFile(id, dialogue),
  stop: () => audioService.stopReChronicleVoice(),
});
export const playChronicleVoice = player.action;
export const playChronicleJoinVoice = player.join;
export const stopChronicleVoice = player.stop;
