import {connectAmpRig,normalizeAmpRig,type AmpRig} from './ampRig';
export const RECORDING_EFFECTS = [
  ['compressor','コンプレッサー','Compressor','おとの つよさを そろえる'],
  ['chorus','コーラス','Chorus','コーラス'],
  ['delay','ディレイ','Delay','やまびこ'],
  ['reverb','リバーブ','Reverb','ひびき'],
  ['radio','ラジオ風','Radio','ラジオふう'],
  ['drive','オーバードライブ','Overdrive','やさしい ひずみ'],
  ['fuzz','ファズ','Fuzz','つよい ひずみ'],
  ['cabinet','ギターアンプ風','Guitar cabinet','ギターアンプふう'],
  ['robot','ロボット声','Robot voice','ロボットの こえ'],
  ['synth','シンセ声','Synth voice','シンセの こえ'],
  ['arcade','8ビット風','8-bit tone','ゲームおん ふう'],
  ['octave','オクターブ・ファズ','Octave fuzz','オクターブ ファズ'],
  ['tremolo','トレモロ','Tremolo','おとの ゆれ'],
] as const;

type Effect = typeof RECORDING_EFFECTS[number][0];
type LegacyEffect = 'compressor' | 'chorus' | 'delay' | 'reverb' | 'radio';
export type RecordingEffects = Record<LegacyEffect, number> & Partial<Record<Exclude<Effect, LegacyEffect>, number>> & {bypass?: boolean; rig?:Partial<AmpRig>};
type NormalizedRecordingEffects = Record<Effect, number> & {bypass: boolean; rig?:AmpRig};
export const RECORDING_PRESETS = [
  ['clean','原音','Dry','そのまま', {}],
  ['vocal','ボーカル','Vocal','うたごえ', {compressor:.55,reverb:.24}],
  ['room','ルーム','Room','へやの ひびき', {reverb:.46}],
  ['space','広いホール','Large hall','ひろい ホール', {delay:.3,reverb:.62}],
  ['double','ダブリング','Double','おとを かさねる', {chorus:.58}],
  ['radio','ラジオ','Radio','ラジオ', {compressor:.64,radio:.9}],
  ['amp','ギターアンプ','Guitar amp','ギターアンプ', {drive:.72,cabinet:.82,delay:.24}],
  ['fuzz-lead','ファズ・リード','Fuzz lead','ファズ・リード', {fuzz:.76,cabinet:.72,chorus:.22,delay:.43}],
  ['robot','おしゃべりロボ','Talking robot','おしゃべり ロボ', {robot:.87,radio:.38,delay:.24}],
  ['synth','ボイスシンセ','Voice synth','ボイス シンセ', {synth:.88,chorus:.46,reverb:.2}],
  ['arcade','レトロゲーム','Retro game','レトロ ゲーム', {arcade:.82,synth:.4,tremolo:.32}],
  ['space-echo','宇宙エコー','Space echo','うちゅう エコー', {delay:.73,reverb:.44,tremolo:.28}],
] as const satisfies readonly (readonly [string,string,string,string,Partial<RecordingEffects>])[];

export function normalizeRecordingEffects(value?: Partial<RecordingEffects>): NormalizedRecordingEffects {
  const level = (key: Effect) => {
    const n = value?.[key];
    return typeof n === 'number' && Number.isFinite(n) ? Math.max(0,Math.min(1,n)) : 0;
  };
  const levels = Object.fromEntries(RECORDING_EFFECTS.map(([key]) => [key, level(key)])) as Record<Effect, number>;
  return {...levels, bypass: value?.bypass === true, ...(value?.rig?{rig:normalizeAmpRig(value.rig)}:{})};
}

export function hasRecordingEffects(setting?: Partial<RecordingEffects>) {
  const fx = normalizeRecordingEffects(setting);
  return !fx.bypass && (Boolean(fx.rig&&fx.rig.model!=='off') || RECORDING_EFFECTS.some(([key]) => fx[key] > 0));
}

const impulses = new WeakMap<BaseAudioContext,AudioBuffer>();
function roomImpulse(ctx: BaseAudioContext) {
  const cached = impulses.get(ctx);
  if (cached) return cached;
  const length = Math.ceil(1.55 * ctx.sampleRate);
  const impulse = ctx.createBuffer(2,length,ctx.sampleRate);
  for (let ch=0;ch<2;ch++) {
    const data = impulse.getChannelData(ch);
    let seed = 27919 + ch * 19937;
    for (let i=Math.floor(ctx.sampleRate*0.018);i<length;i++) {
      seed = Math.imul(seed,1664525) + 1013904223 | 0;
      data[i] = seed / 2147483648 * ((1-i/length)**3);
    }
  }
  impulses.set(ctx,impulse);
  return impulse;
}

// Keep the recording itself dry. This graph is used by the monitor and by the
// same renderer that supplies playback, WAV files and the optional game BGM.
export function connectRecordingEffects(ctx: BaseAudioContext, out: AudioNode,
  setting?: Partial<RecordingEffects>, bpm = 110) {
  const fx = normalizeRecordingEffects(setting);
  if (!hasRecordingEffects(fx)) return {input:out, dispose:()=>{}};
  const nodes: AudioNode[] = [];
  const oscillators: OscillatorNode[] = [];
  const own = <T extends AudioNode>(node:T):T => { nodes.push(node); return node; };
  let stage: AudioNode = own(ctx.createGain());
  const input = stage;
  const mix = (wet:AudioNode, amount:number, dryScale=0.42) => {
    const sum = own(ctx.createGain());
    const dry = own(ctx.createGain());
    const wetGain = own(ctx.createGain());
    dry.gain.value = 1 - amount * dryScale;
    wetGain.gain.value = amount;
    stage.connect(dry).connect(sum);
    wet.connect(wetGain).connect(sum);
    stage = sum;
  };
  if (fx.compressor) {
    const comp = own(ctx.createDynamicsCompressor());
    comp.threshold.value = -10-25*fx.compressor;
    comp.knee.value = 12;
    comp.ratio.value = 1+7*fx.compressor;
    comp.attack.value = 0.008;
    comp.release.value = 0.17;
    stage.connect(comp);
    stage = comp;
  }
  const filter = (type:BiquadFilterType, frequency:number, q=.65) => {
    const node = own(ctx.createBiquadFilter());
    node.type=type;node.frequency.value=frequency;node.Q.value=q;
    return node;
  };
  const shape = (transfer:(x:number)=>number, oversample:OverSampleType='2x') => {
    const node = own(ctx.createWaveShaper());
    node.curve=Float32Array.from({length:4097},(_,i)=>transfer(i/2048-1));
    node.oversample=oversample;
    return node;
  };
  if (fx.drive) {
    const drive = shape(x=>Math.tanh(x*(1+5*fx.drive))*.68);
    stage.connect(drive);
    mix(drive,fx.drive,1);
  }
  if (fx.fuzz) {
    const fuzz = shape(x=>Math.max(-.53,Math.min(.53,x*(3+19*fx.fuzz))));
    const smooth = filter('lowpass',4700);
    stage.connect(fuzz).connect(smooth);
    mix(smooth,fx.fuzz,1);
  }
  if (fx.octave) {
    // Full-wave folding adds an octave-up harmonic, like an analog octave-fuzz pedal.
    const fold=shape(x=>Math.tanh(Math.abs(x)*(1+5*fx.octave))*.63);
    const removeDC=filter('highpass',fx.rig?.model==='bass'?34:58);
    const smooth=filter('lowpass',3800);
    stage.connect(fold).connect(removeDC).connect(smooth);
    mix(smooth,fx.octave,1);
  }
  if(fx.rig)stage=connectAmpRig(ctx,stage,fx.rig,own);
  if (fx.cabinet) {
    const high = filter('highpass',125);
    const body = filter('peaking',930,.9);
    body.gain.value=4;
    const low = filter('lowpass',3200,.82);
    stage.connect(high).connect(body).connect(low);
    mix(low,fx.cabinet,1);
  }
  if (fx.synth) {
    // Reshape the voice itself to harmonics and band-limit it like a synth patch.
    // This is a timbre effect, not note detection or pitch correction.
    const source = filter('lowpass',950);
    const harmonics = shape(x=>Math.sin(12*x)*.44);
    const tone = filter('bandpass',1050,.8);
    stage.connect(source).connect(harmonics).connect(tone);
    mix(tone,fx.synth,1);
  }
  if (fx.robot) {
    const ring = own(ctx.createGain());
    ring.gain.value=0;
    const carrier = own(ctx.createOscillator());
    carrier.frequency.value=35+fx.robot*80;
    carrier.connect(ring.gain);
    carrier.start();
    oscillators.push(carrier);
    stage.connect(ring);
    mix(ring,fx.robot,1);
  }
  if (fx.arcade) {
    const steps = 32-Math.round(fx.arcade*25);
    const quantizer = shape(x=>Math.round(x*steps)/steps,'none');
    const low = filter('lowpass',4700);
    stage.connect(quantizer).connect(low);
    mix(low,fx.arcade,1);
  }
  if (fx.tremolo) {
    const volume = own(ctx.createGain());
    const depth = own(ctx.createGain());
    depth.gain.value=.42*fx.tremolo;
    volume.gain.value=1-depth.gain.value;
    const lfo = own(ctx.createOscillator());
    const tempo = Number.isFinite(bpm) ? Math.max(30,Math.min(300,bpm)) : 110;
    lfo.frequency.value=tempo/15;
    lfo.connect(depth).connect(volume.gain);
    lfo.start();
    oscillators.push(lfo);
    stage.connect(volume);
    stage=volume;
  }
  if (fx.radio) {
    const high = own(ctx.createBiquadFilter());
    high.type='highpass';high.frequency.value=480;high.Q.value=.6;
    const low = own(ctx.createBiquadFilter());
    low.type='lowpass';low.frequency.value=2450;low.Q.value=1.1;
    stage.connect(high).connect(low);
    mix(low,fx.radio,1);
  }
  if (fx.chorus) {
    const tap = own(ctx.createDelay(.08));
    tap.delayTime.value=.024;
    const lfo = own(ctx.createOscillator());
    lfo.frequency.value=.71;
    const depth = own(ctx.createGain());
    depth.gain.value=.005;
    lfo.connect(depth).connect(tap.delayTime);
    lfo.start();
    oscillators.push(lfo);
    stage.connect(tap);
    mix(tap,fx.chorus*.55);
  }
  if (fx.delay) {
    const echo = own(ctx.createDelay(1));
    echo.delayTime.value=30/(Number.isFinite(bpm) && bpm>0 ? Math.max(30,bpm) : 110);
    const damping = own(ctx.createBiquadFilter());
    damping.type='lowpass';damping.frequency.value=3250;
    const feedback = own(ctx.createGain());
    feedback.gain.value=.14 + fx.delay*.31;
    stage.connect(echo);
    echo.connect(damping).connect(feedback).connect(echo);
    mix(damping,fx.delay*.56);
  }
  if (fx.reverb) {
    const reverb = own(ctx.createConvolver());
    reverb.buffer = roomImpulse(ctx);
    stage.connect(reverb);
    mix(reverb,fx.reverb*.68);
  }
  if ((fx.rig&&fx.rig.model!=='off') || fx.octave || fx.drive || fx.fuzz || fx.cabinet || fx.synth || fx.robot || fx.arcade || fx.tremolo) {
    const guard = shape(x=>{
      const a = Math.abs(x);
      return a <= .8 ? x : Math.sign(x)*(.8+.16*Math.tanh((a-.8)/.16));
    });
    stage.connect(guard);
    stage=guard;
  }
  stage.connect(out);
  return {input, dispose:()=> {
    for (const oscillator of oscillators) { try { oscillator.stop(); } catch { /* already stopped */ } }
    for (const node of nodes) node.disconnect();
  }};
}
