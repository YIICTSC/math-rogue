import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const proof='tmp/re-chronicle-desktop-public';await mkdir(proof,{recursive:true});
const urls=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'];
const cases=urls.flatMap((url,i)=>[{url,label:(i?'custom':'pages')+'-normal',noGL:false},{url,label:(i?'custom':'pages')+'-no-webgl',noGL:true}]);
const key='learning-rogue:re-chronicle:v1';
const button=(p,s)=>p.getByRole('button',{name:s,exact:true});
const receipt=[];let failures=0;
for(const {url,label,noGL} of cases){
 const origin=new URL(url).origin;
 const browser=await chromium.launch({headless:true,args:noGL?['--disable-webgl','--disable-gpu']:[]});
 const context=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block'});
 const page=await context.newPage();page.setDefaultTimeout(30000);
 const errors=[],consoleEvents=[],bad=[],pending=[],chunks=new Map(),failedRequests=[];
 let phase='boot';
 const record={url,label,noGL,browser:browser.version(),errors,consoleEvents,bad,failedRequests};
 page.on('pageerror',e=>errors.push(e.stack||e.message));
 page.on('console',m=>{if(['error','warning'].includes(m.type()))consoleEvents.push({type:m.type(),text:m.text().slice(0,1000),location:m.location()})});
 page.on('requestfailed',r=>{if(new URL(r.url()).origin===origin&&!/\.(?:mp3|ogg|wav|opus|flac)(?:$|\?)/i.test(r.url()))failedRequests.push([r.url(),r.failure()?.errorText])});
 page.on('response',r=>{const u=new URL(r.url());if(u.origin!==origin)return;
 if(r.status()>=400)bad.push([r.status(),u.pathname]);
 if(r.ok()&&/\/assets\/[^/]+\.(?:js|css)$/.test(u.pathname))pending.push(r.body().then(bytes=>{if(/rechronicle/i.test(u.pathname)||bytes.toString().includes('learning-rogue:re-chronicle:v1')||bytes.toString().includes('.re-chronicle'))chunks.set(u.pathname.split('/').pop(),{bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}).catch(()=>{}));});
 await context.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(!['GET','HEAD'].includes(req.method())||u.origin!==origin||/\.(?:mp3|ogg|opus|wav|flac|m4a|mid|midi)$/i.test(u.pathname)||/\/(?:bgm|web-audio|kotoba-chibi)\//i.test(u.pathname))return r.abort();return r.continue();});
 await page.addInitScript(()=>{
  if(!localStorage.getItem('pixel_spire_first_adventure_started_v1'))localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
  if(!localStorage.getItem('pixel_spire_student_profile_v1'))localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学6年生',className:'',number:'',name:'',schoolYear:2026,dailyAssignmentLanguageMode:'JAPANESE'}));
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  if(localStorage.getItem('pixel_spire_math_correct_count_v1')===null)localStorage.setItem('pixel_spire_math_correct_count_v1','6000');
  localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'STUDY',bgmVolume:0,seVolume:0,voiceVolume:0}));
 });
 async function enter(){
  await button(page,'ミニゲーム').waitFor({timeout:120000});
  await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
  const n=button(page,'わかった！');try{await n.waitFor({state:'visible',timeout:5000});await n.click();}catch(e){if(e.name!=='TimeoutError'||await n.isVisible())throw e;}
  const later=button(page,'あとで決める');try{await later.waitFor({state:'visible',timeout:5000});await later.click();}catch(e){if(e.name!=='TimeoutError'||await later.isVisible())throw e;}
  await button(page,'ミニゲーム').click();
  const tile=page.locator('[data-mini-game-id="RE_CHRONICLE"]');
  await tile.waitFor({timeout:30000});assert.equal(await tile.getAttribute('data-mini-game-locked'),null);
  await tile.click();phase='mode';
  await page.getByRole('heading',{name:'モード選択',exact:true}).waitFor();
  const standard=button(page,'通常問題へ');if(await standard.isVisible())await standard.click();
  await button(page,'計算').click();await page.getByText('計算 / 1ケタのたし算',{exact:true}).waitFor();
  await button(page,'この条件で開始').click();
  phase='title';await page.locator('.rc-title').waitFor({timeout:70000});
  assert.match(await page.locator('.rc-title h1').innerText(),/RE:CHRONICLE/);
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});await enter();
  await page.screenshot({path:proof+'/'+label+'-title.png'});
  phase='new-game';await button(page,'はじめから').click();const field=page.locator('.rc-field');await field.waitFor();
  const canvas=field.locator('canvas[data-re-chronicle-player-x]').first();
  await canvas.waitFor({timeout:45000});assert.equal(await field.getAttribute('data-re-chronicle-room'),'hall');
  assert.equal(await page.locator('.rc-render-error').count(),0);
  phase='keyboard';const x0=Number(await canvas.getAttribute('data-re-chronicle-player-x'));
  await page.keyboard.down('ArrowRight');await page.waitForFunction(x=>Number(document.querySelector('canvas[data-re-chronicle-player-x]')?.dataset.reChroniclePlayerX)>x+5,x0,{timeout:20000});await page.keyboard.up('ArrowRight');
  const x1=Number(await canvas.getAttribute('data-re-chronicle-player-x'));assert(x1>x0,'actual player moves right');
  await page.keyboard.press('ArrowUp');await page.waitForTimeout(150);
  assert.equal(await page.locator('.rc-render-error').count(),0);
  await page.screenshot({path:proof+'/'+label+'-field.png'});
  phase='save';const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);assert(save,'new adventure is saved');
  await page.locator('.rc-hud .rc-back').click();await page.locator('.rc-title').waitFor();
  await button(page,'つづきから').click();await canvas.waitFor({timeout:60000});
  assert.equal(await field.getAttribute('data-re-chronicle-room'),'hall');assert.equal(await page.locator('.rc-render-error').count(),0);
  await page.locator('.rc-hud .rc-back').click();await page.locator('.rc-title .rc-back').click();
  await page.locator('[data-mini-game-id="RE_CHRONICLE"]').waitFor();phase='passed';
  Object.assign(record,{x0,x1,saveRoom:save.room,success:true});
 }catch(error){failures++;record.failure=String(error.stack||error);record.phase=phase;
  record.page=await page.locator('body').innerText().then(s=>s.slice(0,2500)).catch(()=>null);record.renderAlert=await page.locator('.rc-render-error').textContent({timeout:1000}).catch(()=>null);
  await page.screenshot({path:proof+'/'+label+'-failure.png'}).catch(()=>{});
 }finally{await Promise.allSettled(pending);record.chunks=Object.fromEntries(chunks);record.final=phase;receipt.push(record);
  console.log('RE_PUBLIC '+JSON.stringify(record));await context.close();await browser.close();}
}
await writeFile(proof+'/receipt.json',JSON.stringify(receipt,null,2));
console.log('BASELINE failures',failures,'of',cases.length,'(before change; forced unavailable graphics case is intentionally included).');
// The receipt distinguishes success, failure and exact failing phase for each case.
