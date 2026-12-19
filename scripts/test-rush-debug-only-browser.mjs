import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const root='http://127.0.0.1:4479/';
const screenshots=process.env.QA_OUTPUT;
const recent='learning_rogue_recent_mini_game_v1';
const pocket='learning-rogue:licensed-pocket-wave:v1';
const progress=JSON.stringify({v:1,entries:{'gym/pocket-breakout-v':{best:7}}});
const args=['./node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4479','--strictPort'];
const server=spawn(process.execPath,args,{stdio:['ignore','inherit','inherit']});
let browser;
const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'});
const sleepers=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try{
 for(let i=0;i<120;i++){
  if((await fetch(root).catch(()=>null))?.ok)break;
  assert.equal(server.exitCode,null,'Vite production preview unexpectedly exited');
  if(i===119)throw Error('Production preview was not reachable');
  await sleepers(250);
 }
 if(screenshots)await mkdir(screenshots,{recursive:true});
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 for(const [w,h] of [[1280,800],[390,844],[844,390]]){
  const ctx=await browser.newContext({viewport:{width:w,height:h},locale:'ja-JP',hasTouch:w<961,serviceWorkers:'block'});
  await ctx.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(root).origin?route.continue():route.abort());
  await ctx.addInitScript(({recent,pocket,progress})=>{
   localStorage.setItem('pixel_spire_clear_count_v1','7');
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
   if(!localStorage.getItem(recent))localStorage.setItem(recent,'AFTER_SCHOOL_RUSH');
   if(!localStorage.getItem(pocket))localStorage.setItem(pocket,progress);
  },{recent,pocket,progress});
  const p=await ctx.newPage();p.setDefaultTimeout(30_000);
  const tile=p.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]');
  const go=async(query='')=>{
   await p.goto(root+query,{waitUntil:'domcontentloaded'});
   await button(p,'ミニゲーム').waitFor({timeout:90000});
   for(const name of ['あとで','後で','ランキングに参加しない','あとで決める']){
    const popup=p.getByText(name,{exact:true}).filter({visible:true}).first();
    if(await popup.isVisible())await popup.click({timeout:1500}).catch(()=>{});
   }
  };
  const open=async()=>{await button(p,'ミニゲーム').click();await p.locator('.mini-launch-grid').waitFor();};
  const storage=()=>p.evaluate(([r,g])=>[localStorage.getItem(r),localStorage.getItem(g)],[recent,pocket]);
  await go('?play=after-school-rush&miniGame=AFTER_SCHOOL_RUSH&debug=1');
  assert.equal(await p.locator('[data-recent-mini-game-id=AFTER_SCHOOL_RUSH]').count(),0);
  assert.equal(await p.locator('.asr-root').count(),0,'normal direct request may not open Rush');
  await open();assert.equal(await tile.count(),0,'public launcher omits Rush and its empty slot');
  const visible=await p.locator('.mini-launch-grid button[data-mini-game-id]').evaluateAll(elements=>elements.map(el=>el.getAttribute('data-mini-game-id')));
  assert(visible.includes('GO_HOME'),'the next normal game remains listed');
  assert.deepEqual(visible.slice(visible.indexOf('GO_HOME')-1,visible.indexOf('GO_HOME')+1),['GAKURO_ISLAND','GO_HOME']);
  assert.equal(visible.length,new Set(visible).size);
  if(screenshots)await p.screenshot({path:join(screenshots,'normal-rush-absent-'+w+'.png')});

  await go('?adminDebug=1');await open();assert.equal(await tile.count(),1,'only official debug enables its one tile');
  await tile.click();
  const confirm=button(p,'この条件で開始'),arithmetic=button(p,/1ケタのたし算/).first(),archive=button(p,'お題図鑑');
  await Promise.any([confirm.waitFor(),arithmetic.waitFor(),archive.waitFor()]);
  if(!await archive.isVisible()){
   if(!await confirm.isVisible()||!await confirm.isEnabled())await arithmetic.click();
   await confirm.click();
  }
  await archive.waitFor();
  await button(p,'お題図鑑').click();await button(p,/07/).click();
  const unlocked=p.locator('[data-asr-library-entry="gym/pocket-breakout-v"]');
  await unlocked.waitFor();assert.equal(await unlocked.isDisabled(),false,'earlier earned full edition remains accessible in debug');
  await button(p,/タイトルへ/).click();
  await button(p,/^ミックスラッシュ/).click();
  await p.locator('.asr-action-stage').waitFor();
  if(screenshots)await p.screenshot({path:join(screenshots,'debug-rush-playable-'+w+'.png')});
  assert.deepEqual(await storage(),['AFTER_SCHOOL_RUSH',progress]);

  await go();await open();
  assert.equal(await tile.count(),0,'a prior debug session does not enable the public launcher');
  assert.equal(await p.locator('.asr-root').count(),0);
  assert.deepEqual(await storage(),['AFTER_SCHOOL_RUSH',progress]);
  await ctx.close();
  console.log('PASS production debug-only Rush, retained saves and compact public list',w,h);
 }
}finally{
 await browser?.close();
 server.kill('SIGTERM');
}
