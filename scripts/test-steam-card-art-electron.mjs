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
      const canvas = document.createElement('canvas');
      canvas.width = 24;
      canvas.height = 24;
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return { name, width: image.naturalWidth, height: image.naturalHeight, pixels: canvas.toDataURL() };
    }));
  }, manifest.cardArt.sampleFiles);
  assert.ok(images.every(x => x.width > 0 && x.height > 0), 'Steam packaged card artwork did not decode');
  assert.equal(new Set(images.map(x => x.pixels)).size, images.length,
    'Packaged cards must render distinct images, including the unmapped-card fallback');
  console.log(JSON.stringify(images.map(({ pixels, ...image }) => image)));
  console.log('PASS: real packaged Steam EXE entry decoded each distinct card illustration from app.asar.');
} finally {
  await app?.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 3 });
}
