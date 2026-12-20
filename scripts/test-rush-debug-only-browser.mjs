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
 // Exercise the real first-visit screen with NO seeded account, learning, or progress.
 const fresh=await browser.newContext({viewport:{width:390,height:844},locale:'ja-JP',hasTouch:true,isMobile:true,serviceWorkers:'block'});
 await fresh.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(root).origin?route.continue():route.abort());
 const first=await fresh.newPage();
 first.setDefaultTimeout(30000);
 const entry=first.locator('[data-debug-rush-first-launch]');
 const dismissNotice=async page=>{
  const notice=page.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if(await notice.isVisible())await notice.getByRole('button',{name:'わかった！'}).tap();
 };
 await first.goto(root,{waitUntil:'domcontentloaded'});
 await first.locator('[data-first-adventure-title]').waitFor({timeout:90000});
 assert.equal(await entry.count(),0,'first-run public title has no Rush debug button');
 await first.goto(root+'?adminDebug=1',{waitUntil:'domcontentloaded'});
 await entry.waitFor({timeout:90000});
 await dismissNotice(first);
 await entry.tap();
 const chooseFirst=async page=>{
  const picker=page.locator('[data-gamepad-initial-scope^=mode-selection-]').first();
  await picker.waitFor();
  const math=picker.getByRole('button',{name:/^(計算|けいさん)$/}).first();
  if(await math.isVisible())await math.tap();
  await picker.getByRole('button',{name:/1(?:けた|ケタ).*(?:たしざん|たし算)/}).first().tap();
  await picker.getByRole('button',{name:/この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/}).first().tap();
 };
 let finishLoading;
 const canLoad=new Promise(resolve=>{finishLoading=resolve;});
 let intercepted=false;
 const target=/\/AfterSchoolRush-[\w-]+\.js(?:\?.*)?$/i;
 await first.route(target,async route=>{intercepted=true;await canLoad;await route.continue();});
 try{
  await chooseFirst(first);
  const loadState=first.locator('[data-rush-loading]');
  await loadState.waitFor();
  for(let i=0;i<30&&!intercepted;i++)await sleepers(100);
  assert.equal(intercepted,true,'production Rush module is actually delayed by the fixture');
  assert.match(await loadState.getByRole('status').innerText(),/ミニゲームラッシュ/);
  await loadState.getByRole('button',{name:'ミニゲームに戻る',exact:true}).tap();
  await first.locator('.mini-launch-grid').waitFor();
 }finally{finishLoading();}
 await first.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]').tap();
 await chooseFirst(first);
 await button(first,'お題図鑑').waitFor();
 if(screenshots)await first.screenshot({path:join(screenshots,'debug-rush-first-visit-390.png')});
 await fresh.close();
 console.log('PASS unseeded first visit, mobile tap, loading/back/reentry and Rush title');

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
  };
  const open=async()=>{
   for(let tries=0;tries<65;tries++){
    const notice=p.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
    if(await notice.isVisible()){await notice.getByRole('button',{name:'わかった！'}).click();continue;}
    const grade=p.locator('[data-gamepad-initial-scope="student-grade"] [data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').first();
    if(await grade.isVisible()&&await grade.click({timeout:1300}).then(()=>true,()=>false))continue;
    const later=p.getByRole('button',{name:/^(あとで|後で|あとで決める|あとで きめる|ランキングに参加しない|ランキングに さんかしない)$/}).first();
    if(await later.isVisible()&&await later.click({timeout:1200}).then(()=>true,()=>false))continue;
    const mini=button(p,'ミニゲーム');
    if(await mini.isVisible()&&await mini.click({timeout:1500}).then(()=>true,()=>false)){
     if(await p.locator('.mini-launch-grid').waitFor({timeout:3500}).then(()=>true,()=>false))return;
    }
    await p.waitForTimeout(400);
   }
   throw Error('Could not open regular mini-game menu: '+(await p.locator('body').innerText()).slice(0,2000));
  };
  const storage=()=>p.evaluate(([r,g])=>[localStorage.getItem(r),localStorage.getItem(g)],[recent,pocket]);
  await go('?play=after-school-rush&miniGame=AFTER_SCHOOL_RUSH&debug=1');
  assert.equal(await p.locator('[data-recent-mini-game-id=AFTER_SCHOOL_RUSH]').count(),0);
  assert.equal(await p.locator('.asr-root').count(),0,'normal direct request may not open Rush');
  await open();assert.equal(await tile.count(),0,'public launcher omits Rush and its empty slot');
  const visible=await p.locator('.mini-launch-grid button[data-mini-game-id]').evaluateAll(elements=>elements.map(el=>el.getAttribute('data-mini-game-id')));
  for(const id of ['GAKURO_ISLAND','GAKURO_MONSTERS','GO_HOME']){
   assert.equal(visible.filter(value=>value===id).length,1,`normal neighbor ${id} is listed once`);
  }
  assert(visible.indexOf('GAKURO_MONSTERS')<visible.indexOf('GO_HOME'),'normal relative list order remains intact');
  assert.equal(visible.length,new Set(visible).size);
  assert.deepEqual(await storage(),['AFTER_SCHOOL_RUSH',progress],'ordinary visit does not delete old Rush saves');
  if(screenshots)await p.screenshot({path:join(screenshots,'normal-rush-absent-'+w+'.png')});

  await go('?adminDebug=1');await open();assert.equal(await tile.count(),1,'only official debug enables its one tile');
  if(w===1280){
   await button(p,'タイトルへ戻る').click();
   await button(p,'デバッグメニュー').click();
   const shortcut=p.locator('[data-debug-rush-launch]');
   await shortcut.waitFor();
   const cards=await p.locator('[data-debug-card]').count();
   assert(cards>0&&cards<=36,'debug controls are reachable without mounting the whole catalogue');
   await shortcut.click();
  }else{
   await tile.tap();
  }
  const picker=p.locator('[data-gamepad-initial-scope^=mode-selection-]').first();
  await picker.waitFor();
  const math=picker.getByRole('button',{name:/^(計算|けいさん)$/}).first();
  if(await math.isVisible())await math.click();
  await picker.getByRole('button',{name:/1(?:けた|ケタ).*(?:たしざん|たし算)/}).first().click();
  await picker.getByRole('button',{name:/この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/}).first().click();
  await button(p,'お題図鑑').waitFor();
  await button(p,'お題図鑑').click();
  const unlocked=p.locator('[data-asr-library-entry="gym/pocket-breakout-v"]');
  await unlocked.waitFor();assert.equal(await unlocked.isDisabled(),false,'earlier earned full edition remains accessible in debug');
  await button(p,/タイトルへ/).click();
  await button(p,/^ミックスラッシュ/).click();
  await p.locator('.asr-native-cabinet[data-asr-phase=ready]').waitFor();
  assert.equal(await p.locator('.asr-action-stage,.asr-original,.asr-chapter-menu').count(),0);
  await p.getByRole('button',{name:'一時停止',exact:true}).click();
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
