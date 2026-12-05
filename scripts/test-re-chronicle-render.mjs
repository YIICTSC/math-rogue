import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const app = new URL(process.env.RC_APP_URL ?? 'http://127.0.0.1:5193/');
const output = process.env.QA_OUTPUT ?? '/tmp/re-chronicle-render';
const views = ['final', 'albedo', 'normal', 'depth', 'material', 'light', 'shadow', 'occlusion', 'haze', 'bloom'];
const fixture = new URL('/re-chronicle-render-check', app);
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 450 }, reducedMotion: 'reduce' });
  await page.route(fixture.href, route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><canvas width="640" height="360"></canvas>',
  }));
  await page.goto(fixture.href);
  const result = await page.evaluate(async names => {
    const folder = '/src/mini-games/re-chronicle/';
    const [{ openSchool }, { createChronicle }, { newChronicleProgress }] = await Promise.all([
      import(folder + 'renderSchool.js'),
      import(folder + 'simulation.ts'),
      import(folder + 'save.ts'),
    ]);
    const canvas = document.querySelector('canvas');
    const start = performance.now();
    const gallery = openSchool(canvas, null, false);
    const scene = createChronicle({
      ...newChronicleProgress(), room: 'basement', cleared: true, leap: true,
      akariJoined: true, hero: 'akari', relays: 1,
    });
    scene.tick = 180;
    scene.camera = 411;
    scene.player.x = 583;
    scene.player.y = 225;
    scene.star = { x: 614, y: 206, vx: 8, life: 13 };
    gallery.draw(scene);
    const renderedMs = Math.round(performance.now() - start);
    try {
      const images = names.map(name => ({ name, data: gallery.captureFrame(name) }));
      images.push({ name: 'final-4x', data: gallery.captureFrame('final', 4) });
      return { images, renderedMs };
    } finally {
      gallery.dispose();
    }
  }, views);
  const keys = new Set();
  for (const { name, data } of result.images) {
    const png = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
    assert.equal(png.toString('ascii', 12, 16), 'IHDR');
    assert.equal(png.readUInt32BE(16), name === 'final-4x' ? 2560 : 640);
    assert.equal(png.readUInt32BE(20), name === 'final-4x' ? 1440 : 360);
    await writeFile(join(output, `undercroft-${name}.png`), png);
    keys.add(data);
  }
  assert(keys.size >= 7, 'The major G-buffer and lighting views should contain distinct image data');
  console.log(`PASS 10 PixelCore views and 4x final. First draw CPU time: ${result.renderedMs} ms (SwiftShader).`);
} finally {
  await browser.close();
}
