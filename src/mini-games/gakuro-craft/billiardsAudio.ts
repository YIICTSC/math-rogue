import type { Impact, Pool } from './poolImpacts';

const slices = { cue: [0, 0.15], hit: [0.3, 0.2], rail: [0.6, 0.25], pocket: [0.9, 0.65] } as const;
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export class BilliardsAudio {
  private buffer?: AudioBuffer;
  private loading?: Promise<void>;
  private cursor = 0;
  private next = 0;
  private voices = new Set<AudioBufferSourceNode>();
  private roll?: { source: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode };
  private room: GainNode;
  constructor(
    private ctx: AudioContext,
    output: AudioNode,
  ) {
    this.room = ctx.createGain();
    this.room.gain.value = 0.76;
    this.room.connect(output);
    // Two short, quiet early reflections. No feedback loop.
    for (const [time, level] of [
      [0.032, 0.105],
      [0.057, 0.058],
    ]) {
      const delay = ctx.createDelay(0.1),
        gain = ctx.createGain(),
        filter = ctx.createBiquadFilter();
      delay.delayTime.value = time;
      gain.gain.value = level;
      filter.frequency.value = 3900;
      this.room.connect(delay).connect(filter).connect(gain).connect(output);
    }
  }
  load() {
    this.loading ??= fetch(new URL('./billiards.wav', import.meta.url))
      .then((r) => {
        if (!r.ok) throw Error('Billiards audio unavailable');
        return r.arrayBuffer();
      })
      .then((data) => this.ctx.decodeAudioData(data))
      .then((buffer) => {
        this.buffer = buffer;
      })
      .catch(() => {
        this.loading = undefined;
      });
    return this.loading;
  }
  private play(e: Impact, at: number, scale: number) {
    if (this.voices.size >= 18) return;
    const ctx = this.ctx,
      source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    const [offset, duration] = slices[e.kind];
    const power = Math.sqrt(Math.min(1, e.speed / 2.4));
    source.buffer = this.buffer!;
    source.playbackRate.value = 0.94 + 0.1 * power + 0.038 * Math.sin(e.id * 2.4);
    gain.gain.value = (e.kind === 'pocket' ? 0.64 + 0.2 * power : 0.06 + 0.94 * power ** 1.3) * scale;
    pan.pan.value = clamp((e.x - 0.5) * 1.52);
    source.connect(gain).connect(pan).connect(this.room);
    this.voices.add(source);
    source.onended = () => {
      this.voices.delete(source);
      source.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
    source.start(at, offset, duration);
  }
  private rolling(pool: Pool) {
    let sum = 0,
      weighted = 0;
    if (pool.moving)
      for (const b of pool.balls) {
        if (b.potted) continue;
        const energy = b.vx * b.vx + b.vy * b.vy;
        sum += energy;
        weighted += energy * b.x;
      }
    const speed = Math.min(1, Math.sqrt(sum) / 2.5),
      ctx = this.ctx,
      now = ctx.currentTime;
    if (speed < 0.018) {
      if (this.roll) {
        this.roll.gain.gain.setTargetAtTime(0, now, 0.016);
        this.roll.source.stop(now + 0.08);
        this.roll = undefined;
      }
      return;
    }
    if (!this.roll) {
      const source = ctx.createBufferSource(),
        gain = ctx.createGain(),
        pan = ctx.createStereoPanner();
      source.buffer = this.buffer!;
      source.loop = true;
      source.loopStart = 1.7;
      source.loopEnd = 2.7;
      gain.gain.value = 0;
      source.connect(gain).connect(pan).connect(this.room);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        pan.disconnect();
      };
      source.start(now, 1.7);
      this.roll = { source, gain, pan };
    }
    this.roll.gain.gain.setTargetAtTime(0.095 * speed, now, 0.035);
    this.roll.pan.pan.setTargetAtTime(clamp(weighted / sum - 0.5), now, 0.06);
    this.roll.source.playbackRate.setTargetAtTime(0.58 + 0.64 * speed, now, 0.05);
  }
  // Returning false keeps the original effects available on older clients and during loading.
  update(pool: Pool, enabled: boolean) {
    const events = pool.impacts;
    if (!events) return false;
    const latest = events.at(-1)?.id ?? 0;
    if (latest < this.cursor) this.cursor = 0;
    const fresh = events.filter((e) => e.id > this.cursor);
    this.cursor = latest;
    if (!enabled) {
      this.stop();
      return true;
    }
    if (!this.buffer || this.ctx.state !== 'running') return false;
    this.rolling(pool);
    if (!fresh.length) return true;
    const start = this.ctx.currentTime;
    const scale = Math.min(1, 1.7 / Math.sqrt(fresh.length));
    for (const e of fresh) {
      const at = Math.max(this.next, start + Math.min(0.095, Math.max(0, e.at - fresh[0].at) / 1000));
      if (at > start + 0.135 && e.kind === 'hit') continue;
      this.play(e, at, scale);
      this.next = at + 0.008 + 0.005 * Math.sin(e.id * 3.8);
    }
    return true;
  }
  stop() {
    this.next = 0;
    this.roll?.source.stop();
    this.roll = undefined;
    for (const source of this.voices) source.stop();
    this.voices.clear();
  }
  dispose() {
    this.stop();
    this.room.disconnect();
  }
}
