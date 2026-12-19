import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { dismissLauncherTitlePrompts, openLauncherFromTitle } from './fixtures/mini-game-title-proof.mjs';

const origin = new URL(process.env.APP_URL || 'http://127.0.0.1:4479/');
assert.equal(origin.hostname,'127.0.0.1','Run only against anonymous loopback');
const out = process.env.QA_OUTPUT || '/tmp/recent-mini-game';
const key='learning_rogue_recent_mini_game_v1';
const viewports=[[1280,800],[390,844],[844,390]].filter(([w])=>!process.env.QA_ONLY||w===Number(process.env.QA_ONLY));
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=1','--mute-audio']});
const report={views:[],errors:[],status:'not-finished'};
const getId = p => p.evaluate(k=>localStorage.getItem(k),key);
const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'});
const recent = p => p.locator('[data-recent-mini-game-id]');
const dismiss=dismissLauncherTitlePrompts;
async function context(w,h,fixture={}){
  const c=await browser.newContext({viewport:{width:w,height:h},locale:'ja-JP',hasTouch:w<961,serviceWorkers:'block'});
  await c.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
  await c.addInitScript(({fixture,key})=>{
    localStorage.setItem('pixel_spire_clear_count_v1',String(fixture.clears??7));
    localStorage.setItem('pixel_spire_math_correct_count_v1',String(fixture.correct??0));
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    // These are returning-player launcher fixtures, not the Web migration notice test.
    localStorage.setItem('learning-rogue:web-mastery-rewards-v1','dismissed');
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    if(fixture.recent) localStorage.setItem(key,fixture.recent);
    if(fixture.denied){
      for(const method of ['getItem','setItem']){
        const original=Storage.prototype[method];
        Storage.prototype[method]=function(k,...args){
          if(k===key)throw new DOMException('Recent test storage denied','SecurityError');
          return original.call(this,k,...args);
        };
      }
    }
  },{fixture,key});
  return c;
}
async function title(c){
  const p=await c.newPage();p.setDefaultTimeout(25000);
  p.on('pageerror',e=>report.errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-03T05:30:06Z'));
  await p.goto(origin.href,{waitUntil:'domcontentloaded',timeout:90000});
  await button(p,'ミニゲーム').waitFor({timeout:90000});
  await dismiss(p);
  return p;
}
async function startFromMenu(p){
  await openLauncherFromTitle(p,button(p,'ミニゲーム'),p.locator('.mini-game-select-grid'),join(out,'recent-title-entry-failure.png'));
  await p.locator('button[data-mini-game-id=LEARNING_TCG]').click();
}
async function setupGame(p){
  const mode=button(p,'この条件で開始');
  const problem = button(p,/1ケタのたし算/).first();
  for(let i=0;i<8;i++){await dismiss(p);if(await mode.isVisible()||await problem.isVisible())break;await p.waitForTimeout(175);}
  await Promise.any([mode.waitFor(),problem.waitFor()]).catch(async error=>{console.error((await p.locator('body').innerText()).slice(0,2400));await p.screenshot({path:join(out,'test-route-before-mode.png')});throw error;});
  if(!await mode.isVisible() || !await mode.isEnabled()) await problem.click();
  await mode.click();
}
async function validateBounds(p){
  return p.evaluate(()=>{
    const bounds = e => {const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};
    const intersects=(a,b)=>Math.min(a.right,b.right)-Math.max(a.x,b.x)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1;
    const control=document.querySelector('[data-recent-mini-game-id]');
    const box=bounds(control);
    const other=[...document.querySelectorAll('.start-menu-root button, .start-menu-root a[href], .start-menu-playtime')].filter(e=>e!==control&&e.getClientRects().length);
    const actionable=(e,b)=>{const x=Math.max(box.x,b.x)+2,y=Math.max(box.y,b.y)+2;return document.elementsFromPoint(x,y).some(hit=>hit===e||e.contains(hit));};
    const hit = document.elementFromPoint(box.x+box.w/2,box.y+box.h/2);
    const controlHit = hit===control || control.contains(hit);
    const panel=document.querySelector('.start-menu-button-panel');
    return {viewport:[innerWidth,innerHeight],box,controlHit,panel:bounds(panel), overlaps:other.filter(e=>{const b=bounds(e);return intersects(box,b)&&actionable(e,b);}).map(e=>e.textContent.trim().slice(0,80))};
  });
}
try{
  for(const [w,h] of viewports){
    const c=await context(w,h);
    const p=await title(c);
    assert.equal(await recent(p).count(),0,'Not shown before the first play');
    await startFromMenu(p);await setupGame(p);
    const cover=p.locator('.illustrated-mini-entry');
    await cover.waitFor();
    assert.equal(await getId(p),null,'Problem setup and illustrated cover do not count');
    await cover.locator('button').filter({hasText:/はじめる|Start/}).first().click();
    const start=button(p,/^NEW RUN/);
    await start.waitFor();
    assert.equal(await getId(p),null,'Game-specific menu does not count without playing');
    await start.click();
    await p.locator('.placement-tcg-board').waitFor();
    await p.waitForFunction(k=>localStorage.getItem(k)==='LEARNING_TCG',key);
    await button(p,/EXIT/).first().click();
    await recent(p).waitFor();
    assert.equal(await recent(p).getAttribute('data-recent-mini-game-id'),'LEARNING_TCG');
    const geom=await validateBounds(p);
    assert(geom.box.h>=44 && geom.box.w>=44 && geom.box.right<=w && geom.box.bottom<=h);
    assert(geom.box.right>w/2 && geom.box.bottom>h-40);
    assert.deepEqual(geom.overlaps,[],'The recent shortcut may not obstruct other live title controls');
    const preload = p.locator('[data-game-asset-preload-notice]');
    if(await preload.count()) {
      const toast=await preload.boundingBox(); assert(toast);
      if(w>h&&w>=620) assert(toast.width>1 && toast.x+toast.width<geom.box.x, 'Wide title keeps the preload toast visible beside the shortcut');
      else assert(toast.width<=1, 'Narrow title retains the status for assistive reading without covering the shortcut');
    }
    await recent(p).locator('img').evaluate(async img=>{ await img.decode(); });
    await p.screenshot({path:join(out,`recent-title-${w}.png`)});
    if(w===1280){
      for(const [width,height] of [[1920,1080],[1280,480],[1101,500],[320,568]]){
        await p.setViewportSize({width,height});
        const adaptive=await validateBounds(p);
        assert(adaptive.controlHit,'Shortcut should be the visible hit target');
        assert.deepEqual(adaptive.overlaps,[]);
        assert(adaptive.box.right<=width && adaptive.box.bottom<=height);
        if(width>=1101){
          assert(adaptive.box.w>=178 && adaptive.box.h>=56,'Desktop shortcut remains readable');
          assert(adaptive.panel.y>=48,'Desktop action panel starts below the toolbar');
          assert(adaptive.panel.bottom<=adaptive.box.y,'Action panel stops before the shortcut');
        }
        await p.screenshot({path:join(out,`recent-title-${width}x${height}.png`)});
        report.views.push({width,height,adaptive,status:'PASS adaptive title'});
      }
      await p.setViewportSize({width:w,height:h});
      await p.reload({waitUntil:'domcontentloaded'});
      await recent(p).waitFor();
      assert.equal(await getId(p),'LEARNING_TCG','Shortcut persists across reload after play');
      await dismiss(p);
    }

    if(w>=961){await recent(p).focus();await p.keyboard.press('Enter');}
    else await recent(p).tap();
    await setupGame(p);
    await cover.waitFor();
    assert.equal(await getId(p),'LEARNING_TCG','Relaunch still enters standard problem/title flow');
    await cover.locator('button').filter({hasText:/ゲーム一覧へ/}).first().click();
    await button(p,'ミニゲーム').waitFor();
    assert.equal(await getId(p),'LEARNING_TCG','Cancel preserves the previous game');
    report.views.push({w,h,geom,status:'PASS normal route, save on battle, return, quick re-entry, cancel'});
    await c.close();
  }
  for(const [name,fixture] of [['locked',{recent:'LEARNING_TCG',clears:0}],['debug-id',{recent:'GAKURO_FANTASIA'}],['debug-arduboy',{recent:'ARDUBOY'}],['locked-re-chronicle',{recent:'RE_CHRONICLE',correct:5999}],['corrupt',{recent:'{"id":"LEARNING_TCG"}'}],['denied',{recent:'LEARNING_TCG',denied:true}]]){
    const c=await context(1280,800,fixture);const p=await title(c);
    assert.equal(await recent(p).count(),0,name);
    report.views.push({name,status:'PASS suppressed'});await c.close();
  }
  for(const [id,correct] of [['GAKURO_MONSTERS',0],['RE_CHRONICLE',6000]]){
    const c=await context(1280,800,{recent:id,correct});
    try{
      const p=await title(c);
      await recent(p).waitFor();
      assert.equal(await recent(p).getAttribute('data-recent-mini-game-id'),id);
      report.views.push({name:id,status:'PASS eligible recent shortcut'});
    }finally{await c.close();}
  }
  assert.deepEqual(report.errors,[]);
  report.status='PASS';
  console.log(JSON.stringify(report));
} finally {
  await writeFile(join(out,'results.json'),JSON.stringify(report,null,2));
  await browser.close();
}
