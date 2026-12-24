import type { CharacterId, NpcId } from './data';

type Cast = CharacterId | NpcId;
// Model speed compensates for the pitch change introduced by Web Audio playback.
export const cast: Record<Cast, ['mio' | 'yamato', number, number]> = {
  mugi: ['yamato', .89, 1.06],
  momo: ['mio', 1.08, 1.14],
  sora: ['yamato', 1.12, 1.16],
  kohaku: ['mio', .92, 1.04],
  pico: ['mio', 1.05, .96],
  bakery: ['mio', .98, 1],
  florist: ['yamato', 1.02, 1],
  station: ['yamato', .9, .94],
};

type Clip = {audio: Float32Array; sampleRate: number; rate: number};
export class KotobaSpeaker {
  private worker?: Worker;
  private serial = 0;
  private cancel?: () => void;

  dispose() {
    this.cancel?.();
    this.worker?.terminate();
    this.worker = undefined;
  }

  render(actor: Cast, text: string, signal: AbortSignal): Promise<Clip | null> {
    this.cancel?.();
    if (signal.aborted) return Promise.resolve(null);
    return new Promise(resolve => {
      const id = ++this.serial;
      const [voice, tempo, rate] = cast[actor];
      const finish = (clip: Clip | null) => {
        clearTimeout(timer);
        signal.removeEventListener('abort', cancel);
        this.cancel = undefined;
        resolve(clip);
      };
      const cancel = () => finish(null);
      const timer = setTimeout(() => this.dispose(), 8000);
      this.cancel = cancel;
      signal.addEventListener('abort', cancel, {once:true});
      try {
        const worker = this.worker ??= new Worker(
          import.meta.env.BASE_URL + 'kotoba-chibi/worker.js', {type:'module'}
        );
        worker.onerror = worker.onmessageerror = () => this.dispose();
        worker.onmessage = ({data}) => {
          if (data.id !== id || signal.aborted) return;
          if (!data.audio?.length || !data.sampleRate) return this.dispose();
          finish({audio:data.audio, sampleRate:data.sampleRate, rate});
        };
        worker.postMessage({id, text, voice, speed:tempo / rate});
      } catch {
        this.dispose();
      }
    });
  }
}
