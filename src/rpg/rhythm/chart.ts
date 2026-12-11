import { RHYTHM_SONGS, type RhythmSong } from "./catalog.generated";
import {RHYTHM_PERFORMANCE} from './accents.generated';
import {legacyRhythmChart} from './legacyChart';
export const RHYTHM_CHART_VERSION = 2;
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function rhythmAccent(song:RhythmSong,index:number) {
  const profile=RHYTHM_PERFORMANCE[song.id], code=alphabet.indexOf(profile?.accents[index]||'C');
  return {lane:code&3,velocity:Math.round((.12+((code>>2)&7)*.07)*100)/100,layer:!!(code&32)};
}
export const rhythmPadVolume=(song:RhythmSong)=>.2+.12*(RHYTHM_PERFORMANCE[song.id]?.percussion||0);
export type RhythmDifficulty = "easy" | "normal" | "expert";
export type RhythmLength = "full" | "short";
export interface RhythmNote {
  time: number;
  lane: number;
  end?: number;
  velocity?: number;
}
export const rhythmSong = (id: string) => RHYTHM_SONGS.find((s) => s.id === id);
export const chartDuration = (song: RhythmSong, length: RhythmLength) =>
  length === "short" ? Math.min(90, song.duration) : song.duration;
const cache = new Map<string, RhythmNote[]>();
export function rhythmChart(
  song: RhythmSong,
  difficulty: RhythmDifficulty,
  length: RhythmLength,
  version = RHYTHM_CHART_VERSION,
): RhythmNote[] {
  if(version===1)return legacyRhythmChart(song,difficulty,length);
  const key = `${song.id}:${difficulty}:${length}`;
  const existing = cache.get(key);
  if (existing) return existing;
  const duration = chartDuration(song, length),
    beat = 60 / song.bpm,
    interval =
      beat * (difficulty === "easy" ? 2 : difficulty === "expert" ? 0.5 : 1),
    notes: RhythmNote[] = [],
    occupied = [0, 0, 0, 0];
  let onset = 0,
    index = 0;
  for (
    let grid = song.offset;
    grid < duration - 0.28;
    grid += interval, index++
  ) {
    if (grid < 0.6) continue;
    while (
      onset + 1 < song.onsets.length &&
      Math.abs(song.onsets[onset + 1] / 1000 - grid) <=
        Math.abs(song.onsets[onset] / 1000 - grid)
    )
      onset++;
    const audible = song.onsets[onset] / 1000,
      delta = Math.abs(audible - grid);
    if (!Number.isFinite(audible) || delta > Math.min(.18, interval*(difficulty==='expert'?.6:.42)) || audible < .6 || audible >= duration-.28) continue;
    const time=audible, accent=rhythmAccent(song,onset),lane=accent.lane;
    if (time <= occupied[lane] + 0.14) continue;
    const strong = (song.power[onset] || 0) > 55;
    const hold =
      difficulty !== "easy" &&
      lane === 2 && index % 16 == 8 &&
      time + beat * 2 < duration - 0.3;
    const target=time+beat*(difficulty==='expert'?2:1.5);
    const tail=hold?song.onsets.find(ms=>ms/1000>=target-.15&&ms/1000<=target+.15&&ms/1000<duration-.28):undefined;
    const end=tail?tail/1000:undefined;
    notes.push({ time, lane, velocity:accent.velocity, ...(end ? { end } : {}) });
    occupied[lane] = end || time;
    if (difficulty === "expert" && strong && accent.layer && index % 8 === 0) {
      const second = 2;
      if (time > occupied[second] + 0.14) {
        notes.push({ time, lane: second,velocity:accent.velocity*.7 });
        occupied[second] = time;
      }
    }
  }
  notes.sort((a, b) => a.time - b.time || a.lane - b.lane);
  if (cache.size >= 32) cache.delete(cache.keys().next().value!);
  cache.set(key, notes);
  return notes;
}
export type RhythmGrade = 1 | 2 | 3 | 4;
export function rhythmGrade(delta: number): RhythmGrade {
  const d = Math.abs(delta);
  return d <= 0.045 ? 1 : d <= 0.095 ? 2 : d <= 0.17 ? 3 : 4;
}
export const rhythmRank = (score: number) =>
  score >= 995000
    ? "SSS"
    : score >= 950000
      ? "S"
      : score >= 850000
        ? "A"
        : score >= 700000
          ? "B"
          : score >= 500000
            ? "C"
            : "D";
export const chartUnits = (notes: RhythmNote[]) =>
  notes.length + notes.filter((n) => n.end !== undefined).length;
