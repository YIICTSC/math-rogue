// Exercise the real bundled audio service in a renderer. Force support for
// Opus to show Steam never asks for removed Web-only copies, even in a
// dedicated game soundtrack or with an accidental performance-mode flag.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const cacheDir = await mkdtemp(join(tmpdir(), 'steam-audio-paths-'));
const executablePath = process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
try {
  const all = ['web-audio/bgm-new/high-school/battle.ogg', 'web-audio/bgm/menu.ogg', 'web-audio/sfx/gakuro-vr/correct.ogg'];
  // dedicated, pixel, SFX: an omitted path must not be requested; a retained
  // path continues through the existing selection logic.
  for (const [platform, performanceMode, omitted, expected] of [
    ['steam', false, all, [false,false,false]],
    ['steam', true, all, [false,false,false]],
    ['steam', true, [all[0],all[2]], [false,true,false]],
    ['steam', true, [], [true,true,true]],
    ['steam', false, [], [true,false,false]],
    ['web', true, all, [true,true,true]],
    ['ios', false, all, [false,false,false]],
  ]) {
    const server = await createServer({
      configFile: false,
      cacheDir: join(cacheDir, platform + '-' + performanceMode),
      logLevel: 'error',
      optimizeDeps: { noDiscovery: true, entries: [] },
      define: {
        'import.meta.env.VITE_APP_PLATFORM': JSON.stringify(platform),
        'import.meta.env.VITE_WEB_PERFORMANCE_MODE': JSON.stringify(String(performanceMode)),
        'import.meta.env.VITE_STEAM_OMITTED_WEB_AUDIO': JSON.stringify(JSON.stringify(omitted)),
      },
      server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    });
    await server.listen();
    const page = await browser.newPage();
    try {
      await page.route('**/__steam-audio-paths', route => route.fulfill({ contentType: 'text/html', body: '<p>Steam audio path check</p>' }));
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/__steam-audio-paths`);
      const result = await page.evaluate(async () => {
        const { audioService: audio } = await import('/src/services/audioService.ts');
        // Bypass codec variability; the platform selection must win even when
        // Chromium is capable of Opus (which it normally is).
        audio.webOpusSupport = true;
        return {
          dedicated: audio.getWebBgmPaths('bgm-new/high-school/battle.mp3', true),
          pixel: audio.getWebBgmPaths('bgm/menu.mp3'),
          sfx: audio.getSfxPlaybackPaths('gakuro-vr/correct'),
        };
      });
      const containsWeb = paths => paths.some(value => value.includes('web-audio/'));
      const canonical = (paths, name) => paths.some(value => value.includes(name) && !value.includes('web-audio/'));
      assert.ok(canonical(result.dedicated, 'bgm-new/high-school/battle.mp3'));
      assert.ok(canonical(result.pixel, 'bgm/menu.mp3'));
      assert.ok(canonical(result.sfx, 'sfx/gakuro-vr/correct.mp3'));
      assert.deepEqual(Object.values(result).map(containsWeb), expected);
      console.log('PASS', platform, performanceMode, 'omitted', omitted.length, JSON.stringify(result));
    } finally {
      await page.close();
      await server.close();
    }
  }
} finally {
  await browser.close();
  await rm(cacheDir, { recursive: true, force: true, maxRetries: 3 });
}
