import assert from 'node:assert/strict';
import { dismissWebPlayLimitNotice } from './fixtures/web-play-limit-notice.mjs';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';

const profileKey = 'pixel_spire_student_profile_v1';
const startedKey = 'pixel_spire_first_adventure_started_v1';
const rankingKey = 'learning_rogue_online_ranking_profile_v1';
const declineKey = 'learning_rogue_online_ranking_initial_prompt_declined_v1';
const rankingModal = '[data-gamepad-initial-scope="online-profile-register"]';
const gradeModal = '[data-gamepad-initial-scope="student-grade"]';
const firstTitle = '[data-first-adventure-title]';
const firstAction = '[data-first-adventure-action]';
const output = process.env.FIRST_ADVENTURE_SCREENSHOTS;
if (output) await mkdir(output, { recursive: true });
const server = await createServer({
  cacheDir: process.env.RANKING_GRADE_VITE_CACHE || 'node_modules/.vite-ranking-grade-qa',
  optimizeDeps: { entries: ['index.html'] },
  define: {
    'import.meta.env.VITE_RANKING_API_URL': JSON.stringify('http://ranking-grade.invalid'),
    'import.meta.env.VITE_ENABLE_DEBUG_FEATURES': '"false"',
  },
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
});
let browser;
const cases = [
  { ui: 'JAPANESE', grade: '小学1年生', picker: '日本語', skip: true, touch: true, narrow: true },
  { ui: 'HIRAGANA', grade: '小学2年生', picker: '日本語', skip: true, touch: true },
  { ui: 'JAPANESE', grade: '小学3年生', picker: '日本語', skip: true, manual: true, settings: true },
  { ui: 'ENGLISH', grade: 'Grade 3', picker: 'English', skip: true, touch: true },
  { ui: 'JAPANESE', grade: '小学4年生', picker: '日本語', skip: false, landscape: true, touch: true, settings: true },
  { ui: 'ENGLISH', grade: 'Grade 4', picker: 'English', skip: false, touch: true },
  { ui: 'JAPANESE', grade: '小学3年生', skip: true, gradeOnly: true },
];
const requestedCases = process.env.RANKING_GRADE_TEST_CASES?.split(',').map(Number);

try {
  await server.listen();
  const url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const [index, spec] of cases.entries()) {
    if (requestedCases && !requestedCases.includes(index)) continue;
    const context = await browser.newContext({
      viewport: spec.landscape ? { width: 568, height: 320 } : spec.narrow ? { width: 320, height: 568 } : spec.touch ? { width: 390, height: 844 } : { width: 1200, height: 760 },
      hasTouch: !!spec.touch,
      serviceWorkers: 'block',
      locale: spec.ui === 'ENGLISH' ? 'en-US' : 'ja-JP',
    });
    try {
      const page = await context.newPage(), errors = [], writes = [];
      page.setDefaultTimeout(85000);
      page.on('pageerror', error => errors.push(error.message));
      await page.route(/^https:\/\//, route => route.abort());
      await page.route('http://ranking-grade.invalid/**', route => {
        if (!['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) writes.push(route.request().method());
        return route.fulfill({ status: 503, json: { error: 'Isolated ranking fixture' } });
      });
      await page.addInitScript(({ui, selector, profileKey, prefilledGrade}) => {
        localStorage.setItem('pixel_spire_language_mode_v1', ui);
        if (prefilledGrade && !localStorage.getItem(profileKey)) localStorage.setItem(profileKey, JSON.stringify({grade:prefilledGrade}));
        window.__rankingGradePromptSeen = false;
        new MutationObserver(() => {
          if (document.querySelector(selector)) window.__rankingGradePromptSeen = true;
        }).observe(document, { childList: true, subtree: true });
      }, { ui: spec.ui, selector: rankingModal, profileKey, prefilledGrade: spec.gradeOnly ? spec.grade : null });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      const grade = page.locator(gradeModal), online = page.locator(rankingModal);
      const act = locator => spec.touch ? locator.tap() : locator.click();
      const title = page.locator(firstTitle), adventure = title.locator(firstAction);
      await adventure.waitFor();
      await page.locator('#startup-status').waitFor({ state: 'detached' });
      await dismissWebPlayLimitNotice(page);
      assert.equal(await grade.count(), 0, 'Grade setup must not cover the first title');
      assert.equal(await online.count(), 0);
      const firstToolbar = title.locator('.start-menu-toolbar button');
      const toolbar = page.locator('.start-menu-toolbar button');
      assert.equal(await firstToolbar.count(), 3);
      const triggerInstall = async () => page.evaluate(() => {
        const event = new Event('beforeinstallprompt', {cancelable:true});
        event.prompt = async () => { window.__installPromptCalls = (window.__installPromptCalls || 0) + 1; };
        event.userChoice = Promise.resolve({ outcome:'dismissed', platform:'web' });
        window.dispatchEvent(event);
      });
      await triggerInstall();
      await firstToolbar.nth(3).waitFor();
      const themes = title.locator('.start-menu-theme-switch button');
      assert.equal(await themes.count(), 3);
      assert.equal(await themes.nth(0).getAttribute('aria-pressed'), 'true');
      const wanted = spec.landscape ? 2 : spec.settings ? 1 : 0;
      for (const index of [1, 2, 0, wanted]) {
        await act(themes.nth(index));
        assert.deepEqual(await themes.evaluateAll(buttons => buttons.map(b => b.getAttribute('aria-pressed'))),
          [0,1,2].map(i => String(i === index)));
        const theme = ['elementary','high-school','magic'][index];
        await page.waitForFunction(expected => localStorage.getItem('learning-rogue-visual-theme') === expected, theme);
        const titleClass = (await title.getAttribute('class')) || '';
        assert.equal(titleClass.includes('start-menu-high-school'), index === 1);
        assert.equal(titleClass.includes('start-menu-magic'), index === 2);
      }
      assert.equal(await title.getByRole('button').count(), 8);
      assert.equal(await title.getByRole('link').count(), 0);
      assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key) || '{}').grade ?? null, profileKey), spec.gradeOnly ? spec.grade : null);
      assert.equal(await page.evaluate(key => localStorage.getItem(key), startedKey), null, 'Grade alone is not adventure progress');
      const bounds = async button => {
        const b = await button.boundingBox(), viewport = page.viewportSize();
        assert(b && b.width > 0 && b.height > 0 && b.x >= 0 && b.y >= 0
          && b.x + b.width <= viewport.width + 1 && b.y + b.height <= viewport.height + 1,
          JSON.stringify({viewport, b, label: await button.textContent()}));
        return b;
      };
      const cta = await bounds(adventure), toolbarRects = [], themeRects = [];
      for (const button of await firstToolbar.all()) toolbarRects.push(await bounds(button));
      for (const button of await themes.all()) themeRects.push(await bounds(button));
      assert(cta.height >= 44 && themeRects.every(b => b.y + b.height <= cta.y));
      assert(toolbarRects.every(b => b.y + b.height <= themeRects[0].y));
      if (output) {
        await page.evaluate(async () => await Promise.all([...document.querySelectorAll('.start-menu-root > div[style*="background-image"]')].map(node => {
          const url = getComputedStyle(node).backgroundImage.match(/^url\("(.*)"\)$/)?.[1];
          if (!url) return;
          const image = new Image(); image.src = url; return image.decode().catch(() => {});
        })));
        await page.screenshot({path: join(output, 'first-title-' + index + '.png'), animations:'disabled'});
      }
      if (spec.settings) {
        await act(firstToolbar.nth(3));
        const settings = page.locator('.app-settings-modal');
        await settings.waitFor();
        await act(settings.locator('[data-gamepad-back]'));
        await settings.waitFor({state:'detached'});
        await adventure.waitFor();
        assert.equal(await grade.count(), 0, 'Settings must not consume first title');
        await act(adventure);
        const cancel = grade.getByRole('button', {name:'戻る', exact:true});
        await act(cancel);
        await grade.waitFor({state:'detached'});
        await adventure.waitFor();
      }
      if (spec.touch) await adventure.tap();
      else { await adventure.focus(); await page.keyboard.press('Enter'); }
      if (!spec.gradeOnly) {
        await act(grade.getByRole('button', { name: spec.picker, exact: true }));
        const order = parseInt(spec.grade.match(/\d/)[0], 10) - 1;
        await act(grade.locator('[data-gamepad-zone="student-grade-options"][data-gamepad-order="' + order + '"]'));
      }
      await grade.waitFor({ state: 'detached' });
      const mode = page.locator('[data-gamepad-initial-scope^="mode-selection-"]');
      await mode.waitFor();
      assert.equal(await page.evaluate(key => localStorage.getItem(key), startedKey), 'true');
      if (wanted === 2) assert.match(await mode.getAttribute('style'), /magic-selection-entrance/);
      assert.equal(await online.count(), 0, 'Ranking must not interrupt the first adventure');
      assert.equal(await title.count(), 0);
      await act(mode.getByRole('button', {name: spec.ui === 'ENGLISH' ? 'Back' : spec.ui === 'HIRAGANA' ? 'もどる' : '戻る', exact:true}).last());
      await page.locator('.start-menu-title').waitFor();
      assert.equal(await title.count(), 0, 'Returning from adventure restores full title');
      const returningThemes = page.locator('.start-menu-theme-switch button');
      assert.equal(await returningThemes.count(), 3);
      assert.equal(await returningThemes.nth(wanted).getAttribute('aria-pressed'), 'true');
      assert.equal(await toolbar.count(), 4);
      for (const [index, button] of (await toolbar.all()).entries())
        assert.deepEqual(await bounds(button), toolbarRects[index], 'Toolbar position and size remain unchanged');

      if (output && spec.manual) await page.screenshot({path: join(output, 'returning-title.png')});
      const state = () => page.evaluate(({profileKey, rankingKey, declineKey}) => ({
        grade: JSON.parse(localStorage.getItem(profileKey) ?? '{}').grade,
        ranking: localStorage.getItem(rankingKey),
        decline: localStorage.getItem(declineKey),
        shown: window.__rankingGradePromptSeen,
      }), {profileKey, rankingKey, declineKey});
      if (spec.skip) {
        // Effects and the observer both settle before checking that no dialog flashed.
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.deepEqual(await state(), { grade: spec.grade, ranking: null, decline: null, shown: false });
        assert.equal(await online.count(), 0);
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.locator('.start-menu-title').waitFor();
        assert.equal(await title.count(), 0, 'Reload retains the full title');
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.deepEqual(await state(), { grade: spec.grade, ranking: null, decline: null, shown: false });
        if (spec.manual) {
          await act(page.getByRole('button', { name: '記録', exact: true }).first());
          await act(page.getByRole('button', { name: '公開名を決める', exact: true }));
          await online.waitFor();
          assert.equal((await state()).ranking, null);
        }
      } else {
        await online.waitFor();
        assert.deepEqual(await state(), { grade: spec.grade, ranking: null, decline: null, shown: true });
      }
      assert.deepEqual(writes, []);
      assert.deepEqual(errors, []);
      console.log('PASS first-title → grade → adventure → full title:', spec.ui, spec.grade, spec.skip ? 'initial setup skipped with no profile or opt-out written' : 'initial setup offered', spec.manual ? 'and manual settings still accessible' : '');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await server.close();
}
