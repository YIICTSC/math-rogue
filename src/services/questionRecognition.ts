import { Capacitor } from '@capacitor/core';
import { hasNativeMicrophone, microphoneSessionId, nativeMicrophone } from './nativeMicrophone';

type BrowserResult = ArrayLike<{ transcript: string }> & { isFinal: boolean };
type BrowserRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<BrowserResult>; resultIndex: number }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
};
type BrowserHost = Window & {
  SpeechRecognition?: new () => BrowserRecognition;
  webkitSpeechRecognition?: new () => BrowserRecognition;
};

function recognitionError(code: string) {
  return Object.assign(new Error(code), { code });
}

export function recognizeQuestion(lang: string, signal: AbortSignal, onPartial: (text: string) => void): Promise<string[]> {
  if (signal.aborted) return Promise.reject(recognitionError('aborted'));

  if (Capacitor.isNativePlatform() && hasNativeMicrophone()) {
    const id = microphoneSessionId();
    const cancel = () => { void nativeMicrophone.cancelRecognition({ id }).catch(() => undefined); };
    signal.addEventListener('abort', cancel, { once: true });
    return nativeMicrophone.recognize({ id, lang }).then(({ alternatives }) => alternatives)
      .finally(() => signal.removeEventListener('abort', cancel));
  }

  const host: BrowserHost = window;
  const Recognition = host.SpeechRecognition ?? host.webkitSpeechRecognition;
  if (!Recognition) return Promise.reject(recognitionError('unavailable'));

  return new Promise((resolve, reject) => {
    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;

    let timer: number | undefined;
    const finish = (alternatives?: string[], code = 'no-speech') => {
      window.clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      recognition.onresult = recognition.onerror = recognition.onend = null;
      if (alternatives?.length) resolve(alternatives);
      else reject(recognitionError(code));
    };
    const stop = (code: string) => {
      finish(undefined, code);
      try { recognition.abort(); } catch { /* The browser may already have stopped. */ }
    };
    const abort = () => stop('aborted');
    recognition.onresult = event => {
      const result = event.results[event.resultIndex ?? 0];
      if (!result) return;
      const alternatives = Array.from(result, item => item.transcript.trim()).filter(Boolean);
      onPartial(alternatives[0] ?? '');
      if (result.isFinal) finish(alternatives);
    };
    recognition.onerror = event => finish(undefined, event.error);
    recognition.onend = () => finish();
    signal.addEventListener('abort', abort, { once: true });
    timer = window.setTimeout(() => stop('no-speech'), 20_000);
    try { recognition.start(); } catch { finish(undefined, 'start-failed'); }
  });
}
