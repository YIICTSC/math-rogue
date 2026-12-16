import {noteOctaveValue} from './noteGrid';
import {loadRecordedSample,playRecordedSample,recordedVoice} from './recordedSamplePlayer';
import {drumPitchCount} from './recordedDrums';
import {editorNoteMidi,isDrumInstrument,renderBuiltInVoice} from './instrumentVoices';
import {audibleTracks, stepSeconds, type MusicProject, type Note, type Track} from './project';
import {buildMeterTimeline} from './meter';
import {connectRecordingEffects, hasRecordingEffects} from './recordingEffects';

const SAMPLE_RATE = 32000;
// Stereo PCM alone uses 8 bytes per frame; the render, crop, and WAV can
// temporarily coexist. Bound both running time and the largest allocation.
const MAX_OFFLINE_SECONDS=300, MAX_OFFLINE_FRAMES=9_600_000;
export const maxStudioOfflineRenderSeconds=(sampleRate=SAMPLE_RATE)=>
  Math.min(MAX_OFFLINE_SECONDS,MAX_OFFLINE_FRAMES/sampleRate);
export class StudioOfflineRenderLimitError extends Error {
  constructor(readonly seconds:number,readonly maxSeconds:number){
    super('Studio offline audio render exceeds its bounded length.');
    this.name='StudioOfflineRenderLimitError';
  }
}
export function scheduleSequenceNote(ctx: BaseAudioContext, track: Track, out: AudioNode, note: Note, at: number, step: number, end: number) {
  if(isDrumInstrument(track.instrument)&&(!Number.isInteger(note.pitch)||note.pitch<0||note.pitch>=drumPitchCount(track.instrument)))return;
  const isDrum=isDrumInstrument(track.instrument);
  const midi=isDrum?undefined:editorNoteMidi(track.instrument,note.pitch,note.octave);
  const hz=midi===undefined?undefined:440*2**((midi-69)/12);
  if(!isDrum&&(hz===undefined||hz>=ctx.sampleRate/2))return;
  note={...note,octave:isDrum?0:noteOctaveValue(note.octave)};
  const recorded=recordedVoice(track.instrument,note.pitch,note.octave);
  if(recorded){
    if(!playRecordedSample(ctx,out,recorded,note,at,step,end))void loadRecordedSample(ctx,recorded.path).catch(()=>{});
    return;
  }
  if (renderBuiltInVoice(ctx, out, track.instrument, note, at, step, end)) return;
  const {pitch, length: held = 1, velocity = 1} = note;
  const amp = ctx.createGain();
  const instrument = track.instrument;
  const length = Math.min(end - at, instrument === 'drums' ? [0.19, 0.14, 0.06, 0.12][pitch] || 0.10 : step * held * (instrument === 'bell' ? 1.4 : 0.96));
  if (length <= 0) return;
  const strength = instrument === 'drums' ? 0.63 : instrument === 'bass' ? 0.40 : 0.24;
  const attack = Math.min(0.008, length / 4);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, strength * velocity), at + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
  amp.connect(out);
  if (instrument === 'drums' && pitch > 0) {
    const frames = Math.max(1, Math.ceil(length * ctx.sampleRate));
    const data = ctx.createBuffer(1, frames, ctx.sampleRate);
    const samples = data.getChannelData(0);
    let seed = 89 * (pitch + 1);
    for (let i = 0; i < frames; ++i) {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      samples[i] = seed / 2147483648;
      if (pitch === 3 && i < frames * 0.22) samples[i] *= i % 190 < 75 ? 1 : 0.12;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = data;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = pitch === 2 ? 6500 : pitch === 3 ? 1400 : 700;
    noise.connect(filter).connect(amp);
    noise.start(at);
    return;
  }
  const osc = ctx.createOscillator();
  if (instrument === 'drums') {
    osc.frequency.setValueAtTime(146, at);
    osc.frequency.exponentialRampToValueAtTime(44, at + length);
  } else {
    // Acoustic sample banks use this light oscillator for extreme pitches,
    // retaining the instrument's actual note rather than clamping or detuning.
    osc.frequency.value = hz!;
    osc.type = instrument === 'keys' ? 'triangle' : 'sine';
  }
  osc.connect(amp);
  if (instrument === 'bell') {
    const partial = ctx.createOscillator();
    const partialGain = ctx.createGain();
    partial.frequency.value = osc.frequency.value * 2.73;
    partialGain.gain.value = 0.41;
    partial.connect(partialGain).connect(amp);
    partial.start(at);
    partial.stop(at + length);
  }
  osc.start(at);
  osc.stop(at + length);
}
export async function prepareRecordedProject(ctx:BaseAudioContext,project:MusicProject){
  const paths=new Set<string>();
  for(const track of project.tracks)for(const note of track.notes){
    const sample=recordedVoice(track.instrument,note.pitch,note.octave);
    if(sample)paths.add(sample.path);
  }
  await Promise.all([...paths].map(path=>loadRecordedSample(ctx,path)));
}
export function auditionNote(ctx: AudioContext, track: Track, note: Note, bpm: number) {
  const start = ctx.currentTime + 0.008;
  const gain = ctx.createGain();
  gain.gain.value = Math.max(.55, track.gain);
  gain.connect(ctx.destination);
  scheduleSequenceNote(ctx, track, gain, note, start, Math.min(stepSeconds(bpm), 0.18), start + (recordedVoice(track.instrument,note.pitch,note.octave)?2.55:0.8));
  window.setTimeout(() => gain.disconnect(), recordedVoice(track.instrument,note.pitch,note.octave)?2700:950);
}
export async function renderProject(project: MusicProject, fromBar = 0, toBar = project.bars,
  options: {masterCompression?: boolean; trackMix?: boolean; sampleRate?: number} = {}): Promise<AudioBuffer> {
  const step = stepSeconds(project.bpm);
  const sampleRate = options.sampleRate ?? SAMPLE_RATE;
  const timeline=buildMeterTimeline(project);
  const selectedStart=(timeline.bars[fromBar]?.startStep??timeline.totalSteps)*step;
  const end=(timeline.bars[toBar]?.startStep??timeline.totalSteps)*step;
  const skip = fromBar > 0 && audibleTracks(project.tracks).some(track =>
    track.instrument === 'recording' && track.clips.length > 0 && hasRecordingEffects(track.effects))
    ? selectedStart : 0;
  // Render the effects' lead-in before cropping a bar, so echoes and room
  // tails from earlier bars sound the same as they do in the full song.
  const start = skip ? 0 : selectedStart;
  const seconds = Math.max(0,end-start);
  const maxSeconds=maxStudioOfflineRenderSeconds(sampleRate);
  if(seconds>maxSeconds+1e-9)throw new StudioOfflineRenderLimitError(seconds,maxSeconds);
  const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(seconds * sampleRate)), sampleRate);
  await prepareRecordedProject(ctx,{...project,tracks:audibleTracks(project.tracks)});
  let master: AudioNode = ctx.destination;
  if (options.masterCompression !== false) {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -8;
    compressor.ratio.value = 7;
    compressor.connect(ctx.destination);
    master = compressor;
  }
  await Promise.all(audibleTracks(project.tracks).map(async track => {
    const amp = ctx.createGain();
    amp.gain.value = options.trackMix === false ? 1 : track.gain;
    if (options.trackMix !== false && typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.value = track.pan;
      amp.connect(pan).connect(master);
    } else amp.connect(master);
    if (track.instrument !== 'recording') {
      for (const note of track.notes) {
        const time = note.step * step;
        if (time >= start - 1e-7 && time < end - 1e-7) scheduleSequenceNote(ctx, track, amp, note, Math.max(0, time - start), step, seconds);
      }
    } else if (track.clips.length) {
      const effects = connectRecordingEffects(ctx, amp, track.effects, project.bpm);
      await Promise.all(track.clips.map(async clip => {
        const at = clip.start * step * 4;
        const to = Math.min(end, at + clip.trimEnd - clip.trimStart);
        const from = Math.max(start, at);
        if (to <= from) return;
        const buffer = await ctx.decodeAudioData(await clip.audio.arrayBuffer());
        const offset = clip.trimStart + from - at;
        const length = Math.min(to - from, buffer.duration - offset);
        if (length <= 0) return;
        const source = ctx.createBufferSource();
        const edge = ctx.createGain();
        source.buffer = buffer;
        source.connect(edge).connect(effects.input);
        const time = Math.max(0, from - start);
        const fade = Math.min(0.008, length / 3);
        edge.gain.setValueAtTime(0, time);
        edge.gain.linearRampToValueAtTime(1, time + fade);
        edge.gain.setValueAtTime(1, time + length - fade);
        edge.gain.linearRampToValueAtTime(0, time + length);
        source.start(time, offset, length);
      }));
    }
  }));
  const rendered = await ctx.startRendering();
  if (!skip) return rendered;
  const first = Math.min(rendered.length - 1, Math.round(skip * sampleRate));
  const cropped = ctx.createBuffer(2, rendered.length - first, sampleRate);
  for (let ch=0;ch<2;ch++) cropped.copyToChannel(rendered.getChannelData(ch).subarray(first),ch);
  return cropped;
}
export function toWav(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels;
  const length = buffer.length * channels * 2;
  const view = new DataView(new ArrayBuffer(44 + length));
  const tag = (offset: number, word: string) => [...word].forEach((ch, i) => view.setUint8(offset + i, ch.charCodeAt(0)));
  tag(0, 'RIFF'); view.setUint32(4, 36 + length, true); tag(8, 'WAVE'); tag(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); tag(36, 'data'); view.setUint32(40, length, true);
  const pcm = Array.from({length: channels}, (_, index) => buffer.getChannelData(index));
  for (let i = 0; i < buffer.length; i++) for (let ch = 0; ch < channels; ch++) {
    const value = Math.max(-1, Math.min(1, pcm[ch][i]));
    view.setInt16(44 + ((i * channels + ch) * 2), value * (value < 0 ? 32768 : 32767), true);
  }
  return new Blob([view.buffer], {type: 'audio/wav'});
}
