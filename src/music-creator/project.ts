import {buildMeterTimeline, MAX_METER_BARS, STEPS_PER_QUARTER, type MeterProject} from './meter';
import {noteMatches,noteOctaveValue} from './noteGrid';
import type {RecordingEffects} from './recordingEffects';
import type {Instrument} from './instrumentVoices';
export {INSTRUMENTS, type Instrument} from './instrumentVoices';

export const MAX_BARS = MAX_METER_BARS;
export const MAX_TRACKS = 12;
export const MAX_PROJECTS = 12;
export {PITCHES,PITCH_SOLFEGE,CHROMATIC_PITCH_ORDER,MIN_NOTE_LENGTH,MAX_NOTE_LENGTH,quantizeNoteLength} from './noteGrid';
export const DRUMS = ['Kick', 'Snare', 'Hi-hat', 'Clap'] as const;
export interface Clip { id: string; audio: Blob; start: number; duration: number; trimStart: number; trimEnd: number; }
export interface Note { step: number; pitch: number; length?: number; velocity?: number; octave?: number; }
export interface Track { id: string; name: string; instrument: Instrument; gain: number; pan: number; muted: boolean; solo: boolean; notes: Note[]; clips: Clip[]; effects?: RecordingEffects; }
export interface MusicProject extends MeterProject { id: string; name: string; bpm: number; tracks: Track[]; updatedAt: number; }
export const SCENES = [
  ['menu','タイトル','Title','タイトル'], ['map','マップ','Map','マップ'], ['battle','通常戦','Battle','ふつうの たたかい'],
  ['mid_boss','強敵戦','Elite battle','つよい てきとの たたかい'], ['boss','ボス戦','Boss battle','ボスせん'],
  ['final_boss','最終ボス戦','Final boss','さいごの ボスせん'], ['math','問題','Questions','もんだい'],
  ['event','イベント','Event','イベント'], ['rest','休憩','Rest','ひとやすみ'], ['shop','ショップ','Shop','ショップ'],
  ['reward','報酬','Rewards','ごほうび'], ['relic_select','レリック選択','Relic selection','レリックを えらぶ'],
  ['victory','勝利','Victory','しょうり'], ['game_over','ゲームオーバー','Game over','ゲームオーバー'],
] as const;
export type Scene = typeof SCENES[number][0];
export const isScene = (value: string): value is Scene => SCENES.some(([scene]) => scene === value);
export const stepSeconds = (bpm: number) => 15 / bpm;
export const newId = () => globalThis.crypto.randomUUID?.() ?? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
export const makeTrack = (instrument: Instrument, name: string): Track => ({
  id: newId(), instrument, name, gain: 0.75, pan: 0, muted: false, solo: false, notes: [], clips: [],
});
export const makeProject = (name: string, firstTrack: string): MusicProject => ({
  id: newId(), name, bpm: 110, bars: 4, tracks: [makeTrack('keys', firstTrack)], updatedAt: Date.now(),
});
export const toggleNote = (notes: Note[], step: number, pitch: number, length = 1, velocity = 1, octave = 0) =>
  notes.some(note => noteMatches(note,step,pitch,octave))
    ? notes.filter(note => !noteMatches(note,step,pitch,octave))
    : [...notes, {step, pitch, length, velocity, octave:noteOctaveValue(octave)}];
export const audibleTracks = (tracks: Track[]) => {
  const hasSolo = tracks.some(track => track.solo && !track.muted);
  return tracks.filter(track => !track.muted && (!hasSolo || track.solo));
};
export const hasMaterial = (project: MusicProject) => {
  const {totalSteps}=buildMeterTimeline(project);
  return audibleTracks(project.tracks).some(track =>
    track.gain > 0 && (track.notes.some(note => note.step < totalSteps) ||
      track.clips.some(clip => clip.start < totalSteps / STEPS_PER_QUARTER && clip.trimEnd > clip.trimStart)));
};
