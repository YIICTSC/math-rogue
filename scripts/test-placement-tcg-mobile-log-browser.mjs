/** Mobile battle log regression exercised through the real App route. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { dismissWebPlayLimitNotice } from './fixtures/web-play-limit-notice.mjs';

const origin=process.env.APP_URL||'http://127.0.0.1:4197/';
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname),'Use an anonymous local app, never a live service');
const out=process.env.QA_OUTPUT||'/tmp/placement-tcg-mobile-log';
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
  await p.clock.setFixedTime(new Date('2026-12-03T05:30:06Z'));
  await openRoute(p);
  await p.getByRole('button',{name:/^NEW RUN/}).click();
  await p.locator('.placement-tcg-board').waitFor();
  const trigger=b(p,'対戦ログ');
  const desktop=p.locator('.placement-tcg-player-panel .placement-tcg-log p');
  const dialog=p.getByRole('dialog',{name:'対戦ログ',exact:true});
  const close=b(dialog,'閉じる');
  const original=await p.evaluate(k=>localStorage.getItem(k),save);
  const initial=await desktop.allTextContents();
  assert.equal(initial.length,1);
  assert.match(initial[0],/デュエル開始/);
  if(w>=961) {
   assert(await desktop.first().isVisible(),'Desktop keeps its original visible log');
   assert.equal(await trigger.count(),0,'No mobile trigger on desktop');
   continue;
  }
  assert.equal(await desktop.first().isVisible(),false);
  const card=p.locator('.placement-tcg-hand .placement-tcg-card.kind-unit:not(.is-disabled)').first();
  const lane=p.locator('[data-tcg-placement-lane="2"]');
  const footer=p.locator('[data-tcg-action-footer]');
  const rect=async loc=>{const bb=await loc.boundingBox();assert(bb);return bb;};
  const before=await rect(footer);
  assert((await rect(p.locator('.placement-tcg-board'))).y+(await rect(p.locator('.placement-tcg-board'))).height<=(await rect(p.locator('.placement-tcg-hand-zone'))).y+1);
  assert((await rect(p.locator('.placement-tcg-hand-zone'))).y+(await rect(p.locator('.placement-tcg-hand-zone'))).height<=before.y+1);
  assert(before.y+before.height<=h+1);
  assert((await rect(trigger)).width>=44&&(await rect(trigger)).height>=44);
  await card.tap();
  await lane.waitFor();
  await trigger.tap();
  await dialog.waitFor();
  assert.equal(await close.evaluate(e=>e===document.activeElement),true);
  assert.deepEqual(await dialog.locator('li').allTextContents(),initial);
  assert((await rect(close)).width>=44&&(await rect(close)).height>=44);
  const oldFocus=await p.evaluate(()=>document.activeElement?.textContent);
  await p.keyboard.press('Tab');
  assert(await dialog.evaluate(d=>d.contains(document.activeElement)),'Tab stays inside native modal');
  await p.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);
  assert(await lane.isVisible(),'Escape closes log without cancelling placement');
  await lane.tap();
  await p.locator(pSel).nth(2).locator('.placement-tcg-unit-chip').waitFor();
  await p.locator('[data-tcg-end-turn]:visible').tap();
  await p.waitForFunction(()=>document.querySelector('.placement-tcg-field-status b')?.textContent==='PLAYER PHASE'&&document.querySelector('.placement-tcg-field-status span')?.textContent==='TURN 02');
  const settled=await desktop.allTextContents();
  assert(settled.length>2);
  await p.locator('.placement-tcg-lane-fx').first().waitFor({state:'detached',timeout:2000});
  assert.deepEqual(await rect(footer),before,'Log does not reshape the existing footer');
  await p.screenshot({path:join(out,`${w}-closed.png`)});
  await p.emulateMedia({reducedMotion:'reduce'});
  await trigger.tap();
  await dialog.waitFor();
  assert.deepEqual(await dialog.locator('li').allTextContents(),settled,'Exact original log order, no generated events');
  assert.deepEqual(await dialog.evaluate(el=>[getComputedStyle(el).animationName,getComputedStyle(el).transitionDuration]),['none','0s']);
  await p.screenshot({path:join(out,`${w}-opened.png`)});
  await close.tap();
  await dialog.waitFor({state:'hidden'});
  assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);
  if(w===844) {
   await pressPad(p,-1);
   await p.waitForFunction(()=>document.body.classList.contains('gamepad-connected'));
   await trigger.focus();
   await pressPad(p,0);
   await dialog.waitFor();
   await pressPad(p,-1);
   await p.waitForTimeout(130);
   await pressPad(p,1);
   await dialog.waitFor({state:'hidden'});
   assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);
   await p.evaluate(()=>{window.__testPads=[null];});
   await trigger.tap();
   await dialog.waitFor();
   await p.setViewportSize({width:1280,height:800});
   await dialog.waitFor({state:'hidden'});
   assert(await desktop.first().isVisible(),'A resize to desktop closes the modal');
  }
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),save),original);
  report.viewports[`${w}x${h}`]={initial,settled,footer:before,keyboardInitialFocus:oldFocus,controller:w===844?'A opens / B closes and restores focus':null};
  await context.close();
 }
 assert.deepEqual(report.pageErrors,[]);
 console.log('PASS mobile battle log and compatible desktop route',Object.keys(report.viewports));
} finally {
 await writeFile(join(out,'results.json'),JSON.stringify(report,null,2));
 await Promise.all(contexts.map(c=>c.close().catch(()=>{})));
 await browser.close();
}
