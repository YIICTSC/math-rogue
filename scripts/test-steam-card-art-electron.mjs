import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { _electron } from 'playwright';

const root = path.resolve('release/steam');
const manifest = JSON.parse(await readFile(path.join(root, 'build-manifest.json'), 'utf8'));
const executablePath = path.join(root, 'win-unpacked', 'LearningRogue.exe');
const profile = await mkdtemp(path.join(os.tmpdir(), 'learning-rogue-steam-card-'));
let app;
try {
  app = await _electron.launch({ executablePath, args: ['--user-data-dir=' + profile], timeout: 90_000 });
  const page = await app.firstWindow();
  await page.waitForFunction(() => window.learningRogue?.isElectron === true
    && document.querySelector('.start-menu-actions button'), null, { timeout: 90_000 });
  assert.match(page.url(), /^file:.*\/resources\/app\.asar\/dist\/index\.html/);

  const images = await page.evaluate(async files => {
    return Promise.all(files.map(async name => {
      const image = new Image();
      image.src = './card-illustrations/' + encodeURIComponent(name) + '?v=20260801-english-stable-card-art';
      await image.decode();
      const local = new URL(image.currentSrc);
      if (local.protocol !== 'file:' || decodeURIComponent(local.pathname.split('/').at(-1)) !== name) {
        throw new Error('Unexpected Steam card illustration URL for ' + name);
      }
      return { name, width: image.naturalWidth, height: image.naturalHeight };
    }));
  }, manifest.cardArt.sampleFiles);
  assert.ok(images.every(x => x.width > 0 && x.height > 0), 'Steam packaged card artwork did not decode');
  // Electron resolves app.asar with its own FS; compare real files here rather
  // than reading pixels from a canvas (file: URLs can taint a canvas).
  const digests = await app.evaluate(async ({ app }, files) => {
    const fs = process.getBuiltinModule('node:fs').promises;
    const path = process.getBuiltinModule('node:path');
    const { createHash } = process.getBuiltinModule('node:crypto');
    return Promise.all(files.map(name => fs.readFile(path.join(app.getAppPath(), 'dist', 'card-illustrations', name))
      .then(bytes => createHash('sha256').update(bytes).digest('hex'))));
  }, manifest.cardArt.sampleFiles);
  assert.equal(new Set(digests).size, images.length,
    'Packaged cards must use distinct images, including the unmapped-card fallback');
  console.log(JSON.stringify(images));
  console.log('PASS: real packaged Steam EXE entry decoded each distinct card illustration from app.asar.');
  assert.equal(await app.evaluate(({ app }) => app.getVersion()), manifest.version,
    'Packaged Electron version differs from the reviewed release metadata');
  const audioSamples = ['bgm/menu.mp3', 'bgm-new/high-school/battle.mp3', 'sfx/gakuro-vr/correct.mp3'];
  const retained = new Set([...manifest.audioOptimization.files, ...manifest.audioOptimization.retained].map(file => file.canonical));
  assert.ok(audioSamples.every(file => retained.has(file)), 'Runtime audio proof is missing canonical sample paths');
  const retainedDifferent = manifest.audioOptimization.retained.find(file => file.reason === 'different-or-unverified-audio');
  if (retainedDifferent) audioSamples.push(retainedDifferent.retained);

  // Check the shipped module itself (not just a Vite test's injected flags).
  const vite = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'));
  const compiled = Object.values(vite).find(entry => /^assets\/game-audio-[^/]+\.js$/.test(entry.file))?.file;
  const omittedBgm = manifest.audioOptimization.files.find(entry => /^bgm(?:-new)?\//.test(entry.canonical));
  const retainedBgm = manifest.audioOptimization.retained.find(entry => /^bgm(?:-new)?\//.test(entry.canonical ?? ''));
  assert.ok(compiled && omittedBgm, 'Missing compiled audio chunk or genuine removed BGM proof');
  const builtRoutes = await page.evaluate(async ({compiled, omitted, kept}) => {
    const audioChunk = await import(new URL('./' + compiled, location.href).href);
    const service = Object.values(audioChunk).find(value => value && typeof value.getWebBgmPaths === 'function' && typeof value.getSfxPlaybackPaths === 'function');
    if (!service) throw new Error('Could not identify the packaged audio service');
    const previous = service.webOpusSupport;
    try {
      service.webOpusSupport = true;
      return { omitted:service.getWebBgmPaths(omitted,true), kept:kept ? service.getWebBgmPaths(kept,true) : [] };
    } finally { service.webOpusSupport = previous; }
  }, {compiled, omitted:omittedBgm.canonical, kept:retainedBgm?.canonical});
  assert.ok(builtRoutes.omitted.some(value=>value.includes(omittedBgm.canonical)));
  assert.ok(builtRoutes.omitted.every(value=>!value.includes('web-audio/')), 'Packaged audio still references its removed alternate');
  if(retainedBgm) assert.ok(builtRoutes.kept.some(value=>value.includes(retainedBgm.retained)), 'Packaged audio lost a distinct/unverified alternate');
  console.log('PASS: actual packaged audio-service chooses the exact omitted/retained BGM routes.');
  const decodedAudio = await page.evaluate(async paths => {
    const verified = [];
    for (const name of paths) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.muted = true; // prove media playback, without disturbing game BGM
      const local = new URL('./' + name.split('/').map(encodeURIComponent).join('/'), location.href);
      try {
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('Timed out decoding ' + name)), 15_000);
          audio.addEventListener('canplay', () => { clearTimeout(timeout); resolve(); }, { once: true });
          audio.addEventListener('error', () => { clearTimeout(timeout); reject(new Error('Unable to decode ' + name)); }, { once: true });
          audio.src = local.href;
          audio.load();
        });
        if (!Number.isFinite(audio.duration) || audio.duration <= 0 || audio.currentSrc !== local.href) {
          throw new Error('Unexpected native local audio URL or duration: ' + name);
        }
        await audio.play();
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => { clearInterval(check); reject(new Error('No playback time advance: ' + name)); }, 5_000);
          const check = setInterval(() => {
            if (audio.currentTime > 0 || audio.ended) { clearTimeout(timeout); clearInterval(check); resolve(); }
          }, 10);
          audio.addEventListener('error', () => { clearTimeout(timeout); clearInterval(check); reject(new Error('Playback error ' + name)); }, { once: true });
        });
        verified.push({ name, duration: audio.duration, currentTime: audio.currentTime });
      } finally {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
    }
    return verified;
  }, audioSamples);
  assert.ok(decodedAudio.every(file => file.duration > 0 && file.currentTime > 0));
  console.log('PASS: exact packaged original BGM (old, new) and sound effect decoded and played in Electron:', JSON.stringify(decodedAudio));
} finally {
  await app?.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 3 });
}
