/** Placement accessibility regression exercised through the real App route. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { dismissWebPlayLimitNotice } from './fixtures/web-play-limit-notice.mjs';

const origin=process.env.APP_URL||'http://127.0.0.1:4197/';
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname),'Use an anonymous local app, never a live service');
const out=process.env.QA_OUTPUT||'/tmp/placement-tcg-targets';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
 '--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-software-rasterizer',
 '--num-raster-threads=1','--renderer-process-limit=1','--mute-audio',
]});
const report={viewports:{},route:[],pageErrors:[]};
const b=(p,name)=>p.getByRole('button',{name,exact:true});
const pSel='.placement-tcg-board-half.player .placement-tcg-lane';
const save='learning_rogue_placement_tcg_run_v2';
async function dismiss(p) {
 await dismissWebPlayLimitNotice(p);
 for (const name of ['あとで','後で','ランキングに参加しない','あとで決める']) {
  const ctl=p.getByText(name,{exact:true}).filter({visible:true}).first();
  if(await ctl.isVisible())await ctl.click({timeout:1200}).catch(()=>{});
 }
}
async function openRoute(p){
 await p.goto(origin,{waitUntil:'domcontentloaded',timeout:90_000});
 const menu=b(p,'ミニゲーム');
 await menu.waitFor({timeout:70_000});
 const game=p.locator('button[data-mini-game-id=LEARNING_TCG]');
 for(let i=0;i<8;i++){
   await dismiss(p);
   if(await game.isVisible())break;
   await menu.click({timeout:2400}).catch(()=>{});
   if(await game.waitFor({timeout:1700}).then(()=>true,()=>false))break;
 }
 assert(await game.isVisible(),'TCG not found in the real selector: '+(await p.locator('body').innerText()).slice(0,1200));
 assert.equal(await game.getAttribute('data-mini-game-locked'),null,'Seven-clear fixture must unlock the actual game');
 await game.click();
 const mode=b(p,'この条件で開始');
 for(let i=0;i<8;i++){await dismiss(p);if(await mode.isVisible())break;await p.waitForTimeout(160);}
 if(!await mode.isEnabled())await p.getByRole('button',{name:/1ケタのたし算/}).first().click();
 await mode.click();
 const cover=p.locator('.illustrated-mini-entry');
 await cover.waitFor();
 const start=cover.locator('button').filter({hasText:/はじめる|開始|START/i}).first();
 assert(await start.isVisible(), (await cover.innerText()).slice(0,800));
 await start.click();
 await p.locator('.placement-tcg-shell.is-start').waitFor();
 report.route.push('App → mini-game selector → problem selector → illustrated title → Tactical Classroom');
}
const playerLane = (p, n) => p.locator(pSel).nth(n);
const choice = (p, n) => p.locator(`[data-tcg-placement-lane="${n}"]`);
const unit = p => p.locator('.placement-tcg-hand .placement-tcg-card.kind-unit:not(.is-disabled)').first();
const whichEnd = p => p.locator('[data-tcg-end-turn]:visible');
const cancel = p => p.locator('[data-tcg-placement-cancel]:visible');
const handCount = p => p.locator('.placement-tcg-hand [data-tcg-hand-card]').count();
const viewGeometry = p => p.evaluate(() => {
 const rect=e=>{if(!e) return null; const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bot:r.bottom,right:r.right};};
 const find=s=>document.querySelector(s);
 const control=Array.from(document.querySelectorAll('[data-tcg-end-turn]')).find(e=>e.getClientRects().length);
 const lanes=[...document.querySelectorAll('[data-tcg-placement-lane]')].map(rect);
 return { board:rect(find('.placement-tcg-board')), hand:rect(find('.placement-tcg-hand-zone')), footer:rect(find('[data-tcg-action-footer]')),
  control:rect(control), lanes, y:innerHeight,x:innerWidth, width:document.documentElement.scrollWidth };
});
const activeLane = p => p.evaluate(() => document.activeElement?.getAttribute('data-tcg-placement-lane'));
const cardFocus = (p,card) => card.evaluate(e=>document.activeElement===e);

async function openBattle(p) {
 await p.clock.setFixedTime(new Date('2026-12-03T05:30:06Z'));
 await openRoute(p);
 await p.getByRole('button',{name:/^NEW RUN/}).click();
 await p.locator('.placement-tcg-board').waitFor();
 await unit(p).waitFor();
}
async function observe(p, label) {
 const geom=await viewGeometry(p);
 report.viewports[label]=geom;
 await p.screenshot({path:join(out,`${label}.png`)});
 assert.equal(geom.width,geom.x,'No horizontal viewport overflow');
 assert(geom.control?.w>=44 && geom.control?.h>=44,'End turn touch target');
 assert(geom.lanes.length===3 && geom.lanes.every(x=>x.w>=44&&x.h>=44&&x.y>=0&&x.bot<=geom.y+1),'Three wholly visible 44px lane buttons');
 assert(geom.lanes[2].bot<=geom.hand.y+1,'Player lanes do not overlap hand: '+JSON.stringify(geom));
 if (geom.x<961) {
  assert(geom.board.bot<=geom.hand.y+1 && geom.hand.bot<=geom.footer.y+1 && geom.footer.bot<=geom.y+1,'Separate visible board, hand, and footer');
  assert(geom.control.y>=geom.footer.y && geom.control.bot<=geom.footer.bot+1,'Control stays inside its stable footer');
 }
}
const pressPad = (p,button) => p.evaluate(button=>{
 window.__testPads=[{connected:true,id:'tcg-test',mapping:'standard',index:0,axes:[0,0,0,0],
  buttons:Array.from({length:17},(_,i)=>({pressed:i===button,touched:i===button,value:i===button?1:0}))}];
},button);

const contexts=[];
try {
 for(const [w,h] of [[1280,800],[390,844],[844,390]].filter(([w])=>!process.env.QA_ONLY||Number(process.env.QA_ONLY)===w)) {
  const context=await browser.newContext({viewport:{width:w,height:h},locale:'ja-JP',hasTouch:w<961,serviceWorkers:'block'});
  contexts.push(context);
  await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(origin).origin ? route.continue() : route.abort());
  await context.addInitScript(()=>{
   localStorage.setItem('pixel_spire_clear_count_v1','7');
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
   window.__testPads=[null];navigator.getGamepads=()=>window.__testPads;
  });
  const p=await context.newPage();p.setDefaultTimeout(20_000);
  p.on('pageerror',e=>report.pageErrors.push(e.message));
  await openBattle(p);
  const original=await p.evaluate(k=>localStorage.getItem(k),save);
  const initial=unit(p);
  const before=await handCount(p);
  if(w>=961) {
   await initial.press('Enter');
   await p.waitForFunction(()=>document.activeElement?.getAttribute('data-tcg-placement-lane')==='0');
   await p.keyboard.press('Escape');
   assert.equal(await choice(p,0).count(),0);
   assert(await cardFocus(p,initial),'Escape restores focus to the originating hand card');
   assert.equal(await handCount(p),before,'Cancel does not consume a card');
   await pressPad(p,-1);
   await p.waitForFunction(()=>document.body.classList.contains('gamepad-connected'));
   await initial.focus();
   await pressPad(p,0);
   await p.waitForFunction(()=>document.activeElement?.getAttribute('data-tcg-placement-lane')==='0');
   await pressPad(p,-1);
   await p.waitForTimeout(130);
   await pressPad(p,15);
   await p.waitForFunction(()=>document.activeElement?.getAttribute('data-tcg-placement-lane')==='1');
   await pressPad(p,-1);
   await p.waitForTimeout(130);
   await pressPad(p,1);
   await choice(p,0).waitFor({state:'detached'});
   assert(await cardFocus(p,initial),'Controller B returns to the originating card');
   await p.evaluate(()=>{window.__testPads=[null];});
   await p.waitForFunction(()=>!document.body.classList.contains('gamepad-connected'));
   await initial.press('Enter');
   assert.equal(await activeLane(p),'0');
   await observe(p,'desktop-all-legal');
   await choice(p,2).press('Space');
  } else {
   await initial.tap();
   assert.equal(await choice(p,2).getAttribute('aria-disabled'),'false');
   await cancel(p).tap();
   assert.equal(await choice(p,2).count(),0);
   assert(await cardFocus(p,initial),'Cancel button restores focus');
   await initial.tap();
   await observe(p,`touch-${w}-all-legal`);
   await choice(p,2).tap();
  }
  await playerLane(p,2).locator('.placement-tcg-unit-chip').waitFor();
  assert.equal(await handCount(p),before-1,'A legal confirmation consumes exactly one card');
  assert.equal(await choice(p,0).count(),0);
  await whichEnd(p).click();
  await p.waitForFunction(()=>document.querySelector('.placement-tcg-field-status b')?.textContent==='PLAYER PHASE'&&document.querySelector('.placement-tcg-field-status span')?.textContent==='TURN 02');
  const second=unit(p);
  const currentCount=await handCount(p);
  if(w>=961)await second.press('Enter');else await second.tap();
  const blocked=choice(p,2);
  assert.equal(await blocked.getAttribute('aria-disabled'),'true');
  assert.match(await blocked.getAttribute('aria-label'),/ユニット枠が満員/);
  assert.equal(await choice(p,0).getAttribute('aria-disabled'),'false');
  const sp=await p.locator(w>=961?'.placement-tcg-sp-display b':'[data-tcg-action-footer] span:nth-child(2) b').innerText();
  if(w>=961){ await blocked.focus(); await p.keyboard.press('Enter'); }
  else { const r=await blocked.boundingBox(); assert(r); await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2); }
  assert.equal(await handCount(p),currentCount);
  assert.equal(await p.locator(w>=961?'.placement-tcg-sp-display b':'[data-tcg-action-footer] span:nth-child(2) b').innerText(),sp);
  assert.equal(await blocked.getAttribute('aria-disabled'),'true');
  await p.emulateMedia({reducedMotion:'reduce'});
  const motion=await blocked.evaluate(el=>({matches:matchMedia('(prefers-reduced-motion:reduce)').matches,animation:getComputedStyle(el.parentElement).animationName}));
  assert.deepEqual(motion,{matches:true,animation:'none'});
  await p.locator('.placement-tcg-lane-fx').first().waitFor({state:'detached',timeout:2000});
  await observe(p,`${w}-occupied-right`);
  if(w>=961) await choice(p,0).press('Enter'); else await choice(p,0).tap();
  assert.equal(await handCount(p),currentCount-1);
  await playerLane(p,0).locator('.placement-tcg-unit-chip').waitFor();
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),save),original,'No new persistence before existing checkpoints');
  report.route.push(`PASS ${w}x${h}: real launch, cancel/focus, legal play, invalid occupied target, resources and persistence`);
  await context.close();
 }
 assert.deepEqual(report.pageErrors,[]);
 console.log(report.route.join('; '));
} finally {
 await writeFile(join(out,'results.json'),JSON.stringify(report,null,2));
 await Promise.all(contexts.map(c=>c.close().catch(()=>{})));
 await browser.close();
}
