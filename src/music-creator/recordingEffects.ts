export const RECORDING_EFFECTS = [
  ['compressor','コンプレッサー','Compressor','おとの つよさを そろえる'],
  ['chorus','コーラス','Chorus','コーラス'],
  ['delay','ディレイ','Delay','やまびこ'],
  ['reverb','リバーブ','Reverb','ひびき'],
  ['radio','ラジオ風','Radio','ラジオふう'],
] as const;

type Effect = typeof RECORDING_EFFECTS[number][0];
export type RecordingEffects = Record<Effect, number>;
export const RECORDING_PRESETS = [
  ['clean','原音','Dry','そのまま', {}],
  ['vocal','ボーカル','Vocal','うたごえ', {compressor:.55,reverb:.24}],
  ['room','ルーム','Room','へやの ひびき', {reverb:.46}],
  ['space','広いホール','Large hall','ひろい ホール', {delay:.3,reverb:.62}],
  ['double','ダブリング','Double','おとを かさねる', {chorus:.58}],
  ['radio','ラジオ','Radio','ラジオ', {compressor:.64,radio:.9}],
] as const satisfies readonly (readonly [string,string,string,string,Partial<RecordingEffects>])[];

export function normalizeRecordingEffects(value?: Partial<RecordingEffects>): RecordingEffects {
  const level = (key: Effect) => {
    const n = value?.[key];
    return typeof n === 'number' && Number.isFinite(n) ? Math.max(0,Math.min(1,n)) : 0;
  };
  return {compressor:level('compressor'),chorus:level('chorus'),delay:level('delay'),reverb:level('reverb'),radio:level('radio')};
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
  if (!Object.values(fx).some(n=>n>0)) return {input:out, dispose:()=>{}};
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
    echo.delayTime.value=Math.min(.48,30/(Number.isFinite(bpm) && bpm>0 ? bpm : 110));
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
  stage.connect(out);
  return {input, dispose:()=> {
    for (const oscillator of oscillators) { try { oscillator.stop(); } catch { /* already stopped */ } }
    for (const node of nodes) node.disconnect();
  }};
}
