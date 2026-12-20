import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const pages='https://yiictsc.github.io/math-rogue/';
const branded='https://learning-rogue.yishigeict.chatgpt.site/';
const expectedAsset='App-BBNh4FcO.js';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function verifyAsset(url){
 for(let i=0;i<16;i++){
  const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)}).catch(()=>null);
  if(response?.ok&& (await response.text()).includes(expectedAsset)){
   console.log('PASS exact released app asset',new URL(url).host,expectedAsset);
   return;
  }
  if(i<15)await sleep(12000);
 }
 throw Error('Exact hotfix app asset did not appear during the poll: '+url);
}

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const button=(page,name)=>page.getByRole('button',{name,exact:typeof name==='string'});
const tile=p=>p.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]');
async function dismissNotice(p){
 const notice=p.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
 if(await notice.isVisible())await notice.getByRole('button',{name:'わかった！',exact:true}).tap();
}

async function chooseTopic(p){
 const picker=p.locator('[data-gamepad-initial-scope^=mode-selection-]').first();
 await picker.waitFor();
 const math=button(picker,/^(計算|けいさん)$/).first();
 if(await math.isVisible())await math.tap();
 await button(picker,/1(?:けた|ケタ).*(?:たしざん|たし算)/).first().tap();
 await button(picker,/この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/).first().tap();
 await button(p,'お題図鑑').tap({timeout:60000});
 await p.locator('[data-asr-library-entry]').first().waitFor();
 const count=await p.locator('[data-asr-library-entry]').count();
 assert.equal(count,13,'hotfix should leave the existing 13-title library unchanged');
 assert.equal(await p.locator('.asr-action-stage,.asr-original,.asr-chapter-menu').count(),0);
}

async function contextFor(url,viewport){
 const ctx=await browser.newContext({viewport,locale:'ja-JP',isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const origin=new URL(url).origin;
 await ctx.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 return ctx;
}

async function returning(url,width,height){
 const ctx=await contextFor(url,{width,height});
 const progressKey='learning-rogue:licensed-pocket-wave:v1';
 const fixture=JSON.stringify({v:1,entries:{'gym/pocket-breakout-v':{best:7}}});
 await ctx.addInitScript(({progressKey,fixture})=>{
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
  if(!localStorage.getItem(progressKey))localStorage.setItem(progressKey,fixture);
 },{progressKey,fixture});
 const p=await ctx.newPage();
 p.setDefaultTimeout(40000);
 try{
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await button(p,'ミニゲーム').waitFor({timeout:90000});
  await dismissNotice(p);
  await button(p,'ミニゲーム').tap();
  await p.locator('.mini-launch-grid').waitFor();
  assert.equal(await tile(p).count(),0,'normal launcher does not show Rush');
  await button(p,'タイトルへ戻る').tap();
  await button(p,/^v1\.1\.1 YUSUKE ISHIGE$/).tap();
  const release=p.locator('[data-gamepad-initial-scope=release-notes]');
  await release.waitFor();
  for(let i=0;i<10;i++)await button(release,'System Release Notes v1.1.1').tap();
  const shortcut=p.locator('[data-debug-rush-launch]');
  await shortcut.waitFor({timeout:60000});
  const count=await p.locator('[data-debug-card]').count();
  assert(count>0&&count<=36,'actual Debug Menu rendered only one default card page');
  await shortcut.tap();
  await chooseTopic(p);
  const earlier=p.locator('[data-asr-library-entry="gym/pocket-breakout-v"]');
  assert.equal(await earlier.isDisabled(),false);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),progressKey),fixture);
  console.log('PASS live real Release Notes → Debug Menu → topic → encyclopedia; normal gate and existing save intact',new URL(url).host,width,height);
 }catch(error){
  console.error('Visible body after returning-route failure',new URL(url).host,width,height,(await p.locator('body').innerText({timeout:2000}).catch(()=>'' )).slice(0,1700));
  throw error;
 }finally{await ctx.close();}
}

async function fresh(url){
 const ctx=await contextFor(url,{width:390,height:844});
 const p=await ctx.newPage();
 p.setDefaultTimeout(40000);
 try{
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.locator('[data-first-adventure-title]').waitFor({timeout:90000});
  const shortcut=p.locator('[data-debug-rush-first-launch]');
  assert.equal(await shortcut.count(),0,'ordinary first title has no debug shortcut');
  await p.goto(url+'?adminDebug=1',{waitUntil:'domcontentloaded'});
  await shortcut.waitFor({timeout:90000});
  await dismissNotice(p);
  await shortcut.tap();
  await chooseTopic(p);
  console.log('PASS live fresh browser → debug-only shortcut → topic → encyclopedia',new URL(url).host);
 }catch(error){
  console.error('Visible body after first-route failure',new URL(url).host,(await p.locator('body').innerText({timeout:2000}).catch(()=>'' )).slice(0,1700));
  throw error;
 }finally{await ctx.close();}
}
try{
 const sites=[verifyAsset(pages).then(()=>returning(pages,390,844)),
  verifyAsset(branded).then(async ()=>{
   const cases=await Promise.allSettled([returning(branded,844,390),fresh(branded)]);
   const failed=cases.filter(r=>r.status==='rejected').map(r=>r.reason);
   if(failed.length)throw new AggregateError(failed,'Branded-host scenarios failed');
  })];
 const results=await Promise.allSettled(sites);
 const failures=results.filter(r=>r.status==='rejected').map(r=>r.reason);
 if(failures.length)throw new AggregateError(failures,'One or more live touch smoke scenarios failed');
}finally{await browser.close();}
