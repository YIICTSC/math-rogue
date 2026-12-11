/** Observational QA for the real App route; no battle state is injected. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const origin=process.env.APP_URL||'http://127.0.0.1:4197/';
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname),'Use an anonymous local app, never a live service');
const out=process.env.QA_OUTPUT||'/tmp/placement-tcg-ux-baseline';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
 '--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-software-rasterizer',
 '--num-raster-threads=1','--renderer-process-limit=1','--mute-audio',
]});
const report={viewports:{},assets:{},route:[],pageErrors:[]};
const imageRequests=[];
const b=(p,name)=>p.getByRole('button',{name,exact:true});
const pSel='.placement-tcg-board-half.player .placement-tcg-lane';
const save='learning_rogue_placement_tcg_run_v2';
const snapshots=['.placement-tcg-header','.placement-tcg-player-panel','.placement-tcg-opponent-panel','.placement-tcg-board','.placement-tcg-hand','.placement-tcg-log','.placement-tcg-mobile-actions button','.placement-tcg-end-button','.placement-tcg-modal-close'];

async function dismiss(p) {
 for (const name of ['あとで','後で','ランキングに参加しない','あとで決める']) {
  const ctl=p.getByText(name,{exact:true}).filter({visible:true}).first();
  if(await ctl.isVisible())await ctl.click({timeout:1200}).catch(()=>{});
 }
}
async function openRoute(p){
 await p.goto(origin,{waitUntil:'domcontentloaded',timeout:90_000});
 const menu=b(p,'ミニゲーム');
 await menu.waitFor({timeout:70_000});
 for(let i=0;i<6;i++){
   await dismiss(p);
   if(await menu.click({timeout:2200}).then(()=>true,()=>false))break;
 }
 await p.locator('button[data-mini-game-id=LEARNING_TCG]').click();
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
const geom=(p)=>p.evaluate(selectors=>{
 const r=x=>{const b=x.getBoundingClientRect(),s=getComputedStyle(x);return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),display:s.display,
   view:b.width>0&&b.height>0&&b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1,
   animation:s.animationName,duration:s.animationDuration};};
 return {width:innerWidth,height:innerHeight,bodyScroll:document.documentElement.scrollWidth,items:Object.fromEntries(selectors.map(s=>[s,r(document.querySelector(s)||document.createElement('div'))])),
   modal:[...document.querySelectorAll('.placement-tcg-modal-backdrop')].map(el=>({role:el.getAttribute('role'),label:el.getAttribute('aria-label'),labelledby:el.getAttribute('aria-labelledby')})),
   floatingLive:document.querySelectorAll('.placement-tcg-shell [aria-live], .placement-tcg-shell [role=status]').length,
   focused:document.activeElement?.className||document.activeElement?.tagName};
},snapshots);
const assetStages=async p=>p.evaluate(()=>{
 const root=document.querySelector('.placement-tcg-shell');
 const images=[...root.querySelectorAll('img')];
 return {images:images.length,decoded:images.filter(img=>img.complete&&img.naturalWidth>0).length,
  eagerHigh:images.filter(img=>img.loading==='eager'&&img.fetchPriority==='high').length,
  renderedFallbacks:root.querySelectorAll('.placement-tcg-card-art-fallback').length,
  lockedArtNaming:[...root.querySelectorAll('.placement-tcg-collection-grid .locked img[alt]')].filter(i=>Boolean(i.alt)).length};
});

let ctx;
try {
 ctx=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',hasTouch:true,serviceWorkers:'block'});
 await ctx.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(origin).origin ? route.continue() : route.abort());
 await ctx.addInitScript(()=>{
  // Authorize the project’s existing seven-clear launch gate for this anonymous fixture; no debug flags.
  localStorage.setItem('pixel_spire_clear_count_v1','7');
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
 });
 const p=await ctx.newPage();p.setDefaultTimeout(16_000);p.on('pageerror',e=>report.pageErrors.push(e.message));
 p.on('request',r=>{if(r.resourceType()==='image'&&r.url().startsWith(new URL(origin).origin))imageRequests.push(r.url());});
 await p.clock.setFixedTime(new Date('2026-12-03T05:30:06Z'));
 await openRoute(p);
 const root=p.locator('.placement-tcg-shell');
 await p.screenshot({path:join(out,'01-title-desktop.png')});
 const beforeEditor=imageRequests.length;
 await b(p,'DECK EDITOR').click();
 const mgr=root.locator('.placement-tcg-collection-grid');
 await mgr.waitFor();
 await p.waitForTimeout(750);
 report.assets.editor=await assetStages(p);
 report.assets.editor.attemptedUniqueLocalImageRequests=new Set(imageRequests.slice(beforeEditor)).size;
 report.assets.editor.catalogEntries=await mgr.locator(':scope > button').count();
 report.assets.editor.ownedEntries=await mgr.locator(':scope > button:not(.locked)').count();
 const saveDeck=b(p,'SAVE DECK');
 assert(await saveDeck.isVisible());
 await p.screenshot({path:join(out,'02-editor-desktop.png')});
 const editorHeader=root.locator('.placement-tcg-manager header button').first();
 await editorHeader.click();
 const beforeCollection=imageRequests.length;
 await b(p,'CARD COLLECTION').click();
 await mgr.waitFor();
 report.assets.collection=await assetStages(p);
 report.assets.collection.attemptedUniqueLocalImageRequests=new Set(imageRequests.slice(beforeCollection)).size;
 await editorHeader.click();

 await p.getByRole('button',{name:/^NEW RUN/}).click();
 const board=root.locator('.placement-tcg-board');
 await board.waitFor();
 assert.equal(await root.locator(pSel).count(),3);
 const startSave=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);
 assert.equal(startSave.version,2);
 assert(startSave.deck.length>=20);
 const hand=root.locator('.placement-tcg-hand');
 const card=hand.locator('.placement-tcg-card:not(.is-disabled).kind-unit').first();
 await card.waitFor();
 const name=await card.locator('.placement-tcg-card-name').innerText();
 await card.click();
 assert.equal(await board.locator('.is-targetable').count(),3);
 const focusability=await board.locator('.is-targetable').evaluateAll(els=>els.map(e=>({role:e.getAttribute('role'),tabIndex:e.tabIndex})));
 await board.locator(pSel).last().click();
 await board.locator(pSel).last().locator('.placement-tcg-unit-chip').waitFor();
 const deployFx=board.locator('.placement-tcg-lane-fx.deploy');
 await deployFx.first().waitFor();
 report.route.push({deployed:name,focusability,deployFxCount:await deployFx.count(),deployLabels:await deployFx.locator('b').allTextContents()});
 await p.screenshot({path:join(out,'03-deploy-desktop.png')});
 await root.locator('.placement-tcg-end-button').click();
 await p.waitForFunction(()=>document.querySelector('.placement-tcg-field-status b')?.textContent==='PLAYER PHASE' && document.querySelector('.placement-tcg-field-status span')?.textContent!=='TURN 01');
 const ready=board.locator(pSel).last().locator('.placement-tcg-unit-chip.can-attack');
 await ready.click();
 const attackFx=board.locator('.placement-tcg-lane-fx.attack');
 await attackFx.waitFor();
 report.route.push({attackLabels:await board.locator('.placement-tcg-lane-fx b').allTextContents(),readLog:await root.locator('.placement-tcg-log p').first().innerText()});
 await p.screenshot({path:join(out,'04-attack-desktop.png')});
 await p.waitForTimeout(950);
 const inspect=hand.locator('.placement-tcg-inspect-button').first();
 for(const [w,h] of [[1280,800],[390,844],[844,390]]){
  await p.setViewportSize({width:w,height:h});
  report.viewports[`${w}x${h}`]={battle:await geom(p)};
  await p.screenshot({path:join(out,`05-battle-${w}x${h}.png`)});
  await inspect.click();
  const detail=root.locator('.placement-tcg-inspect-modal');
  await detail.waitFor();
  const close=detail.locator('.placement-tcg-modal-close');
  report.viewports[`${w}x${h}`].detail=await geom(p);
  await p.screenshot({path:join(out,`06-detail-${w}x${h}.png`)});
  await close.click();
 }
 await p.emulateMedia({reducedMotion:'reduce'});
 await card.click().catch(()=>hand.locator('.placement-tcg-card:not(.is-disabled)').first().click());
 report.reducedMotionTarget=await board.locator('.is-targetable').first().evaluate(el=>({
  animation:getComputedStyle(el).animationName, duration:getComputedStyle(el).animationDuration,
  reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,
 })).catch(()=>null);
 const stored=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);
 assert.deepEqual(stored,startSave,'first battle UI progress does not rewrite run between reward checkpoints');
 await openRoute(p);
 await p.getByRole('button',{name:/^CONTINUE/}).click();
 await board.waitFor();
 assert.equal(await root.locator('.placement-tcg-field-status span').first().innerText(),'TURN 01');
 report.route.push('reload → continue same run restarts current battle at turn 1 (baseline)');
 assert.deepEqual(report.pageErrors,[]);
 console.log('PASS placement TCG real launch, collection/deck, valid deployment, real attack, viewport probes, and anonymous continuation');
} finally {
 await writeFile(join(out,'results.json'),JSON.stringify(report,null,2));
 await ctx?.close().catch(()=>{});
 await browser.close();
}
