import {chooseRpgLearning} from './fixtures/rpg-learning-selection.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const url = process.env.LEARNING_ROGUE_URL ?? 'http://127.0.0.1:5173/';
const shots = process.env.RPG_PHONE_QA ?? '/tmp/rpg-phone-controls';
const browser = await chromium.launch({
  headless: true, executablePath: process.env.RPG_QA_BROWSER,
  args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'],
});
let page;
try {
  await mkdir(shots, { recursive: true });
  page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(45_000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('pixel_spire_language_mode_v1', 'JAPANESE');
    localStorage.setItem('pixel_spire_student_profile_v1', JSON.stringify({ grade: '小学1年', schoolYear: '2026', dailyAssignmentLanguageMode: 'JAPANESE' }));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1', '1');
    localStorage.setItem('rpg-preferences-v1', JSON.stringify({ mapView: '3D', mapQuality: 'low', lookControl: 'both' }));
  });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.getByRole('button', { name: 'RPG', exact: true }).click();
  const title = page.locator('[data-game-title="rpg"]');
  const later = page.getByRole('button', { name: 'あとで', exact: true });
  await title.or(later).first().waitFor();
  if (await later.isVisible()) await later.click();
  await page.getByRole('button', { name: 'クリエイトモード', exact: true }).click();
  await page.getByRole('button',{name:'はじめから',exact:true}).click();
  await chooseRpgLearning(page);
  await page.locator('.rpg-hero-content .character-selection-card[role="button"]').first().press('Enter');
  await page.getByTestId('rpg-world-3d').waitFor();
  const dock = page.locator('.rpg-voxel-dock');
  const touch = await page.context().newCDPSession(page);
  const rotate = page.getByRole('button', { name: '建材を回転', exact: true });
  const palette = page.getByRole('button', { name: '素材・建築ツール', exact: true });
  const camera = page.getByRole('button', { name: 'カメラ切替', exact: true });
  const transport = page.locator('.rpg-transport-dock');
  const compatClick = loc => loc.evaluate(button => {
    button.dispatchEvent(new PointerEvent('click', { bubbles: true, pointerType: 'mouse', detail: 1 }));
  });
  for (const [width, height] of [[390, 844], [320, 568], [844, 390], [568, 320]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(landscape => {
      for (const side of ['left', 'right']) document.documentElement.style.setProperty('--app-safe-' + side, landscape ? '44px' : '0px');
    }, width > height);
    const selectors = ['.rpg-camera-controls', '.rpg-voxel-dock', '.rpg-code-lab-entry',
      '.rpg-view-switch', '.rpg-transport-dock', '.rpg-stick'];
    const boxes = await Promise.all(selectors.map(selector => page.locator(selector).boundingBox()));
    for (const [i, a] of boxes.entries()) {
      assert(a && a.x >= 0 && a.y >= 0 && a.x + a.width <= width + 1 && a.y + a.height <= height + 1,
        JSON.stringify({ width, height, control: selectors[i], rect: a }));
      for (const [j, b] of boxes.slice(i + 1).entries()) {
        assert(b && (a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 ||
          a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1),
        JSON.stringify({ width, height, controls: [selectors[i], selectors[j + i + 1]], a, b }));
      }
    }
    assert.equal(await palette.getAttribute('aria-expanded'), 'false');
    assert.equal(await dock.locator('.rpg-voxel-slots').isVisible(), false);
    assert(boxes[1].height <= 54, 'the closed toolbar occupies one touch row');
    for (const action of await dock.locator('.rpg-voxel-actions button:visible').all()) {
      const bounds = await action.boundingBox();
      assert(bounds.height >= 44 && bounds.width >= 44, JSON.stringify({ width, height, bounds }));
    }
    if (width > height) {
      for (const resident of await page.locator('.rpg-map-actions .rpg-resident-quick button').all()) {
        const rect = await resident.boundingBox();
        assert(!rect || rect.x + rect.width <= boxes[0].x + 1, 'nearby residents stay clear of the camera');
      }
    }
    const checked = await camera.getAttribute('aria-pressed');
    await camera.tap();
    const tapped = await camera.getAttribute('aria-pressed');
    await compatClick(camera);
    assert.notEqual(tapped, checked, 'one tap switches the camera');
    assert.equal(await camera.getAttribute('aria-pressed'), tapped, 'the delayed compatibility click is ignored');
    await camera.click();
    assert.equal(await camera.getAttribute('aria-pressed'), checked, 'physical mouse is accepted after touch');
    await page.screenshot({ path: join(shots, `rpg-${width}x${height}.png`) });
    await palette.tap();
    await compatClick(palette);
    assert.equal(await palette.getAttribute('aria-expanded'), 'true');
    assert.equal(await dock.locator('.rpg-voxel-slots').isVisible(), true);
    const actions = await dock.locator('.rpg-voxel-actions').boundingBox();
    assert.equal(Math.round(actions.y + actions.height), Math.round(boxes[1].y + boxes[1].height - 4),
      'opening the palette does not move the primary controls');
    if (width === 568) {
      const materials = dock.locator('.rpg-voxel-palette');
      const slot = materials.locator('.rpg-voxel-slots button').nth(1);
      const before = await slot.getAttribute('aria-pressed');
      const button = await slot.boundingBox();
      const panel = await materials.boundingBox();
      const x = button.x + button.width / 2;
      const y = Math.min(button.y + button.height / 2, panel.y + panel.height - 8);
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (const dy of [14, 30, 54]) {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - dy }] });
      }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForFunction(() => document.querySelector('.rpg-voxel-palette').scrollTop > 0);
      assert.equal(await slot.getAttribute('aria-pressed'), before, 'swiping the panel does not activate its buttons');
    }
    await palette.tap();
    assert.equal(await palette.getAttribute('aria-expanded'), 'false');
    console.log(`PASS phone layout ${width} × ${height}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await palette.tap();
  await rotate.tap();
  await compatClick(rotate);
  assert.match(await rotate.innerText(), /90°/);
  await rotate.tap();
  assert.match(await rotate.innerText(), /180°/, 'rapid second tap still rotates once');
  await rotate.press('Enter');
  assert.match(await rotate.innerText(), /270°/, 'keyboard remains usable after touch');
  await palette.tap();
  const world = page.getByTestId('rpg-world-3d');
  await world.and(page.locator('canvas[data-protagonist-ready="true"]')).waitFor();
  await world.evaluate(canvas=>{
    window.heroMotions=new Set();
    new MutationObserver(()=>window.heroMotions.add(canvas.dataset.protagonistAction))
      .observe(canvas,{attributeFilter:['data-protagonist-action']});
  });
  for (const key of ['w','d','s','a']) {
    await page.keyboard.down(key);
    const sawWalk = await page.waitForFunction(()=>window.heroMotions.has('Walk'),null,{timeout:1500}).then(()=>true,()=>false);
    await page.keyboard.up(key);
    if (sawWalk) break;
  }
  assert.equal(await page.evaluate(()=>window.heroMotions.has('Walk')),true);
  await page.getByRole('button', { name: 'ジャンプ・浮上', exact: true }).tap();
  await page.waitForFunction(()=>window.heroMotions.has('Jump'));
  await camera.tap();
  const sceneBounds = await world.boundingBox();
  const aimX = sceneBounds.x + sceneBounds.width * .45;
  const aimY = sceneBounds.y + sceneBounds.height * .4;
  await page.mouse.move(aimX, aimY);
  await page.mouse.down();
  await page.mouse.move(aimX, aimY + 80, { steps: 4 });
  await page.mouse.up();
  await page.waitForFunction(()=>Number(document.querySelector('canvas[data-testid="rpg-world-3d"]').dataset.pitch)<-.5);
  const place = page.getByRole('button', { name: /置く$/ });
  for (let step = 0; step < 4; step++) {
    await place.tap();
    if (await page.waitForFunction(()=>window.heroMotions.has('Build'),null,{timeout:1200}).then(()=>true,()=>false)) break;
    await page.keyboard.press('q');
  }
  assert.equal(await page.evaluate(()=>window.heroMotions.has('Build')),true);
  // The same target can only be edited again after the authoritative cooldown.
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: /壊す$/ }).tap();
  await page.waitForFunction(()=>window.heroMotions.has('Mine'));
  await camera.tap();
  console.log('PASS 3D protagonist walk, jump, place and mine');
  await transport.getByRole('button', { name: '乗り物', exact: true }).tap();
  const transportDialog = page.getByRole('dialog', { name: '乗り物', exact: true });
  await transportDialog.waitFor();
  await transportDialog.getByRole('button', { name: '閉じる', exact: true }).tap();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.getByRole('button', { name: '2D / 3D', exact: true }).tap();
  await page.getByTestId('rpg-world-3d').waitFor({ state: 'detached' });
  const [boat, lab, view] = await Promise.all([transport, page.locator('.rpg-code-lab-entry'),
    page.locator('.rpg-view-switch')].map(control => control.boundingBox()));
  assert(boat.x + boat.width <= lab.x && lab.x + lab.width <= view.x, 'map shortcuts also fit in 2D landscape');
  assert.deepEqual(errors, []);
  console.log('PASS RPG creative workshop in four phone viewports, one-row building HUD, single tap, transport and protagonist walk, jump, place and mine');
} catch (error) {
  if (page) await page.screenshot({ path: join(shots, 'last-browser-state.png'), timeout: 5000 }).catch(()=>{});
  throw error;
} finally {
  await browser.close();
}
