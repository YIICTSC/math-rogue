import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const profileKey = 'pixel_spire_student_profile_v1';
const rankingKey = 'learning_rogue_online_ranking_profile_v1';
const declineKey = 'learning_rogue_online_ranking_initial_prompt_declined_v1';
const rankingModal = '[data-gamepad-initial-scope="online-profile-register"]';
const gradeModal = '[data-gamepad-initial-scope="student-grade"]';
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
  { ui: 'JAPANESE', grade: '小学3年生', picker: '日本語', skip: true, manual: true },
  { ui: 'ENGLISH', grade: 'Grade 3', picker: 'English', skip: true, touch: true },
  { ui: 'JAPANESE', grade: '小学4年生', picker: '日本語', skip: false },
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
      viewport: spec.touch ? { width: 390, height: 844 } : { width: 1200, height: 760 },
      hasTouch: !!spec.touch,
      locale: spec.ui === 'ENGLISH' ? 'en-US' : 'ja-JP',
    });
    try {
      const page = await context.newPage(), errors = [], writes = [];
      page.setDefaultTimeout(85000);
      page.on('pageerror', error => errors.push(error.message));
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
      await act(grade.getByRole('button', { name: spec.picker, exact: true }));
      const order = parseInt(spec.grade.match(/\d/)[0], 10) - 1;
      await act(grade.locator('[data-gamepad-zone="student-grade-options"][data-gamepad-order="' + order + '"]'));
      await grade.waitFor({ state: 'detached' });
      await page.locator('.start-menu-title').waitFor();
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
      console.log('PASS', spec.ui, spec.grade, spec.skip ? 'initial setup skipped with no profile or opt-out written' : 'initial setup offered', spec.manual ? 'and manual settings still accessible' : '');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await server.close();
}
