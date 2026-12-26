import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const out=process.env.PUBLIC_OUTPUT||'public-proof';await mkdir(out,{recursive:true});
const origins=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'];
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
const receipts=[];
function installObserver(){
 const Original=window.Worker,samples=[],starts=[],stops=[];window.__publicMotion={samples,starts,stops};
 class TrackedWorker extends Original{
  constructor(resource,options){super(resource,options);this.actual=String(resource).includes('kotoba-chibi/worker.js');if(this.actual)this.addEventListener('message',e=>{let a=e.data;if(a?.audio?.length){let peak=0;for(let i=0;i<a.audio.length;i+=17)peak=Math.max(peak,Math.abs(a.audio[i]));samples.push({sampleRate:a.sampleRate,length:a.audio.length,peak});}})}
 }
 window.Worker=TrackedWorker;
 const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
 AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer&&samples.some(s=>s.length===this.buffer.length)){starts.push({len:this.buffer.length});this.__publicTutorial=true;}return start.apply(this,args)};
 AudioBufferSourceNode.prototype.stop=function(...args){if(this.__publicTutorial)stops.push(true);return stop.apply(this,args)};
}
async function normalMenu(page,tap){
 const menu=page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/i}).first();
 const dismiss=async()=>{
  const notice=page.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if(await notice.isVisible()){
   const text=await notice.innerText();if(/(使い切|上限に達|今日はここまで|再開.*明日|limit reached|time is up)/i.test(text))return false;
   const buttons=notice.getByRole('button');if(await buttons.count()===1)await tap(buttons);
  }
  for(const label of [/^(あとで|後で|Later)$/, /^(あとで決める|Decide Later)$/, /^(ランキングに参加しない|Do Not Join the Ranking)$/]){
   const b=page.getByText(label,{exact:true}).filter({visible:true}).first();if(await b.isVisible())await tap(b).catch(()=>{});
  }
  return true;
 };
 await page.waitForFunction(()=>document.querySelector('[role=dialog][aria-labelledby=web-play-limit-title],[data-first-adventure-action]')||Array.from(document.querySelectorAll('button')).some(x=>/^(ミニゲーム|Mini-games)$/i.test(x.textContent?.trim()||'')),{}, {timeout:75000});
 if(!await dismiss())return {blocked:'daily limit reached'};
 const first=page.locator('[data-first-adventure-action]');
 let onboarding='normal title fresh context';
 if(!await menu.isVisible()&&await first.isVisible()){
  await tap(first);const grade=page.locator('[data-gamepad-initial-scope="student-grade"]');await grade.waitFor({timeout:15000});
  await tap(grade.getByRole('button',{name:/^(小学5年生|小学校5年生|小学５年生)$/}).first());
  const mode=page.locator('.main-mode-selection-screen');await mode.waitFor({timeout:20000});await tap(mode.getByRole('button',{name:/^戻る$/}).first());
  onboarding='normal first adventure, grade5, mode Back; no learning unit chosen';
 }
 for(let i=0;i<6;i++){if(!await dismiss())return {blocked:'daily limit reached',onboarding};if(await tap(menu).then(()=>true,()=>false))break}
 await page.locator('button[data-mini-game-id]').first().waitFor({timeout:25000});return {onboarding};
}
async function openMode(page,tap,id){
 const entry=page.locator('button[data-mini-game-id="'+id+'"]');
 if(!await entry.isVisible())return {blocked:id+' not available from normal title'};
 if(await entry.isDisabled())return {blocked:id+' locked in normal fresh profile'};
 await tap(entry);const notice=page.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
 if(await notice.isVisible())return {blocked:'web restriction notice after entering: '+(await notice.innerText()).slice(0,500)};
 return {};
}
async function testCard(page,tap,rec){
 await page.locator('.card-club.cc-page-title').waitFor({timeout:30000});
 await tap(page.locator('.cc-title-modes .cc-primary'));await tap(page.locator('.cc-picker-actions .cc-primary'));await tap(page.locator('.cc-recommended-filter button'));
 const ids=await page.locator('.cc-games [data-game-id]').evaluateAll(nodes=>nodes.map(x=>x.dataset.gameId));
 assert.equal(ids.length,39);assert.deepEqual(ids.slice(0,8),['nap','fipsen','500','bridge','hombre','solow','vira','piquet']);rec.recommended=ids.length;
 const open=async id=>{await tap(page.locator('[data-game-id="'+id+'"]'));await tap(page.locator('.cc-tutorial-open'));const d=page.locator('dialog.cc-tutorial[open]');await d.waitFor();assert.equal(await d.getAttribute('data-tutorial-game'),id);return d;};
 const close=async d=>{await tap(d.locator('[data-tutorial-close]'));await d.waitFor({state:'detached'});await tap(page.locator('.cc-header button').first());await page.locator('.cc-games').waitFor();await tap(page.locator('.cc-recommended-filter button'));};
 const advance=async(d,step)=>{await tap(d.locator('[data-tutorial-next]'));await page.locator('dialog[data-tutorial-step="'+step+'"]').waitFor({timeout:10000});};
 const boardOf=d=>d.locator('[data-tutorial-diagram]');
 const finish=async(d)=>{await page.waitForFunction(()=>document.querySelector('[data-tutorial-diagram]')?.dataset.visualMotionState==='complete',{}, {timeout:10000});assert.equal(await boardOf(d).locator('[data-motion-reveal=waiting]').count(),0);};
 let d=await open('nap');const portraits=await d.locator('.cc-tutorial-figure img').evaluateAll(async nodes=>Promise.all(nodes.map(async n=>{await n.decode();return {width:n.naturalWidth,height:n.naturalHeight};})));assert.equal(portraits.length,2);assert(portraits.every(x=>x.width===1024&&x.height===1024));rec.portraits=portraits;
 assert.equal(await boardOf(d).getAttribute('data-tutorial-visual'),'nap/intro');
 const masks=await d.evaluate(async node=>{
  node.querySelector('[data-tutorial-next]').click();const seen=[];const start=performance.now();
  while(performance.now()-start<10000){await new Promise(r=>requestAnimationFrame(r));const board=node.querySelector('[data-tutorial-diagram]');if(board?.dataset.tutorialVisual!=='nap/terms-1')continue;
   const cards=[...board.querySelectorAll('[data-motion-order]')].map(e=>[e.dataset.motionOrder,e.dataset.visualToken,e.dataset.motionReveal]);
   const mask=cards.map(e=>e[2]==='shown'?'1':'0').join('');if(seen.at(-1)?.mask!==mask)seen.push({mask,cards});if(board.dataset.visualMotionState==='complete')break;
  }return seen;
 });
 assert.deepEqual(masks.at(-1)?.cards.map(c=>c.slice(0,2)),[['1','C7'],['2','CJ'],['3','+CA']]);assert(masks.some(x=>x.mask==='100')&&masks.some(x=>x.mask==='110')&&masks.at(-1).mask==='111',JSON.stringify(masks));rec.trickMasks=masks.map(x=>x.mask);
 const line=await d.locator('.cc-tutorial-line').innerText();assert(line.includes('スート')&&line.includes('トリック'));rec.firstTerminology=line;
 await page.waitForTimeout(260);await d.screenshot({path:out+'/'+rec.slug+'-three-card.png'});
 const board=boardOf(d);const control=d.locator('[data-tutorial-visual-control]');
 await tap(control);await page.waitForFunction(()=>document.querySelector('[data-tutorial-diagram]')?.dataset.visualMotionState==='playing');
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('[data-tutorial-diagram]')?.dataset.visualMotionState==='reduced');
 assert.equal(await board.locator('[data-motion-reveal=waiting]').count(),0);assert.equal(await control.count(),0);rec.reducedMotion=true;
 await page.emulateMedia({reducedMotion:'no-preference'});await advance(d,'terms-2');assert.equal(await board.getAttribute('data-tutorial-visual'),'nap/terms-2');
 const choices=board.locator('[data-visual-row="1"]');assert.equal(await choices.locator('[data-motion-order]').count(),0);
 if(await board.getAttribute('data-visual-motion-state')==='playing')await tap(control);await finish(d);rec.immediateReveal=true;
 const before=await page.evaluate(()=>window.__publicMotion.starts.length);await tap(d.locator('[data-tutorial-replay]'));
 await page.waitForFunction(n=>window.__publicMotion.starts.length>n,before,{timeout:40000});
 const v=await page.evaluate(()=>window.__publicMotion.samples.at(-1));assert(v.sampleRate===24000&&v.length>100&&v.peak>.001);rec.actualVoice=v;
 await tap(d.locator('[data-tutorial-voice]'));await page.waitForFunction(()=>document.querySelector('dialog.cc-tutorial')?.dataset.voiceState==='muted');rec.mute=true;
 await tap(d.locator('[data-tutorial-voice]'));await close(d);
 d=await open('piquet');await advance(d,'terms-1');await advance(d,'terms-2');await finish(d);assert.equal(await boardOf(d).locator('[data-motion-group=true][data-motion-row-ready=true]').count(),2);rec.groups=2;await page.waitForTimeout(260);await d.screenshot({path:out+'/'+rec.slug+'-formed-sets.png'});await close(d);
 d=await open('fipsen');await advance(d,'terms-1');await finish(d);assert.equal(await boardOf(d).getAttribute('data-tutorial-visual'),'fipsen/terms-1');assert(await boardOf(d).locator('[data-visual-token=">"]').count()>0);rec.exchange=true;await close(d);
 assert.deepEqual(rec.errors,[]);rec.normalReturn=true;return true;
}
try{
 for(const [i,origin] of origins.entries()){
  const context=await browser.newContext({viewport:i?{width:390,height:844}:{width:1280,height:800},hasTouch:!!i,isMobile:!!i,locale:'ja-JP',serviceWorkers:'block',reducedMotion:'no-preference'});
  // No soundtrack or audio media file needs to be fetched; game TTS uses the existing Chibi engine.
  await context.route(/\.(?:mp3|ogg|wav)(?:\?|$)/i,r=>r.abort());await context.addInitScript(installObserver);
  const page=await context.newPage();page.setDefaultTimeout(18000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const tap=l=>i?l.tap({timeout:7000}):l.click({timeout:7000});const rec={origin,slug:i?'custom':'github',profile:'fresh anonymous context, normal first adventure and grade UI only; no account, time, save or unlock override',errors};
  try{
   await page.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});const n=await normalMenu(page,tap);Object.assign(rec,n);if(n.blocked)throw Error(n.blocked);
   const a=await openMode(page,tap,'CARD_CLUB');Object.assign(rec,a);if(a.blocked)throw Error(a.blocked);
   rec.success=await testCard(page,tap,rec);
  }catch(err){rec.success=false;rec.error=String(err);try{rec.visible=(await page.locator('body').innerText({timeout:3000})).slice(0,700)}catch{}}
  finally{receipts.push(rec);console.log(JSON.stringify(rec));await context.close()}
 }
}finally{await browser.close();await writeFile(out+'/ui.json',JSON.stringify(receipts,null,2)+'\n')}
assert(receipts.length===2&&receipts.every(r=>r.success),'Some actual public fresh UI routes unavailable or failed; see receipt; no state or TLS bypass');
