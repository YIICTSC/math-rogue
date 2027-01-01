import { dismissWebPlayLimitNotice } from './fixtures/web-play-limit-notice.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const origin = process.env.APP_URL || 'http://127.0.0.1:4197/';
assert(['127.0.0.1','localhost'].includes(new URL(origin).hostname),'Anonymous local QA only');
const output = process.env.QA_OUTPUT || '/tmp/minigame-lock-qa';
await mkdir(output,{recursive:true});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: [
 '--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-software-rasterizer',
 '--num-raster-threads=1','--renderer-process-limit=1',
] });
const list = '.mini-game-select-grid';
const game = (p,id) => p.locator(`button[data-mini-game-id=${id}]`);
const errors = [];
const requests = [];

async function openApp(viewport, language, debug = false) {
  const context = await browser.newContext({ viewport, isMobile: viewport.width < 900, hasTouch: viewport.width < 900, locale:'ja-JP',serviceWorkers:'block' });
  await context.route(/^https?:\/\//, route => new URL(route.request().url()).origin===new URL(origin).origin ? route.continue() : route.abort());
  await context.addInitScript(language => {
    localStorage.setItem('pixel_spire_language_mode_v1',language);
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1', JSON.stringify({ grade:'小学5年生',name:'',schoolYear:2026 }));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    // Stand-in for a physical controller, consumed by the production navigation hook.
    window.__launcherTestPad = [null];
    navigator.getGamepads = () => window.__launcherTestPad;
  },language);
  const p = await context.newPage();
  p.setDefaultTimeout(18_000);
  p.on('pageerror', error => errors.push(error.message));
  p.on('request', request => requests.push({debug,url:request.url()}));
  const url = new URL(origin);
  if (debug) url.searchParams.set('adminDebug','1');
  await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:90_000});
  const menu = p.getByRole('button',{name:/^(ミニゲーム|Mini-games|みにげーむ)$/i}).first();
  await menu.waitFor({ timeout:75_000 });
  for(let tries=0;tries<8;tries++) {
    await dismissWebPlayLimitNotice(p);
    for (const label of [/^(あとで|後で|Later)$/, /^(あとで決める|Decide Later)$/, /^(ランキングに参加しない|Do Not Join the Ranking)$/]) {
      const b=p.getByText(label,{exact:true}).filter({visible:true}).first();
      if (await b.isVisible()) await b.click({timeout:1200}).catch(()=>{});
    }
    if (await menu.click({timeout:2500}).then(()=>true,()=>false)) break;
  }
  await p.locator(list).waitFor();
  return { context, p };
}


try {
  for (const [language, viewport, closes, expected] of [
    ['JAPANESE',{width:390,height:844},'閉じる',/本編クリア.*0 \/ 7.*あと 7 回/s],
    ['ENGLISH',{width:844,height:390},'Close',/Main adventure clears.*0 \/ 7.*7 more clears/s],
    ['HIRAGANA',{width:1280,height:800},'とじる',/ほんぺん クリア.*0 \/ 7.*あと 7 かい/s],
  ]) {
    const { context, p } = await openApp(viewport,language);
    const locked=game(p,'LEARNING_TCG');
    const dialog=p.locator('dialog.minigame-lock-dialog[open]');
    const close=dialog.getByRole('button',{name:closes,exact:true});
    assert.equal(await locked.getAttribute('aria-disabled'),null);
    assert.equal(await locked.getAttribute('aria-haspopup'),'dialog');
    assert.equal(await locked.getAttribute('data-gamepad-delete-target'),null);
    const ids=await p.locator(list+' button[data-mini-game-id]').evaluateAll(els=>els.map(e=>e.dataset.miniGameId));
    assert.deepEqual(ids.slice(0,6),['MUSIC_CREATOR','QUIZ_SHOW','CARD_CLUB','TRADITIONAL','KOTOBA_LIFE','GAKURO_ISLAND']);
    assert(!ids.includes('GAKURO_FANTASIA')&&!ids.includes('GAKURO')&&!ids.includes('SCHOOL_CLASH'));
    if(viewport.width<900) await locked.tap(); else await locked.press('Enter');
    await dialog.waitFor();
    assert.match(await dialog.innerText(),expected);
    const rect=await close.boundingBox();
    assert(rect && rect.height>=44 && rect.y+rect.height<=viewport.height);
    assert(await close.evaluate(e=>document.activeElement===e));
    assert(await p.locator('.mini-launch-shell').evaluate(e=>e.inert));
    await p.screenshot({path:join(output,`locked-${language}.png`)});
    await p.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});
    await locked.evaluate(e=>{if(document.activeElement!==e) e.scrollIntoView({block:'nearest'});});
    await p.waitForFunction(()=>document.activeElement?.getAttribute('data-mini-game-id')==='LEARNING_TCG');
    await locked.press('Space');
    await dialog.waitFor();
    await close.click();
    await dialog.waitFor({state:'detached'});
    assert(await p.locator('.mini-launcher').isVisible());
    const launcherReady=async id=>{
      await p.waitForFunction(id=>{
        const button=document.activeElement;
        return button?.getAttribute('data-mini-game-id')===id &&
          !button.closest('[inert]') && !document.querySelector('dialog[open]');
      },id);
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      assert.equal(await p.evaluate(()=>document.activeElement?.getAttribute('data-mini-game-id')),id);
      console.log('Focus returned to',id,language);
    };
    await launcherReady('LEARNING_TCG');
    const answerLocked=game(p,'GO_HOME');
    assert.equal(await answerLocked.getAttribute('data-mini-game-locked'),'true');
    await answerLocked.scrollIntoViewIfNeeded();
    await answerLocked.evaluate(b=>b.scrollIntoView({block:'center',behavior:'instant'}));
    await p.waitForFunction(()=>{
      const btn=document.querySelector('button[data-mini-game-id="GO_HOME"]');
      if(!btn||btn.closest('[inert]')) return false;
      const rect=btn.getBoundingClientRect();
      return btn.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    });
    if(viewport.width<900) await answerLocked.tap(); else {
      await answerLocked.focus();
      assert(await answerLocked.evaluate(b=>b===document.activeElement));
      await answerLocked.press('Enter');
    }
    await dialog.waitFor();
    assert.match(await dialog.innerText(),{
      JAPANESE: /どの単元.*合計500問.*問題の正解数.*0 \/ 500.*あと 500 問/s,
      ENGLISH: /500 correct answers.*any unit.*Correct answers.*0 \/ 500.*500 more answers/s,
      HIRAGANA: /どの たんげん.*500もん.*もんだいの せいかいすう.*0 \/ 500.*あと 500 もん/s,
    }[language]);
    await p.screenshot({path:join(output,`locked-answers-${language}.png`)});
    await close.click();
    await dialog.waitFor({state:'detached'});
    await launcherReady('GO_HOME');
    if(language==='JAPANESE') {
      await game(p,'GAKURO_ISLAND').tap();
      await p.locator('.mini-launcher').waitFor({state:'detached'});
    }
    await context.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS lock dialog from normal launcher: JP/EN/kana, mouse/touch/keyboard, Escape/focus, unchanged unlocked route');
} finally {await browser.close();}
