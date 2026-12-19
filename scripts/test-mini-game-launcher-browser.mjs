import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { openLauncherFromTitle } from './fixtures/mini-game-title-proof.mjs';

const origin = process.env.APP_URL || 'http://127.0.0.1:4197/';
const output = process.env.QA_OUTPUT || '/tmp/mini-game-launcher-qa';
await mkdir(output,{recursive:true});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: [
 '--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-software-rasterizer',
 '--num-raster-threads=1','--renderer-process-limit=1',
] });
const list = '.mini-game-select-grid';
const tiles = 'button[data-mini-game-id]';
const game = (p,id) => p.locator(`button[data-mini-game-id=${id}]`);
const root = '.mini-launcher';
const results = [];
const errors = [];
// Explicit public order: new unlocks must not make the normal catalogue debug-only or reorder other games.
const normalIds = [
  'MUSIC_CREATOR','CARD_CLUB','TRADITIONAL','KOTOBA_LIFE','GAKURO_ISLAND','GAKURO_MONSTERS',
  'AFTER_SCHOOL_RUSH','GO_HOME','SURVIVOR','POKER','DUNGEON','KOCHO','PAPER_PLANE','DUNGEON_2',
  'STAR_TIDE','LANTERN_WAR','FLIGHT_SCHOOL','PIXEL_RPG','RE_CHRONICLE','SHOGI','GO','CHESS',
  'MAHJONG','STONE_GLOW','SCHOOL_TRPG','LEARNING_TCG',
];
const debugOnlyIds = ['INSIDE_LINE','WINDLETTER','ARDUBOY','GAKURO_FANTASIA','STAR_RESCUE'];
const readTileIds = p => p.locator(list+' '+tiles).evaluateAll(nodes=>nodes.map(node=>node.dataset.miniGameId));

async function openApp(viewport, language, debug = false, correct = 0) {
  const requests = [];
  const context = await browser.newContext({ viewport, isMobile: viewport.width < 900, hasTouch: viewport.width < 900, locale:'ja-JP',serviceWorkers:'block' });
  await context.route(/^https?:\/\//, route => new URL(route.request().url()).origin===new URL(origin).origin ? route.continue() : route.abort());
  await context.addInitScript(({language,correct}) => {
    localStorage.setItem('pixel_spire_language_mode_v1',language);
    localStorage.setItem('pixel_spire_math_correct_count_v1',String(correct));
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1', JSON.stringify({ grade:'小学5年生',name:'',schoolYear:2026 }));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    // These are returning-player launcher fixtures, not the Web migration notice test.
    localStorage.setItem('learning-rogue:web-mastery-rewards-v1','dismissed');
    // Stand-in for a physical controller, consumed by the production navigation hook.
    window.__launcherTestPad = [null];
    navigator.getGamepads = () => window.__launcherTestPad;
  },{language,correct});
  const p = await context.newPage();
  p.setDefaultTimeout(18_000);
  p.on('pageerror', error => errors.push(error.message));
  p.on('request', request => requests.push(request.url()));
  const url = new URL(origin);
  if (debug) url.searchParams.set('adminDebug','1');
  await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:90_000});
  const menu = p.getByRole('button',{name:/^(ミニゲーム|Mini-games|みにげーむ)$/i}).first();
  await menu.waitFor({ timeout:75_000 });
  await openLauncherFromTitle(p,menu,p.locator(list),join(output,'launcher-title-entry-'+viewport.width+'x'+viewport.height+'-'+language+'-'+correct+'.png'));
  return { context, p, requests };
}

async function layout(p, [width,height,cols]) {
  await p.setViewportSize({width,height});
  await p.locator(root).evaluate(el => el.querySelector('[data-mini-launch-scroll]').scrollTop=0);
  const seen = await p.locator(root).evaluate(el => {
    const b = node => node.getBoundingClientRect();
    const grid = el.querySelector('.mini-launch-grid');
    const content = el.querySelector('.mini-launch-scroll');
    const footer = b(el.querySelector('.mini-launch-footer'));
    const back = b(el.querySelector('.mini-launch-back'));
    const all = [...grid.querySelectorAll('button')];
    const first = b(all[0]);
    const last = b(all.at(-1));
    const icons = all.map(x => { const node = b(x.querySelector('.mini-launch-tile'));return [node.width,node.height]; });
    const labels = all.map(x => {
      const node=x.querySelector('.mini-launch-caption'),css=getComputedStyle(node);
      return [parseFloat(css.fontSize),node.clientHeight,node.scrollHeight];
    });
    return {
      cols: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      firstRow: all.filter(x=>Math.abs(b(x).top-first.top)<1).length,
      widths: all.map(x=>b(x).width), heights: all.map(x=>b(x).height),
      minTouch: Math.min(...all.map(x=>Math.min(b(x).width,b(x).height)),back.width,back.height),
      icons, labels,
      noHOverflow: content.scrollWidth<=content.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1,
      backInView: back.top>=0 && back.bottom<=innerHeight+1,
      scrollH: content.scrollHeight,
      viewportH: content.clientHeight,
      lastInViewport: last.bottom<=footer.top+1,
    };
  });
  assert.equal(seen.cols,cols);
  assert.equal(seen.firstRow,cols);
  assert(seen.noHOverflow && seen.backInView);
  assert(seen.minTouch>=44, `${width}: touch target ${seen.minTouch}`);
  assert(seen.widths.every(n=>Math.abs(n-seen.widths[0])<1));
  assert(seen.heights.every(n=>Math.abs(n-seen.heights[0])<1));
  assert(seen.icons.every(([w,h])=>w>=44 && Math.abs(w-h)<1),JSON.stringify(seen.icons));
  assert(seen.labels.every(([f,h,s])=>f>=11 && s<=h+2),JSON.stringify(seen.labels));
  if(width===844){
    if(normalIds.length<=cols*3) assert(seen.lastInViewport,'a three-row landscape catalogue fits without scrolling');
    else if(!seen.lastInViewport){
      assert(seen.scrollH>seen.viewportH,'an additional row must be scrollable, never clipped');
      const last=p.locator(list+' '+tiles).last();
      await last.scrollIntoViewIfNeeded();
      const visible=await last.evaluate(card=>{
        const b=card.getBoundingClientRect(),clip=card.closest('[data-mini-launch-scroll]').getBoundingClientRect();
        return b.top>=clip.top-1&&b.bottom<=clip.bottom+1;
      });
      assert(visible,'the last card must scroll fully into view above the fixed back button');
      await p.locator('[data-mini-launch-scroll]').evaluate(el=>el.scrollTop=0);
    }
  }
  results.push({width,height,cols,minTouch:seen.minTouch,scroll:[seen.scrollH,seen.viewportH]});
  const initial = await p.locator(list).evaluate(el => [...el.querySelectorAll('img')].filter(img => img.loading==='eager').map(img=>img.src));
  assert.equal(initial.length,8);
  await p.evaluate(() => document.fonts.ready);
  // Use the visible leading tile as the image readiness check before the evidence frame.
  await game(p,'MUSIC_CREATOR').locator('img').evaluate(img=>img.decode());
  await p.screenshot({path:join(output,`jp-${width}x${height}.png`)});
}

async function verifyChronicleBoundary(){
  for(const correct of [5999,6000]){
    const {context,p}=await openApp({width:1280,height:800},'JAPANESE',false,correct);
    try{
      const ids=await readTileIds(p),card=game(p,'RE_CHRONICLE');
      assert.deepEqual(ids,normalIds);
      assert.deepEqual(ids.slice(ids.indexOf('RE_CHRONICLE')-1,ids.indexOf('RE_CHRONICLE')+2),['PIXEL_RPG','RE_CHRONICLE','SHOGI']);
      assert.equal(await card.locator('.mini-launch-debug').count(),0);
      assert.equal(await card.getAttribute('data-mini-game-locked'),correct===5999?'true':null);
      await card.click();
      if(correct===5999){
        const lock=p.locator('dialog.minigame-lock-dialog[open]');
        await lock.waitFor();
        const label=await lock.innerText();
        assert.match(label,/どの単元でも、合計6000問正解/);
        assert.match(label,/5999 \/ 6000/);
        assert.match(label,/あと 1 問/);
        assert.equal(await p.locator('.re-chronicle').count(),0);
        await p.keyboard.press('Escape');
        await lock.waitFor({state:'detached'});
        assert(await p.locator(root).isVisible(),'locked tile never leaves the normal launcher');
      }else{
        await p.getByRole('button',{name:'計算',exact:true}).click({timeout:40_000});
        await p.getByRole('button',{name:/1(?:ケタ|けた)のたし算/}).first().click();
        await p.getByRole('button',{name:'この条件で開始',exact:true}).click();
        await p.locator('.re-chronicle').getByRole('heading',{name:/GAKURO\s*RE:CHRONICLE/}).waitFor({timeout:75_000});
      }
    }finally{await context.close();}
  }
  results.push('RE:CHRONICLE normal placement, 5999 lock, 6000 problem choice and game title');
}
try {
  await verifyChronicleBoundary();
  const { context, p, requests } = await openApp({width:390,height:844},'JAPANESE');
  const ids=await readTileIds(p);
  assert.deepEqual(ids,normalIds);
  assert.equal(new Set(ids).size,normalIds.length);
  assert.equal(await p.locator(list+' '+tiles+' img').count(),normalIds.length);
  for (const [id, basename] of [['PAPER_PLANE','paper-plane-captain-v2'], ['SHOGI','shogi-learning-koma-v2']]) {
    const art = game(p,id).locator('img.mini-launch-art');
    const actual = await art.evaluate(async img => {
      await img.decode();
      return [new URL(img.src).pathname.split('/').at(-1), img.naturalWidth, img.naturalHeight];
    });
    assert.deepEqual(actual,[basename+'.webp',256,256]);
  }
  assert.deepEqual(requests.filter(url => /(?:gakuro-fantasia\/FantasiaCardArt|mini-game-launcher\/gakuro-fantasia\.webp)/i.test(url)),[],'normal launcher entry must not load debug artwork');
  // Vite dev can warm shared game assets on navigation. The launcher must
  // nevertheless not display the separate problem-selection backdrop.
  const choiceBackdrop=await p.locator(root).evaluate(el=>[el,...el.querySelectorAll('*')].some(node=>
    /selection-entrance\.webp/i.test((node.getAttribute('src')??'')+' '+getComputedStyle(node).backgroundImage)));
  assert.equal(choiceBackdrop,false,'normal launcher must not render the problem-selection backdrop');
  for (const d of [[320,568,4],[390,844,4],[568,320,6],[844,390,8],[1440,900,8]]) await layout(p,d);

  await p.setViewportSize({width:320,height:568});
  const scroll = p.locator('[data-mini-launch-scroll]');
  await scroll.evaluate(el=>el.scrollTop=0);
  const tile = game(p,'GAKURO_ISLAND');
  const bb = await tile.boundingBox();
  assert(bb);
  const cdp = await context.newCDPSession(p);
  const x=bb.x+bb.width/2, y=bb.y+bb.height/2;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for (let i=1;i<=9;i++) {
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*15}]});
    await p.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>document.querySelector('[data-mini-launch-scroll]').scrollTop>20);
  await p.waitForTimeout(850);
  assert(await p.locator(root).isVisible());
  assert.equal(await p.getByRole('dialog').count(),0,'native scrolling neither opens a game nor shows save deletion');
  results.push('touch scroll stays native');

  await scroll.evaluate(el=>el.scrollTop=0);
  const locked = game(p,'GO_HOME');
  assert.equal(await locked.getAttribute('aria-disabled'),null);
  assert.equal(await locked.getAttribute('aria-haspopup'),'dialog');
  await locked.click();
  const lockDialog = p.locator('dialog.minigame-lock-dialog[open]');
  await lockDialog.waitFor();
  assert.match(await lockDialog.innerText(),/500/);
  await p.keyboard.press('Escape');
  await lockDialog.waitFor({state:'detached'});
  await p.waitForFunction(()=>document.activeElement?.getAttribute('data-mini-game-id')==='GO_HOME');
  assert(await p.locator(root).isVisible());
  const studio=game(p,'MUSIC_CREATOR');
  await studio.focus();
  await studio.press('Tab');
  await p.waitForFunction(()=>document.activeElement?.dataset.miniGameId==='CARD_CLUB');

  // The production gamepad shortcut maps Y to contextmenu on the focused tile.
  const pressGamepad = n => p.evaluate(n => {
    window.__launcherTestPad=[{connected:true,id:'launcher-test',mapping:'standard',index:0,axes:[0,0,0,0],
      buttons:Array.from({length:17},(_,i)=>({pressed:i===n,touched:i===n,value:i===n?1:0}))}];
  },n);
  await pressGamepad(-1);
  await p.waitForFunction(()=>document.body.classList.contains('gamepad-connected'));
  await studio.focus();
  await pressGamepad(13);
  await p.waitForFunction(()=>document.activeElement?.dataset.miniGameId==='GAKURO_ISLAND');
  await pressGamepad(-1);
  await game(p,'CARD_CLUB').focus();
  await pressGamepad(3);
  const cancel=p.getByRole('button',{name:'キャンセル',exact:true});
  try { await cancel.waitFor({ timeout:3500 }); }
  catch(e) { throw new Error('The actual gamepad Y shortcut must open the focused game’s save options', {cause:e}); }
  await pressGamepad(-1);
  await cancel.click();
  assert(await p.locator(list).isVisible());
  await p.waitForFunction(()=>document.activeElement?.dataset.miniGameId==='CARD_CLUB');
  results.push('gamepad D-pad and Y, keyboard order, locked game blocked, and modal focus return');

  await p.evaluate(()=>{window.__launcherTestPad=[null];});
  await p.waitForFunction(()=>!document.body.classList.contains('gamepad-connected'));
  await studio.press('Enter');
  const dialog = p.getByRole('dialog',{name:'学習ローグ ミュージッククリエイター',exact:true});
  await dialog.waitFor();
  await p.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  await p.waitForFunction(()=>document.activeElement?.dataset.miniGameId==='MUSIC_CREATOR');
  await game(p,'GAKURO_ISLAND').tap();
  await p.locator('[data-island-problem-entry]').waitFor();
  results.push('music keyboard launch and island touch route');
  await context.close();

  for (const [language,debug,label] of [
    ['HIRAGANA',false,'がくしゅうローグ ミュージッククリエイター'],
    ['ENGLISH',true,'Learning Rogue Music Creator'],
  ]) {
    const f = await openApp({width:1280,height:800},language,debug);
    const studio = f.p.getByRole('button',{name:label,exact:true});
    await studio.waitFor();
    assert.equal(await studio.getAttribute('aria-haspopup'),'dialog');
    const ids=await readTileIds(f.p);
    assert.deepEqual(ids,debug?[...normalIds,...debugOnlyIds]:normalIds);
    if (debug) {
      const secret = f.p.getByRole('button',{name:'Gakurodia',exact:true});
      assert.equal(await secret.count(),1);
      assert.equal(ids.filter(id=>id==='RE_CHRONICLE').length,1,'debug mode must not append a duplicate public tile');
      assert.equal(await game(f.p,'RE_CHRONICLE').getAttribute('data-mini-game-locked'),null,'authorized debug still permits testing below 6000');
      await secret.locator('img').evaluate(img=>img.decode());
      await f.p.screenshot({path:join(output,'debug-pc.png')});
      await secret.click();
      await f.p.locator('[data-fantasia-title]').waitFor();
    }
    await f.context.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS actual app mini-game launcher layout, native touch, keyboard/gamepad, language, routing and debug restrictions',results);
} finally {
  await writeFile(join(output,'results.json'),JSON.stringify({results,errors},null,2));
  await browser.close();
}
