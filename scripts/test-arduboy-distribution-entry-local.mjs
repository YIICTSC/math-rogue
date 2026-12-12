import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const app=new URL(process.env.APP_URL||'http://127.0.0.1:4197/');
assert.equal(app.hostname,'127.0.0.1');
const debug=new URL(app);debug.searchParams.set('adminDebug','1');
const browser=await chromium.launch({args:['--no-sandbox','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
const errors=[],external=[];
async function visit(url,viewport,hasTouch){
 const context=await browser.newContext({viewport,hasTouch,locale:'en-US',serviceWorkers:'block'});
 await context.route('**/*',route=>{
  const u=new URL(route.request().url());
  return u.origin===app.origin||u.protocol==='blob:'||u.protocol==='data:'?route.continue():route.abort();
 });
 await context.addInitScript(()=>{
  if(window!==window.top)return;
  localStorage.setItem('pixel_spire_language_mode_v1','ENGLISH');
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
 });
 const page=await context.newPage();
 page.setDefaultTimeout(30000);
 page.on('request',r=>{if(/ardens|bloggingadeadhorse/i.test(r.url())&&!r.url().startsWith(app.origin))external.push(r.url());});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:100000});
 await page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/}).first().click({timeout:65000});
 const grid=page.locator('.mini-game-select-grid');await grid.waitFor();
 return {context,page,grid,entry:grid.locator('[data-mini-game-id="ARDUBOY"]')};
}
try{
 const regular=await visit(app,{width:1280,height:800},false);
 assert.equal(await regular.entry.count(),0);
 assert.equal(await regular.grid.locator('[data-mini-game-id="GAKURO_ISLAND"]').count(),1);
 assert.equal(await regular.page.locator('[data-arduboy-simulator]').count(),0);
 await regular.context.close();
 for(const viewport of [{width:390,height:844},{width:568,height:320}]){
  const d=await visit(debug,viewport,true);
  assert.equal(await d.entry.count(),1);
  await d.entry.tap();
  const player=d.page.locator('[data-arduboy-simulator]');
  await player.waitFor();
  assert.equal(await player.locator('[data-arduboy-game]').count(),116);
  assert.match(await player.locator('[data-arduboy-game]').first().innerText(),/Hopper/);
  await player.locator('[data-arduboy-input]').setInputFiles({name:'data.bin',mimeType:'application/octet-stream',buffer:Buffer.from([1,2,3,4])});
  await player.getByRole('status').filter({hasText:/FX data only/}).waitFor();
  assert.equal(await player.locator('.arduboy-display iframe').count(),0);
  const back=d.page.locator('.arduboy-header button').first();const hit=await back.boundingBox();
  assert(hit&&hit.height>=44&&hit.x>=0&&hit.y>=0&&hit.x+hit.width<=viewport.width+1&&hit.y+hit.height<=viewport.height+1);
  await back.tap();await player.waitFor({state:'detached'});await d.entry.waitFor();
  await d.context.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS ordinary title hides Arduboy, approved debug route opens the real 116-item catalog at 390×844 and 568×320, rejects an FX data-only BIN, returns to launcher, and contacts no engine or cart server.');
 console.log('Scope: local route, layout and catalog only. External Ardens/ROM execution, physical devices and supervised hosted verification were not tested.');
}finally{await browser.close();}
