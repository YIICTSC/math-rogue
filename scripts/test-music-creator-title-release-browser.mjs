import assert from 'node:assert/strict';
import { dismissWebPlayLimitNotice } from './fixtures/web-play-limit-notice.mjs';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const server=await createServer({cacheDir:'node_modules/.vite-title-music-release',optimizeDeps:{entries:['index.html']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  define:{'import.meta.env.VITE_ENABLE_DEBUG_FEATURES':'"false"'}});
await server.listen();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,locale:'ja-JP',serviceWorkers:'block'});
  const page=await context.newPage(), errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route(/^https:\/\//,route=>route.abort());
  page.setDefaultTimeout(85000);
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port,{waitUntil:'domcontentloaded'});
  const first=page.locator('[data-first-adventure-title]');
  const theme=first.locator('.start-menu-theme-switch button').nth(2);
  await first.waitFor();
  await page.locator('#startup-status').waitFor({state:'detached'});
  await dismissWebPlayLimitNotice(page);
  await theme.tap();
  assert.equal(await theme.getAttribute('aria-pressed'),'true');
  assert.equal(await first.getByRole('button',{name:'ミニゲーム',exact:true}).count(),0);
  await first.locator('[data-first-adventure-action]').tap();
  await page.locator('[data-gamepad-initial-scope="student-grade"] [data-gamepad-order="0"][data-gamepad-zone="student-grade-options"]').tap();
  const mode=page.locator('[data-gamepad-initial-scope^="mode-selection-"]');
  await mode.waitFor();
  assert.match(await mode.getAttribute('style'),/magic-selection-entrance/);
  await mode.getByRole('button',{name:'戻る',exact:true}).last().tap();
  assert.equal(await first.count(),0);
  await page.locator('.start-menu-root').getByRole('button',{name:'ミニゲーム',exact:true}).tap();
  const studioCard=page.locator('[data-mini-game-id="MUSIC_CREATOR"]');
  await studioCard.tap();
  const studio=page.locator('.music-studio');
  await studio.waitFor();
  const panel=name=>studio.locator('.ms-nav').getByRole('button',{name,exact:true});
  await panel('エディター').tap();
  const sharp=studio.getByRole('button',{name:'ド♯ 1:1',exact:true});
  const nonScale=studio.getByRole('button',{name:'レ♯ 1:2',exact:true});
  await sharp.tap(); await nonScale.tap();
  assert.equal(await sharp.getAttribute('aria-pressed'),'true');
  const scale=studio.locator('select').filter({has:page.locator('option[value="2-major"]')});
  await scale.selectOption('2-major');
  assert.equal(await sharp.getAttribute('aria-pressed'),'true');
  assert.equal(await nonScale.count(),0);
  await scale.selectOption('all');
  assert.equal(await nonScale.getAttribute('aria-pressed'),'true');
  // The editor's key must also drive the new accompaniment, while source notes survive.
  await scale.selectOption('2-major');
  await panel('編曲').tap();
  const arrange=studio.locator('[data-music-arrangement]');
  await arrange.waitFor();
  assert.match(await arrange.locator('.ms-arrange-meta').textContent(),/選択中の調：D 長調/);
  await arrange.locator('[data-arrange-length]').selectOption('1');
  await arrange.locator('[data-arrange-role=harmony]').selectOption('electric-piano');
  await arrange.locator('[data-arrange-role=bass]').selectOption('upright-bass');
  await arrange.locator('[data-arrange-role=rhythm]').selectOption('acoustic-kit');
  await arrange.locator('[data-arrange-role=counter]').selectOption('flute');
  if(process.env.MUSIC_RELEASE_ARRANGE_SHOT)await page.screenshot({path:process.env.MUSIC_RELEASE_ARRANGE_SHOT,animations:'disabled'});
  await arrange.locator('[data-arrange-create]').tap();
  await studio.getByText('編曲を別の曲として開きました。再生・編集してから保存できます。',{exact:true}).waitFor();
  const projects=await page.evaluate(async()=>{
    const {loadDraft,loadProjects}=await import('/src/music-creator/library.ts');
    return {draft:await loadDraft(),saved:await loadProjects()};
  });
  assert.equal(projects.draft.bars,6);
  assert.deepEqual(projects.draft.tracks.map(t=>t.instrument),['keys','electric-piano','upright-bass','acoustic-kit','flute']);
  assert.deepEqual(projects.saved[0].tracks[0].notes.map(n=>[n.step,n.pitch]),[[0,8],[1,9]]);
  assert(projects.draft.tracks[0].notes.some(n=>n.step===33&&n.pitch===9),'original out-of-key melody note must remain');
  await panel('エディター').tap();
  assert.equal(await scale.inputValue(),'2-major');
  await studio.getByRole('button',{name:'▶ 曲を再生',exact:true}).tap();
  await studio.getByRole('button',{name:'■ 停止',exact:true}).tap();
  await studio.getByRole('button',{name:'曲を保存',exact:true}).tap();
  await studio.getByText('この端末に保存しました。',{exact:true}).waitFor();
  await page.keyboard.press('Escape');
  await studio.waitFor({state:'detached'});
  assert.equal(await studioCard.evaluate(button=>button===document.activeElement),true);
  assert.deepEqual(errors,[]);
  console.log('PASS first title → theme → adventure → normal title → free Music Creator → chromatic/key filtering → keyed arrangement & original preservation → play/save → launcher focus');
} finally {
  await browser?.close(); await server.close();
}
