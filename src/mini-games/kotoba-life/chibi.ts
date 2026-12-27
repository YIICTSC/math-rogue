import type { CharacterId, NpcId } from './data';

type Cast = CharacterId | NpcId;
// Web Audio raises pitch and tempo together. Compensate in the existing
// synthesis call so each actor's pace stays independent of their register.
type Profile = [voice: 'mio' | 'yamato', tempo: number, playbackRate: number];
export const cast: Record<Cast, Profile> = {
  mugi:    ['yamato', .80, 1.09],
  momo:    ['mio',   1.12, 1.21],
  sora:    ['yamato',1.18, 1.27],
  kohaku:  ['mio',    .87, 1.06],
  pico:    ['mio',   1.16,  .96],
  bakery:  ['mio',    .95,  .85],
  florist: ['yamato',1.03,  .97],
  station: ['yamato', .86,  .82],
};

export type TutorialAccentScope = 'card-club-all' | 'traditional-table-guide' | 'card-club-beginner';

type Clip = {audio: Float32Array; sampleRate: number; rate: number};
export class KotobaSpeaker {
  private worker?: Worker;
  private workerKind?: 'legacy' | 'beginner';
  private serial = 0;
  private cancel?: () => void;

  dispose() {
    this.cancel?.();
    this.worker?.terminate();
    this.worker = undefined;
    this.workerKind = undefined;
  }

  render(actor: Cast, text: string, signal: AbortSignal, context?: string, accentScope?: TutorialAccentScope): Promise<Clip | null> {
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
        const kind=accentScope==='card-club-beginner'?'beginner':'legacy';
        // The new scope has a distinct URL so an already cached legacy worker
        // cannot silently ignore it. Keep only one worker/model alive at a time.
        if(this.worker&&this.workerKind!==kind){this.worker.terminate();this.worker=undefined;}
        const worker = this.worker ??= new Worker(
          import.meta.env.BASE_URL + (kind==='beginner'?'kotoba-chibi/card-club-beginner-worker-v2.js':'kotoba-chibi/worker.js'), {type:'module'}
        );
        this.workerKind=kind;
        worker.onerror = worker.onmessageerror = () => this.dispose();
        worker.onmessage = ({data}) => {
          if (data.id !== id || signal.aborted) return;
          if (!data.audio?.length || !data.sampleRate) return this.dispose();
          finish({audio:data.audio, sampleRate:data.sampleRate, rate});
        };
        worker.postMessage({id, text, voice, speed:tempo / rate, context, ...(accentScope?{accentScope}:{})});
      } catch {
        this.dispose();
      }
    });
  }
}
