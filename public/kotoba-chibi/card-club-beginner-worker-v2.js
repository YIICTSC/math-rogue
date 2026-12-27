import { load } from './js/tts.mjs';
// Distinct URL for existing cache-first PWA installations. No duplicate model files.
import { contextualReader } from './card-club-beginner-accent-context-v2.mjs';

let model;
let newest;
self.onmessage = async ({ data: { id, text, voice, speed, context, accentScope } }) => {
  newest = id;
  try {
    model ??= load('chibi-tts', { base: new URL('.', import.meta.url).href });
    const speaker = await model;
    if (id !== newest) return;
    const originalReader = speaker.reader;
    // Only a synchronous, checked original sentence/reading pair can alter layer 1.
    // Restore the pinned default reader even if synthesis rejects the input.
    speaker.reader = contextualReader(originalReader, text, context, accentScope==='card-club-beginner'?accentScope:undefined);
    try {
      const { audio, sampleRate } = speaker.speak(text, { voice, speed });
      self.postMessage({ id, audio, sampleRate }, [audio.buffer]);
    } finally {
      speaker.reader = originalReader;
    }
  } catch {
    self.postMessage({ id, failed: true });
  }
};
