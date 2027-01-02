import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'school-clash-proof/story-voice-start';await mkdir(proof,{recursive:true});
assert.ok(!base.startsWith('https://'),'Delayed transport tests must remain local');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const pairSelector='[data-pair-scene="opening"]',first='akari-lyria-opening-1.ogg',second='akari-lyria-opening-2.ogg';
try{
 for(const [mode,width,height] of [['delay',1200,720],['error',390,844],['pause',844,390],['muted',1200,720]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000,locale:'ja-JP',serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(muted=>{
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:muted?0:.8}));
   window.clashStoryVoiceTest={rows:[],media:[]};const original=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(...args){const e=this,src=e.currentSrc||e.src;if(src.includes('school-clash-pair-stories/')){const row={src,requested:performance.now(),started:0,progress:0,ended:false,events:[]};const q=window.clashStoryVoiceTest;q.rows.push(row);q.media.push(e);for(const type of ['playing','pause','ended','timeupdate','error'])e.addEventListener(type,()=>{if(type==='playing'&&!row.started)row.started=performance.now();if(type==='ended')row.ended=true;row.progress=Math.max(row.progress,e.currentTime);if(type!=='timeupdate')row.events.push({type,time:e.currentTime,at:performance.now()});});}return original.apply(this,args);};
  },mode==='muted');
  let delayed=0,block=mode==='error',slow=mode==='delay'||mode==='pause';
  if(mode!=='muted')await page.route('**/'+first+'*',async r=>{if(block)return r.abort('failed');if(slow){delayed++;await new Promise(resolve=>setTimeout(resolve,2700));}return r.continue().catch(()=>{});});
  if(process.env.CLASH_COMPONENT_PROOF==='1')await page.goto(base+'clash-v17-preview.html',{waitUntil:'domcontentloaded',timeout:30000});
  else{
   await page.goto(base+'?adminDebug=1',{waitUntil:'domcontentloaded',timeout:180000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
   const notice=page.locator('[aria-labelledby="web-play-limit-title"]');await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!/}).click();
   const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
   for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる/}).first();if(!await b.count())break;await b.click();}
   const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]');if(!await entry.isVisible()){const mini=page.getByRole('button',{name:/^(?:ミニゲーム|Mini[ -]?Games?)$/i});await mini.waitFor({timeout:120000});await mini.click();}await entry.waitFor({timeout:120000});await entry.click();
  }
  const setup=page.locator('[data-school-clash="setup"]');await setup.waitFor({timeout:60000});
  for(const [slot,hero] of [[0,6],[1,10]]){await setup.locator('[data-team-slot="'+slot+'"]').click();await setup.locator('[data-roster="'+hero+'"]').click();}
  await setup.locator('[data-clash-story-start]').click();const pair=page.locator(pairSelector);await pair.waitFor();await page.waitForFunction(()=>document.querySelector('[data-pair-image=ready]'),null,{timeout:90000});
  const state=()=>pair.evaluate(el=>({line:el.dataset.pairLine,playing:el.dataset.pairPlaying,voice:el.dataset.pairVoice,text:el.innerText}));
  const ended=()=>page.waitForFunction(({first,second})=>[first,second].every(file=>window.clashStoryVoiceTest.rows.some(r=>r.src.includes(file)&&r.ended&&r.progress>.08)),{first,second},{timeout:35000});
  const receipts=[];
  if(mode==='delay'){
   await page.waitForTimeout(1700);assert.equal((await state()).line,'0','slow first line must not be bypassed');
   await ended();assert(delayed>0);
   const rows=await page.evaluate(()=>window.clashStoryVoiceTest.rows);assert(rows.some(r=>r.src.includes('opening-1')&&r.started-r.requested>1500&&r.ended),'delayed HTML playback actually survived');
  }else if(mode==='error'){
   await page.waitForFunction(()=>document.querySelector('[data-pair-voice=error]'),null,{timeout:25000});const failed=await state();assert.equal(failed.line,'0');assert.equal(failed.playing,'false');assert.match(failed.text,/音声を読み込めませんでした/);
   const bounds=await pair.locator('button').evaluateAll(bs=>bs.map(b=>{const r=b.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};}));assert(bounds.every(b=>b.x>=0&&b.y>=0&&b.right<=width+1&&b.bottom<=height+1));
   receipts.push({failed,bounds});await page.screenshot({path:proof+'/voice-error-portrait.png'});
   block=false;await pair.locator('[data-pair-replay]').click();await ended();
  }else if(mode==='pause'){
   await page.waitForFunction(()=>window.clashStoryVoiceTest.rows.length>0);
   await pair.locator('[data-pair-pause]').click();assert.equal((await state()).playing,'false');await page.waitForTimeout(3200);assert.equal((await state()).line,'0');
   const stopped=await page.evaluate(()=>window.clashStoryVoiceTest.media.every(a=>a.paused||a.ended));assert(stopped,'no late playback after pause');
   receipts.push({paused:await state(),stopped});slow=false;await pair.locator('[data-pair-replay]').click();await ended();
  }else{
   await page.waitForFunction(()=>{const e=document.querySelector('[data-pair-scene=opening]');return e?.dataset.pairLine==='1'&&e.dataset.pairPlaying==='false';},null,{timeout:18000});
   assert.equal(await page.evaluate(()=>window.clashStoryVoiceTest.rows.length),0);assert.notEqual((await state()).voice,'error');
  }
  await page.waitForFunction(()=>document.querySelector('[data-pair-scene=opening]')?.dataset.pairPlaying==='false',null,{timeout:14000});
  assert.equal((await state()).line,'1');assert.notEqual((await state()).voice,'error');const voiceRows=await page.evaluate(()=>window.clashStoryVoiceTest.rows);
  await pair.locator('[data-pair-skip]').click();await pair.waitFor({state:'hidden'});assert(await page.evaluate(()=>window.clashStoryVoiceTest.media.every(a=>a.paused||a.ended)));assert.deepEqual(errors,[]);
  await writeFile(proof+'/'+mode+'.json',JSON.stringify({mode,width,height,delayed,receipts,voiceRows,errors},null,2));console.log('PASS actual story dialogue',mode,width,height,voiceRows.filter(r=>r.ended).length);await page.close();
 }
}finally{await browser.close();}
