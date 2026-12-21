import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { chooseRushProblems, openRushLauncher, startRushMix } from './fixtures/rush-title-navigation.mjs';

const root = 'http://127.0.0.1:4479/';
const screenshots = process.env.QA_OUTPUT;
const pocketKey = 'learning-rogue:licensed-pocket-wave:v1';
const progress = JSON.stringify({ v: 1, entries: { 'gym/pocket-breakout-v': { best: 7 } } });
const server = spawn(process.execPath, ['./node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1',
  '--port', '4479', '--strictPort'], { stdio: ['ignore', 'inherit', 'inherit'] });
let browser;

try {
  for (let attempt = 0; attempt < 120; attempt++) {
    if ((await fetch(root).catch(() => null))?.ok) break;
    assert.equal(server.exitCode, null, 'Production preview unexpectedly exited');
    if (attempt === 119) throw Error('Production preview was not reachable');
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (screenshots) await mkdir(screenshots, { recursive: true });
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  for (const [width, height] of [[1280, 800], [390, 844], [844, 390]]) {
    const touch = width < 961;
    const context = await browser.newContext({
      viewport: { width, height }, locale: 'ja-JP', hasTouch: touch, isMobile: touch, serviceWorkers: 'block',
    });
    await context.route(/^https?:\/\//, route =>
      new URL(route.request().url()).origin === new URL(root).origin ? route.continue() : route.abort());
    await context.addInitScript(({ pocketKey, progress }) => {
      localStorage.setItem('pixel_spire_first_adventure_started_v1', 'true');
      localStorage.setItem('pixel_spire_student_profile_v1', JSON.stringify({ grade: '小学5年生', name: '', schoolYear: 2026 }));
      localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1', '1');
      localStorage.setItem('pixel_spire_language_mode_v1', 'JAPANESE');
      if (!localStorage.getItem(pocketKey)) localStorage.setItem(pocketKey, progress);
    }, { pocketKey, progress });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    const activate = button => touch ? button.tap() : button.click();
    const tile = page.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]');
    const library = page.getByRole('button', { name: '図鑑', exact: true });
    await page.goto(root, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('.asr-root').count(), 0);
    await openRushLauncher(page, activate);

    const ids = await page.locator('.mini-launch-grid button[data-mini-game-id]')
      .evaluateAll(elements => elements.map(element => element.dataset.miniGameId));
    assert.equal(ids.filter(id => id === 'AFTER_SCHOOL_RUSH').length, 1);
    assert(ids.indexOf('GAKURO_ISLAND') >= 0);
    assert.equal(ids[ids.indexOf('GAKURO_ISLAND') + 1], 'AFTER_SCHOOL_RUSH');
    const icon = await tile.locator('img').evaluate(async image => {
      await image.decode();
      return [new URL(image.src).pathname.split('/').at(-1), image.naturalWidth, image.naturalHeight];
    });
    assert.deepEqual(icon, ['menu-icon-arduboy.webp', 256, 256]);

    // Hold the real lazy chunk on mobile so the loading/back route is exercised
    // through the public selector even when the network is already warm.
    if (width === 390) {
      let release;
      let intercepted = false;
      const loading = new Promise(resolve => { release = resolve; });
      const chunk = /\/AfterSchoolRush-[\w-]+\.js(?:\?.*)?$/i;
      const holdChunk = async route => {
        intercepted = true;
        await loading;
        // Choosing Back may cancel the held request before the route resumes.
        await route.continue().catch(error => {
          if (!/already handled|Invalid InterceptionId|Target closed/i.test(error.message)) throw error;
        });
      };
      await page.route(chunk, holdChunk);
      try {
        await activate(tile);
        await chooseRushProblems(page, activate);
        const waiting = page.locator('[data-rush-loading]');
        await waiting.waitFor();
        for (let attempt = 0; attempt < 30 && !intercepted; attempt++) await page.waitForTimeout(100);
        assert(intercepted, 'The production Rush chunk is held by the loading fixture');
        assert.match(await waiting.getByRole('status').innerText(), /ミニゲームラッシュ/);
        await activate(waiting.getByRole('button', { name: 'ミニゲームに戻る', exact: true }));
        await tile.waitFor();
      } finally {
        await page.unroute(chunk, holdChunk);
        release();
      }
    }

    await activate(tile);
    await chooseRushProblems(page, activate);
    await activate(library);
    const unlocked = page.locator('[data-asr-library-entry="gym/pocket-breakout-v"]');
    await unlocked.waitFor();
    assert.equal(await unlocked.isDisabled(), false, 'Previously unlocked cabinet remains playable');
    await activate(page.getByRole('button', { name: /タイトルへ/ }));
    await startRushMix(page, activate);
    await page.locator('.asr-native-cabinet[data-asr-phase=ready]').waitFor();
    await activate(page.getByRole('button', { name: '一時停止', exact: true }));
    if (screenshots) await page.screenshot({ path: join(screenshots, 'public-rush-' + width + '.png') });
    assert.equal(await page.evaluate(key => localStorage.getItem(key), pocketKey), progress);

    if (width === 1280) {
      await page.goto(root + '?adminDebug=1', { waitUntil: 'domcontentloaded' });
      const debugMenu = page.getByRole('button', { name: 'デバッグメニュー', exact: true });
      await debugMenu.click();
      await page.locator('[data-debug-card]').first().waitFor();
      assert.equal(await page.locator('[data-debug-rush-first-launch], [data-debug-rush-launch]').count(), 0);
      assert.equal(await page.getByRole('button', { name: 'ミニゲームラッシュで遊ぶ', exact: true }).count(), 0);
    }
    await context.close();
    console.log('PASS public Rush placement, icon, problem selection, retained save and Mix launch', width, height);
  }
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
