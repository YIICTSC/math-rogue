import { load } from './js/tts.mjs';

let model;
let newest;
self.onmessage = async ({ data: { id, text, voice, speed } }) => {
  newest = id;
  try {
    model ??= load('chibi-tts', { base: new URL('.', import.meta.url).href });
    const speaker = await model;
    if (id !== newest) return;
    const { audio, sampleRate } = speaker.speak(text, { voice, speed });
    self.postMessage({ id, audio, sampleRate }, [audio.buffer]);
  } catch {
    self.postMessage({ id, failed: true });
  }
};
