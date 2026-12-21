import { createContext, useContext } from 'react';

type Channel = 'bgm' | 'sfx';
type Levels = Record<Channel, number>;
type Outputs = Partial<Record<Channel, GainNode>>;

const zero: Levels = { bgm: 0, sfx: 0 };

/** One local set of buses for the native cabinet replacing the Rush shell. */
export class PocketNativeAudio {
  private readonly contexts = new Map<AudioContext, Outputs>();
  private audible = false;
  private musicAllowed = true;

  constructor(private readonly readLevels: () => Levels) {}

  setAudible(audible: boolean, musicAllowed = true) {
    if (this.audible === audible && this.musicAllowed === musicAllowed) return;
    this.audible = audible;
    this.musicAllowed = musicAllowed;
    this.refresh();
  }

  canPlayEffects() { return this.audible && this.level(this.readLevels().sfx) > 0; }

  refresh() {
    const levels = this.audible ? this.readLevels() : zero;
    for (const [context, outputs] of this.contexts) {
      if (context.state === 'closed') { this.contexts.delete(context); continue; }
      for (const channel of ['bgm', 'sfx'] as const) {
        const gain = outputs[channel]?.gain;
        if (gain) gain.value = this.level(channel === 'bgm' && !this.musicAllowed ? 0 : levels[channel]);
      }
    }
  }

  destination(context: AudioContext, channel: Channel): AudioNode {
    const outputs = this.contexts.get(context) ?? {};
    this.contexts.set(context, outputs);
    let bus = outputs[channel];
    if (!bus) {
      bus = context.createGain();
      bus.gain.value = 0;
      bus.connect(context.destination);
      outputs[channel] = bus;
    }
    bus.gain.value = this.audible && (channel === 'sfx' || this.musicAllowed) ? this.level(this.readLevels()[channel]) : 0;
    return bus;
  }

  private level(v: number) {
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
  }
}

export const PocketNativeAudioContext = createContext<PocketNativeAudio | null>(null);
export const usePocketNativeAudio = () => useContext(PocketNativeAudioContext);

export function nativeDestination(scope: PocketNativeAudio | null, ctx: AudioContext, channel: Channel = 'sfx'): AudioNode {
  return scope?.destination(ctx, channel) ?? ctx.destination;
}
