import {noteOctaveValue,PITCH_SEMITONES} from './noteGrid';
import {ACOUSTIC_INSTRUMENT_SAMPLES,type AcousticInstrumentId} from './acousticInstrumentSamples';
import {recordedInstrumentBase} from './recordedInstrumentSettings';
import {EXTRA_INSTRUMENT_NAMES, EXTRA_INSTRUMENT_PRESETS} from './extraInstrumentPresets';
// Built-in, original Web Audio voices. Stable IDs are part of the song format.
const voices = {
  keys: ['keys', '鍵盤', 'Keys', 'けんばん'],
  'grand-piano': ['keys', 'グランドピアノ', 'Grand piano', 'グランドピアノ'],
  'electric-piano': ['keys', 'エレクトリックピアノ', 'Electric piano', 'エレクトリックピアノ'],
  'toy-piano': ['keys', 'トイピアノ', 'Toy piano', 'トイピアノ'],
  'drawbar-organ': ['keys', 'ドローバーオルガン', 'Drawbar organ', 'ドローバーオルガン'],
  'harpsichord': ['keys', 'チェンバロ', 'Harpsichord', 'チェンバロ'],
  bell: ['mallets', 'ベル', 'Bells', 'ベル'],
  celesta: ['mallets', 'チェレスタ', 'Celesta', 'チェレスタ'],
  marimba: ['mallets', 'マリンバ', 'Marimba', 'マリンバ'],
  vibraphone: ['mallets', 'ビブラフォン', 'Vibraphone', 'ビブラフォン'],
  glockenspiel: ['mallets', 'グロッケン', 'Glockenspiel', 'グロッケン'],
  'steel-pan': ['mallets', 'スチールパン', 'Steel pan', 'スチールパン'],
  'nylon-guitar': ['strings', 'ナイロンギター', 'Nylon guitar', 'ナイロンギター'],
  'steel-guitar': ['strings', 'アコースティックギター', 'Acoustic guitar', 'アコースティックギター'],
  'electric-guitar': ['strings', 'クリーンギター', 'Clean guitar', 'クリーンギター'],
  harp: ['strings', 'ハープ', 'Harp', 'ハープ'],
  pizzicato: ['strings', 'ピチカート弦', 'Pizzicato strings', 'ピチカートげん'],
  'string-section': ['strings', 'ストリングス', 'String section', 'ストリングス'],
  cello: ['strings', 'チェロ', 'Cello', 'チェロ'],
  bass: ['bass', 'ベース', 'Bass', 'ベース'],
  'electric-bass': ['bass', 'エレキベース', 'Electric bass', 'エレキベース'],
  'upright-bass': ['bass', 'ウッドベース', 'Upright bass', 'ウッドベース'],
  'sub-bass': ['bass', 'サブベース', 'Sub bass', 'サブベース'],
  flute: ['winds', 'フルート', 'Flute', 'フルート'],
  clarinet: ['winds', 'クラリネット', 'Clarinet', 'クラリネット'],
  oboe: ['winds', 'オーボエ', 'Oboe', 'オーボエ'],
  saxophone: ['winds', 'サックス', 'Saxophone', 'サックス'],
  trumpet: ['winds', 'トランペット', 'Trumpet', 'トランペット'],
  'french-horn': ['winds', 'ホルン', 'French horn', 'ホルン'],
  'analog-lead': ['synth', 'アナログリード', 'Analog lead', 'アナログリード'],
  'chiptune-lead': ['synth', '8ビットリード', '8-bit lead', '8ビットリード'],
  'warm-pad': ['synth', 'ウォームパッド', 'Warm pad', 'ウォームパッド'],
  'glass-pad': ['synth', 'グラスパッド', 'Glass pad', 'グラスパッド'],
  'synth-pluck': ['synth', 'シンセプラック', 'Synth pluck', 'シンセプラック'],
  drums: ['drums', 'ドラム', 'Drums', 'ドラム'],
  'acoustic-kit': ['drums', 'スタジオドラム', 'Studio drums', 'スタジオドラム'],
  'electronic-kit': ['drums', 'エレクトロドラム', 'Electronic drums', 'エレクトロドラム'],
  'chiptune-kit': ['drums', '8ビットドラム', '8-bit drums', '8ビットドラム'],
  'recorded-jazz-kit': ['drums', '生ドラム：ジャズ', 'Acoustic jazz drums', 'なまドラム：ジャズ'],
  'recorded-live-kit': ['drums', '生ドラム：ライブ', 'Acoustic live drums', 'なまドラム：ライブ'],
  'recorded-brush-kit': ['drums', '生ドラム：ブラシ', 'Acoustic brush drums', 'なまドラム：ブラシ'],
  ...EXTRA_INSTRUMENT_NAMES,
  recording: ['recording', '録音', 'Recording', 'ろくおん'],
} as const;
type OriginalInstrument=keyof typeof voices;
export type Instrument = OriginalInstrument|AcousticInstrumentId;
export type InstrumentFamily = typeof voices[OriginalInstrument][0];
export const INSTRUMENTS = [...Object.keys(voices),...Object.keys(ACOUSTIC_INSTRUMENT_SAMPLES)] as Instrument[];
export const INSTRUMENT_FAMILIES = {
  keys: ['鍵盤', 'Keys', 'けんばん'],
  mallets: ['ベル・打楽器', 'Mallets & bells', 'ベル・だがっき'],
  strings: ['ギター・弦楽器', 'Guitars & strings', 'ギター・げんがっき'],
  bass: ['ベース', 'Bass', 'ベース'],
  winds: ['木管・金管楽器', 'Winds & brass', 'かんがっき'],
  synth: ['シンセサイザー', 'Synthesizers', 'シンセサイザー'],
  drums: ['ドラムキット', 'Drum kits', 'ドラムキット'],
  recording: ['録音', 'Recording', 'ろくおん'],
} as const satisfies Record<InstrumentFamily, readonly [string,string,string]>;
export const isInstrument = (value: unknown): value is Instrument => typeof value === 'string' && (Object.hasOwn(voices,value)||Object.hasOwn(ACOUSTIC_INSTRUMENT_SAMPLES,value));
const voiceInfo = (instrument: Instrument):readonly [InstrumentFamily,string,string,string] => {
 if(Object.hasOwn(ACOUSTIC_INSTRUMENT_SAMPLES,instrument)){
   const sample=ACOUSTIC_INSTRUMENT_SAMPLES[instrument as AcousticInstrumentId];
   return [sample.family,sample.ja+'（実録）',sample.en+' (recorded)',sample.hi+'（じつろく）'];
 }
 if(Object.hasOwn(EXTRA_INSTRUMENT_NAMES,instrument)){
   const [family,ja,en,hi]=EXTRA_INSTRUMENT_NAMES[instrument as keyof typeof EXTRA_INSTRUMENT_NAMES];
   return [family,ja+'（合成）',en+' (synthesized)',hi+'（ごうせい）'];
 }
 return voices[instrument as OriginalInstrument]??voices.keys;
};
export const instrumentFamily = (instrument: Instrument): InstrumentFamily => voiceInfo(instrument)[0];
export const instrumentName = (instrument: Instrument, language: 0 | 1 | 2) => voiceInfo(instrument)[language+1];
export const isDrumInstrument = (instrument: Instrument) => instrumentFamily(instrument) === 'drums';

type Layer = { ratio:number; gain:number; time:number; cents?: number };
type Voice = {
  harmonics: readonly number[]; attack:number; decay:number; sustain:number; release:number;
  level:number; transpose?:number; glide?:number; lfo?:readonly [rate:number,cents:number];
  cutoff?:readonly [start:number,end:number]; noise?:readonly [gain:number,seconds:number,hz:number];
  layers?: readonly Layer[];
};
const layer = (ratio:number,gain:number,time:number,cents?:number):Layer => ({ratio,gain,time,cents});
const presets = {
  ...EXTRA_INSTRUMENT_PRESETS,
  'grand-piano': {harmonics:[1,.54,.29,.16,.098,.034,.018],attack:.004,decay:.27,sustain:.22,release:.21,level:.28,
    cutoff:[9,3.8],layers:[layer(1.998,.12,.09),layer(3.01,.08,.13)]},
  'electric-piano': {harmonics:[1,.06,.18,.032,.027],attack:.009,decay:.32,sustain:.36,release:.23,level:.34,
    layers:[layer(2,.16,.22),layer(6.96,.073,.07)]},
  'toy-piano': {harmonics:[1,.17,.112,.065],attack:.002,decay:.17,sustain:.09,release:.14,level:.26,
    layers:[layer(2.43,.34,.22),layer(5.19,.13,.1)]},
  'drawbar-organ': {harmonics:[1,.55,.25,.34,.09,.032,.11,.18],attack:.012,decay:.12,sustain:.84,release:.043,level:.22,
    lfo:[5.2,6],noise:[.018,.012,1400]},
  harpsichord: {harmonics:[1,.73,.42,.39,.23,.15,.12,.073,.061,.046,.028],attack:.002,decay:.15,sustain:.08,release:.075,level:.21,
    cutoff:[14,5],noise:[.026,.02,2400]},
  celesta: {harmonics:[1,.068,.042],attack:.004,decay:.27,sustain:.09,release:.23,level:.27,
    transpose:12,layers:[layer(2.075,.22,.23),layer(4.31,.083,.13)]},
  marimba: {harmonics:[1,.019,.009],attack:.003,decay:.105,sustain:.04,release:.12,level:.34,
    layers:[layer(3.98,.24,.062),layer(9.83,.055,.032)]},
  vibraphone: {harmonics:[1,.025,.046],attack:.007,decay:.35,sustain:.33,release:.31,level:.29,
    layers:[layer(4.02,.12,.115),layer(9.71,.05,.075)],lfo:[5.8,4]},
  glockenspiel: {harmonics:[1,.019,.013],attack:.001,decay:.38,sustain:.12,release:.37,level:.22,
    transpose:12,layers:[layer(2.76,.32,.32),layer(5.4,.16,.16),layer(8.93,.055,.12)]},
  'steel-pan': {harmonics:[1,.11,.151,.061,.029],attack:.003,decay:.23,sustain:.15,release:.21,level:.28,
    layers:[layer(2.02,.27,.19),layer(2.92,.24,.14),layer(5.02,.09,.09)],glide:12},
  'nylon-guitar': {harmonics:[1,.36,.28,.079,.05,.026],attack:.003,decay:.23,sustain:.12,release:.12,level:.27,
    cutoff:[8.2,3.2],noise:[.018,.033,900]},
  'steel-guitar': {harmonics:[1,.42,.34,.29,.174,.11,.089,.043,.041],attack:.002,decay:.24,sustain:.18,release:.17,level:.23,
    cutoff:[14,4.9],noise:[.034,.028,2300],layers:[layer(1,.10,.19,7)]},
  'electric-guitar': {harmonics:[1,.41,.13,.22,.09,.085,.045,.026],attack:.004,decay:.31,sustain:.22,release:.23,level:.23,
    cutoff:[9,4.7],layers:[layer(1,.16,.29,8),layer(1,.13,.29,-7)]},
  harp: {harmonics:[1,.51,.18,.12,.05,.032],attack:.004,decay:.31,sustain:.16,release:.29,level:.25,
    cutoff:[11,4],layers:[layer(2.006,.19,.16)]},
  pizzicato: {harmonics:[1,.66,.20,.21,.11,.08,.043],attack:.004,decay:.11,sustain:.045,release:.085,level:.26,
    glide:22,cutoff:[8.5,3.3],noise:[.021,.018,1600]},
  'string-section': {harmonics:[1,.79,.54,.33,.23,.19,.095,.061,.061,.055],attack:.083,decay:.22,sustain:.70,release:.23,level:.20,
    cutoff:[4.6,7.7],lfo:[5.7,11],layers:[layer(1,.16,.35,-9),layer(1,.13,.4,12)]},
  cello: {harmonics:[1,.83,.51,.29,.16,.061,.13,.037,.045],attack:.048,decay:.19,sustain:.65,release:.17,level:.26,
    transpose:-12,cutoff:[7,5.5],lfo:[4.8,8],noise:[.022,.21,440]},
  'electric-bass': {harmonics:[1,.64,.22,.38,.19,.086,.099,.071],attack:.003,decay:.19,sustain:.15,release:.12,level:.37,
    transpose:-24,cutoff:[13,4.2],noise:[.018,.016,1400]},
  'upright-bass': {harmonics:[1,.29,.39,.08,.05,.034,.02],attack:.006,decay:.20,sustain:.13,release:.12,level:.43,
    transpose:-24,glide:16,cutoff:[7,3.5],noise:[.026,.05,280]},
  'sub-bass': {harmonics:[1,.12,.044,.026],attack:.015,decay:.21,sustain:.68,release:.16,level:.40,transpose:-24,
    cutoff:[4.5,3]},
  flute: {harmonics:[1,.134,.075,.027,.012],attack:.037,decay:.16,sustain:.74,release:.10,level:.30,
    transpose:12,lfo:[5.3,8],noise:[.033,.19,1090]},
  clarinet: {harmonics:[1,.029,.45,.031,.192,.017,.083,.017,.037],attack:.029,decay:.17,sustain:.70,release:.108,level:.27,
    cutoff:[8,6.2],noise:[.015,.12,1000]},
  oboe: {harmonics:[1,.84,.48,.72,.30,.261,.151,.072,.041,.032],attack:.026,decay:.14,sustain:.66,release:.085,level:.23,
    cutoff:[11,9],lfo:[5.6,5],noise:[.022,.125,1310]},
  saxophone: {harmonics:[1,.65,.48,.38,.15,.245,.091,.073,.10,.071],attack:.042,decay:.24,sustain:.61,release:.13,level:.26,
    transpose:-12,glide:-30,cutoff:[9,7],lfo:[4.7,13],noise:[.031,.19,910]},
  trumpet: {harmonics:[1,.86,.61,.47,.31,.18,.145,.107,.065,.046],attack:.017,decay:.14,sustain:.68,release:.075,level:.20,
    cutoff:[5.1,12],glide:19,noise:[.022,.057,1390]},
  'french-horn': {harmonics:[1,.49,.51,.21,.14,.078,.029],attack:.067,decay:.19,sustain:.68,release:.19,level:.27,
    transpose:-12,cutoff:[2.9,5.6],lfo:[4.6,4]},
  'analog-lead': {harmonics:[1,.71,.48,.32,.25,.18,.12,.089,.06,.057],attack:.008,decay:.22,sustain:.64,release:.12,level:.21,
    cutoff:[10,5.4],glide:-32,layers:[layer(1,.17,.43,-8)]},
  'chiptune-lead': {harmonics:[1,.021,.34,.023,.19,.014,.13,.023,.092,.019,.073,.015,.04],attack:.002,decay:.09,sustain:.77,release:.043,level:.23,
    lfo:[7.5,8]},
  'warm-pad': {harmonics:[1,.37,.21,.12,.08,.052,.025],attack:.125,decay:.22,sustain:.77,release:.35,level:.21,
    cutoff:[2.5,6],layers:[layer(1,.20,.46,-13),layer(1,.20,.46,13),layer(.5,.10,.45)]},
  'glass-pad': {harmonics:[1,.07,.11,.04,.03],attack:.152,decay:.35,sustain:.67,release:.46,level:.24,
    lfo:[5.1,7],layers:[layer(2.003,.18,.51),layer(3.12,.13,.37),layer(5.31,.08,.34)]},
  'synth-pluck': {harmonics:[1,.73,.52,.44,.34,.27,.19,.13,.083,.052,.05],attack:.003,decay:.12,sustain:.065,release:.15,level:.22,
    cutoff:[16,2.3],layers:[layer(.999,.17,.11,15)]},
} as const satisfies Partial<Record<Instrument,Voice>>;
type PresetName=keyof typeof presets;
export function instrumentRootMidi(name: Instrument) {
  const recorded=recordedInstrumentBase(name);if(recorded!==undefined)return recorded;
  if(name==='bass')return 36;
  if(name==='bell')return 72;
  return 60+((presets as Partial<Record<Instrument,Voice>>)[name]?.transpose??0);
}
/** No folding or clamping to another pitch when the requested key is outside MIDI's address space. */
export function editorNoteMidi(instrument:Instrument,pitch:number,octave?:number){
  const semitone=PITCH_SEMITONES[pitch];if(semitone===undefined)return undefined;
  const midi=instrumentRootMidi(instrument)+semitone+12*noteOctaveValue(octave);
  return midi>=0&&midi<=127?midi:undefined;
}
const caches = new WeakMap<BaseAudioContext,{waves:Map<string,PeriodicWave>;noise:AudioBuffer}>();
function wave(ctx:BaseAudioContext,name:string,partials:readonly number[]) {
  const cache = getCache(ctx);
  let w=cache.waves.get(name);
  if(!w) {
    // Use sine coefficients for a stable phase; Web Audio normalizes the table.
    w=ctx.createPeriodicWave(new Float32Array(partials.length+1),Float32Array.from([0,...partials]));
    cache.waves.set(name,w);
  }
  return w;
}
function getCache(ctx:BaseAudioContext) {
  let cache=caches.get(ctx);
  if(!cache) {
    const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.56),ctx.sampleRate);
    const samples=buf.getChannelData(0);
    let seed=0x151167;
    for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;samples[i]=seed/2147483648;}
    cache={waves:new Map(),noise:buf};
    caches.set(ctx,cache);
  }
  return cache;
}
function noise(ctx:BaseAudioContext,out:AudioNode,at:number,length:number,level:number,hz:number,type:BiquadFilterType='bandpass',gated=false) {
  if(length<=.002||level<=0) return;
  const source=ctx.createBufferSource();
  source.buffer=getCache(ctx).noise;
  source.loop=true;
  const filter=ctx.createBiquadFilter();
  filter.type=type; filter.frequency.value=Math.max(60,Math.min(ctx.sampleRate*.43,hz)); filter.Q.value=.72;
  const amp=ctx.createGain();
  amp.gain.setValueAtTime(level,at);
  if(gated&&length>.055){
    amp.gain.linearRampToValueAtTime(level*.3,at+.018);
    amp.gain.setValueAtTime(level*.81,at+.026);
    amp.gain.linearRampToValueAtTime(level*.24,at+.04);
    amp.gain.setValueAtTime(level*.67,at+.044);
  }
  amp.gain.exponentialRampToValueAtTime(.00008,at+length);
  source.connect(filter).connect(amp).connect(out);
  source.start(at,0); source.stop(at+length);
}
type NoteInput={pitch:number;length?:number;velocity?:number;octave?:number};
function playPreset(ctx:BaseAudioContext,out:AudioNode,name:PresetName,at:number,step:number,end:number,note:NoteInput) {
  const p:Voice=presets[name];
  const held=step*(note.length??1), duration=Math.min(end-at,held+p.release);
  if(duration<=.006) return;
  const velocity=Math.min(1,Math.max(.01,note.velocity??1));
  const attack=Math.min(p.attack,duration*.38,held*.65);
  const peak=p.level*velocity;
  const releaseAt=Math.max(attack,Math.min(held,duration*.89));
  const reached=Math.min(1,(releaseAt-attack)/p.decay);
  const releasedLevel=Math.max(.0001,peak*Math.pow(p.sustain,reached));
  const frequency=440*2**((60+(p.transpose??0)+(PITCH_SEMITONES[note.pitch]??0)+12*(note.octave??0)-69)/12);
  const amp=ctx.createGain();
  amp.gain.setValueAtTime(.00008,at);
  amp.gain.exponentialRampToValueAtTime(peak,at+attack);
  if(releaseAt>attack+.0001) amp.gain.exponentialRampToValueAtTime(releasedLevel,at+releaseAt);
  amp.gain.exponentialRampToValueAtTime(.00008,at+duration);
  amp.connect(out);
  const main=ctx.createOscillator();
  main.frequency.value=frequency;
  main.setPeriodicWave(wave(ctx,name,p.harmonics));
  if(p.glide){
    main.detune.setValueAtTime(p.glide,at);
    main.detune.linearRampToValueAtTime(0,at+Math.min(.065,duration*.5));
  }
  if(p.cutoff){
    const filter=ctx.createBiquadFilter();
    filter.type='lowpass'; filter.Q.value=.55;
    const limit=(value:number)=>Math.min(ctx.sampleRate*.43,value*frequency);
    filter.frequency.setValueAtTime(limit(p.cutoff[0])*(.73+.27*velocity),at);
    filter.frequency.exponentialRampToValueAtTime(limit(p.cutoff[1]),at+Math.min(duration,.21));
    main.connect(filter).connect(amp);
  } else main.connect(amp);
  if(p.lfo){
    const vibrato=ctx.createOscillator(), depth=ctx.createGain();
    const ramp=Math.min(.11,duration*.55);
    vibrato.frequency.value=p.lfo[0];
    depth.gain.setValueAtTime(0,at); depth.gain.linearRampToValueAtTime(p.lfo[1],at+ramp);
    vibrato.connect(depth).connect(main.detune);
    vibrato.start(at); vibrato.stop(at+duration);
  }
  main.start(at); main.stop(at+duration);
  for(const l of p.layers??[]) {
    if(frequency*l.ratio>ctx.sampleRate*.45) continue;
    const osc=ctx.createOscillator(), layerAmp=ctx.createGain();
    osc.frequency.value=frequency*l.ratio; osc.detune.value=l.cents??0;
    layerAmp.gain.setValueAtTime(l.gain,at);
    layerAmp.gain.exponentialRampToValueAtTime(l.cents===undefined?.0001:l.gain*.54,at+Math.min(l.time,duration));
    osc.connect(layerAmp).connect(amp);
    osc.start(at); osc.stop(at+Math.min(duration,l.cents===undefined?l.time:duration));
  }
  if(p.noise) noise(ctx,out,at,Math.min(p.noise[1],duration),p.noise[0]*velocity,p.noise[2]);
}

const kits={
  'acoustic-kit': {decay:[.29,.19,.078,.19], kick:[142,45],snare:1150,hat:6000,clap:1500,shape:'sine',gain:.52},
  'electronic-kit': {decay:[.43,.24,.087,.26],kick:[174,49],snare:1780,hat:7600,clap:2050,shape:'triangle',gain:.48},
  'chiptune-kit': {decay:[.15,.10,.041,.12],kick:[236,57],snare:2900,hat:4900,clap:920,shape:'square',gain:.24},
} as const;
type KitName=keyof typeof kits;
function playKit(ctx:BaseAudioContext,out:AudioNode,name:KitName,at:number,end:number,note:NoteInput) {
  const kit=kits[name],hit=Math.min(3,Math.max(0,note.pitch|0)),length=Math.min(end-at,kit.decay[hit]);
  if(length<=.006) return;
  const velocity=Math.min(1,Math.max(.01,note.velocity??1));
  if(hit===0||hit===1){
    const osc=ctx.createOscillator(), amp=ctx.createGain();
    osc.type=kit.shape;
    osc.frequency.setValueAtTime(hit===0?kit.kick[0]:(name==='electronic-kit'?222:171),at);
    osc.frequency.exponentialRampToValueAtTime(hit===0?kit.kick[1]:102,at+length*.50);
    amp.gain.setValueAtTime(.00008,at);
    amp.gain.exponentialRampToValueAtTime(kit.gain*velocity*(hit===0?1:.27),at+.003);
    amp.gain.exponentialRampToValueAtTime(.00008,at+length);
    osc.connect(amp).connect(out);
    osc.start(at);osc.stop(at+length);
  }
  const filterType=hit===0?'lowpass':hit===2?'highpass':'bandpass';
  noise(ctx,out,at,hit===0?Math.min(.021,length):length,kit.gain*velocity*[.13,.71,.48,.71][hit],
    [1500,kit.snare,kit.hat,kit.clap][hit],filterType,hit===3);
}

/** Returns true even for a too-short note when the named voice is handled here. */
export function renderBuiltInVoice(ctx:BaseAudioContext,out:AudioNode,instrument:Instrument,note:NoteInput,at:number,step:number,end:number):boolean {
  if(Object.hasOwn(presets,instrument)){playPreset(ctx,out,instrument as PresetName,at,step,end,note);return true;}
  if(Object.hasOwn(kits,instrument)){playKit(ctx,out,instrument as KitName,at,end,note);return true;}
  return false;
}
