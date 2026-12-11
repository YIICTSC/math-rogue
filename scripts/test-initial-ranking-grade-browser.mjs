import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';

const profileKey = 'pixel_spire_student_profile_v1';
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
  { ui: 'JAPANESE', grade: '小学1年生', picker: '日本語', skip: true, touch: true },
  { ui: 'HIRAGANA', grade: '小学2年生', picker: '日本語', skip: true, touch: true },
  { ui: 'JAPANESE', grade: '小学3年生', picker: '日本語', skip: true, manual: true, settings: true },
  { ui: 'ENGLISH', grade: 'Grade 3', picker: 'English', skip: true, touch: true },
  { ui: 'JAPANESE', grade: '小学4年生', picker: '日本語', skip: false, landscape: true, touch: true, settings: true },
  { ui: 'ENGLISH', grade: 'Grade 4', picker: 'English', skip: false, touch: true },
];
const requestedCases = process.env.RANKING_GRADE_TEST_CASES?.split(',').map(Number);

try {
  await server.listen();
  const url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const [index, spec] of cases.entries()) {
    if (requestedCases && !requestedCases.includes(index)) continue;
    const context = await browser.newContext({
      viewport: spec.landscape ? { width: 740, height: 360 } : spec.touch ? { width: 390, height: 844 } : { width: 1200, height: 760 },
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
      await page.addInitScript(({ui, selector}) => {
        localStorage.setItem('pixel_spire_language_mode_v1', ui);
        window.__rankingGradePromptSeen = false;
        new MutationObserver(() => {
          if (document.querySelector(selector)) window.__rankingGradePromptSeen = true;
        }).observe(document, { childList: true, subtree: true });
      }, { ui: spec.ui, selector: rankingModal });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      const grade = page.locator(gradeModal), online = page.locator(rankingModal);
      const act = locator => spec.touch ? locator.tap() : locator.click();
      const title = page.locator(firstTitle), adventure = title.locator(firstAction);
      await adventure.waitFor();
      await page.locator('#startup-status').waitFor({ state: 'detached' });
      assert.equal(await grade.count(), 0, 'Grade setup must not cover the first title');
      assert.equal(await online.count(), 0);
      assert.equal(await title.getByRole('button').count(), 2);
      assert.equal(await title.getByRole('link').count(), 0);
      assert.equal(await page.evaluate(() => localStorage.getItem('pixel_spire_student_profile_v1')), null);
      for (const button of await title.getByRole('button').all()) {
        const b = await button.boundingBox();
        const viewport = page.viewportSize();
        assert(b && b.height >= 44 && b.x >= 0 && b.y >= 0
          && b.x + b.width <= viewport.width + 1 && b.y + b.height <= viewport.height + 1,
          JSON.stringify({viewport, b, label: await button.textContent()}));
      }
      if (output) await page.screenshot({path: join(output, 'first-title-' + index + '.png')});
      if (spec.settings) {
        await act(title.locator('.start-menu-toolbar button'));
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
      await act(grade.getByRole('button', { name: spec.picker, exact: true }));
      const order = parseInt(spec.grade.match(/\d/)[0], 10) - 1;
      await act(grade.locator('[data-gamepad-zone="student-grade-options"][data-gamepad-order="' + order + '"]'));
      await grade.waitFor({ state: 'detached' });
      const mode = page.locator('[data-gamepad-initial-scope^="mode-selection-"]');
      await mode.waitFor();
      assert.equal(await online.count(), 0, 'Ranking must not interrupt the first adventure');
      assert.equal(await title.count(), 0);
      await act(mode.getByRole('button', {name: spec.ui === 'ENGLISH' ? 'Back' : spec.ui === 'HIRAGANA' ? 'もどる' : '戻る', exact:true}).last());
      await page.locator('.start-menu-title').waitFor();
      assert.equal(await title.count(), 0, 'Returning from adventure restores full title');
      assert.equal(await page.locator('.start-menu-theme-switch button').count(), 3);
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
