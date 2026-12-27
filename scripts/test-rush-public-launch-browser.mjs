import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';
import { verifyRushTitleReel } from './fixtures/rush-title-reel.mjs';
import { chooseRushProblems, openRushLauncher, startRushMix } from './fixtures/rush-title-navigation.mjs';

const root = 'http://127.0.0.1:4479/';
const screenshots = process.env.QA_OUTPUT;
const engine = process.env.RUSH_TITLE_ENGINE === 'webkit' ? 'webkit' : 'chromium';
const full = process.env.RUSH_TITLE_FULL_QA === '1';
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
  browser = await (engine === 'webkit' ? webkit.launch() : chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  }));
  const drawings = new Set();
  const sizes = full ? [[1280,800],[320,568],[390,844],[393,852],[844,390],[568,320]] : [[1280,800],[390,844],[844,390]];

  for (const [width, height] of sizes) {
    const touch = width < 961;
    const context = await browser.newContext({
      viewport: { width, height }, locale: 'ja-JP', hasTouch: touch, isMobile: touch, serviceWorkers: 'block',
    });
    await context.route(/^https?:\/\//, route => {
      const url = new URL(route.request().url());
      const audio = /\.(mp3|ogg|wav|flac|opus|m4a|aac|mid|midi)$/i.test(url.pathname)||/(^|\/)(web-audio|bgm|bgm-new|sfx|audio)(\/|$)/i.test(url.pathname);
      return url.origin === new URL(root).origin && !audio ? route.continue() : route.abort();
    });
    await context.addInitScript(({ pocketKey, progress }) => {
      localStorage.setItem('pixel_spire_first_adventure_started_v1', 'true');
      localStorage.setItem('pixel_spire_student_profile_v1', JSON.stringify({ grade: '小学5年生', name: '', schoolYear: 2026 }));
      localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1', '1');
      localStorage.setItem('pixel_spire_language_mode_v1', 'JAPANESE');
      localStorage.setItem('pixel_spire_math_correct_count_v1', '0');
      localStorage.setItem('pixel_spire_clear_count_v1', '0');
      if (!localStorage.getItem(pocketKey)) localStorage.setItem(pocketKey, progress);
    }, { pocketKey, progress });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    const activate = button => touch ? button.tap() : button.click();
    const tile = page.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]');
    const library = page.getByRole('button', { name: '図鑑', exact: true });
    await page.goto(root, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('.asr-root').count(), 0);
    // Startup may paint the menu before its real web-play notice is ready.
    // Wait for the existing startup curtain before the helper acknowledges it.
    await page.locator('#startup-status').waitFor({ state: 'hidden', timeout: 90_000 });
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
    drawings.add(await verifyRushTitleReel(page,{width,height,output:screenshots,label:engine+'-'+width+'x'+height,full}));
    await activate(library);
    const unlocked = page.locator('[data-asr-library-entry="gym/pocket-breakout-v"]');
    await unlocked.waitFor();
    assert.equal(await unlocked.isDisabled(), false, 'Previously unlocked cabinet remains playable');
    const entries = page.locator('.asr-pocket-shelf-list [data-asr-library-entry]');
    const anonymous = page.locator('.asr-pocket-shelf-list [data-asr-locked=true]');
    const count = await entries.count();
    assert(count >= 217, 'All released Pocket games remain in the library');
    assert.equal(await anonymous.count(),count-1);
    assert.equal(await anonymous.locator('img').count(),0,'Undiscovered library cards never show a gameplay thumb');
    assert(await anonymous.evaluateAll(rows=>rows.every(row=>row.disabled&&row.dataset.asrLibraryEntry==='')));
    await activate(page.getByRole('button', { name: /タイトルへ/ }));
    await startRushMix(page, activate);
    await page.locator('.asr-native-cabinet[data-asr-phase=ready]').waitFor();
    await activate(page.getByRole('button', { name: '一時停止', exact: true }));
    if (screenshots) await page.screenshot({ path: join(screenshots, 'public-rush-' + width + '.png') });
    assert.equal(await page.evaluate(key => localStorage.getItem(key), pocketKey), progress);
    assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('pixel_spire_math_correct_count_v1'),localStorage.getItem('pixel_spire_clear_count_v1')]),['0','0']);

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
    console.log('PASS real title reel animation, stable layout, reduced motion and locked privacy',engine,width,height);
  }
  assert(drawings.size>1,'A fresh title entry selects a new randomized set');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
