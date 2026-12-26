import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const root=new URL('./',import.meta.url),out=new URL('public-ui-proof/',root);
await mkdir(out,{recursive:true});
const e=JSON.parse(await readFile(new URL('public-expected.json',root),'utf8'));
const markers=JSON.parse(await readFile(new URL('public-markers.json',root),'utf8'));
const manifest=e.assets.find(r=>r.category==='manifest').sha256;
const origins=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
const receipts=[];
function installObserver(){
 const Original=window.Worker,samples=[],starts=[],requests=[],ends=[],active=new Set();
 window.__publicObserved={samples,starts,requests,ends,overlap:0,system:0};
 class TrackedWorker extends Original{
  constructor(resource,options){super(resource,options);this.actual=String(resource).includes('kotoba-chibi/worker.js');if(this.actual)this.addEventListener('message',e=>{let a=e.data;if(a?.audio?.length){let peak=0;for(let i=0;i<a.audio.length;i+=17)peak=Math.max(peak,Math.abs(a.audio[i]));samples.push({sampleRate:a.sampleRate,length:a.audio.length,peak});}})}
  postMessage(data,...rest){if(this.actual)requests.push({voice:data.voice,text:data.text});return super.postMessage(data,...rest)}
 }
 window.Worker=TrackedWorker;
 const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
 AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer&&samples.some(s=>s.length===this.buffer.length)){this.__proofSpeech=true;if(active.size)window.__publicObserved.overlap++;active.add(this);starts.push({len:this.buffer.length,rate:this.playbackRate.value});this.addEventListener('ended',()=>{active.delete(this);ends.push({natural:true})},{once:true});}return start.apply(this,args)};
 AudioBufferSourceNode.prototype.stop=function(...args){if(this.__proofSpeech){active.delete(this);ends.push({stopped:true})}return stop.apply(this,args)};
 if(window.speechSynthesis){const speak=window.speechSynthesis.speak.bind(window.speechSynthesis);window.speechSynthesis.speak=u=>{window.__publicObserved.system++;return speak(u)};}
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
  onboarding='normal first adventure→grade5→mode Back; no learning unit chosen';
 }
 for(let i=0;i<6;i++){if(!await dismiss())return {blocked:'daily limit reached',onboarding};if(await tap(menu).then(()=>true,()=>false))break}
 await page.locator('button[data-mini-game-id]').first().waitFor({timeout:25000});
 return {onboarding};
}
async function openMode(page,tap,id){
 const entry=page.locator('button[data-mini-game-id="'+id+'"]');
 if(!await entry.isVisible())return {blocked:id+' not available from normal title'};
 if(await entry.isDisabled())return {blocked:id+' locked in normal fresh profile'};
 await tap(entry);
 const notice=page.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
 if(await notice.isVisible())return {blocked:'web restriction notice after entering: '+(await notice.innerText()).slice(0,500)};
 return {};
}
async function testRush(page,tap,rec){
 await page.locator('main.asr-root').waitFor();
 await tap(page.getByRole('button',{name:'図鑑',exact:true}));
 await page.locator('.asr-pocket-shelf-list').waitFor();
 const all=page.getByRole('button',{name:'すべて',exact:true});if(await all.isVisible()&&(await all.getAttribute('aria-pressed'))!=='true')await tap(all);
 const locked=await page.locator('[data-asr-library-entry]').evaluateAll(nodes=>nodes.map(n=>({locked:n.getAttribute('data-asr-locked'),key:n.getAttribute('data-asr-library-entry'),disabled:n.disabled,media:n.querySelectorAll('img,canvas').length,text:n.innerText})));
 assert.equal(locked.length,189,'189 exact archive entries in real public UI');assert(locked.every(x=>x.locked==='true'&&x.key===''&&x.disabled&&x.media===0),'fresh public archive conceals all locked game identities/media');
 rec.archive={total:locked.length,locked:locked.length};
 await page.screenshot({path:new URL(rec.slug+'-locked-library.png',out).pathname});
 await tap(page.locator('.asr-top button').first());await tap(page.locator('[data-asr-open-start]'));
 await tap(page.locator('[data-asr-mode-choice="jikkuri"]'));assert.equal(await page.locator('[data-asr-unseen]').getAttribute('data-asr-unseen'),'189');
 rec.unseen=189;
 await tap(page.locator('[data-asr-start-mode="jikkuri"]'));
 const objective=page.locator('[data-asr-objective]').first();await objective.waitFor({timeout:25000});
 const key=await objective.getAttribute('data-asr-objective');assert(markers.goals[key],key);assert(markers.goals[key].includes(await objective.innerText()),'exact localized objective');
 await page.locator('[data-asr-untimed]').waitFor();assert.equal(await page.locator('[data-asr-clock]').count(),0);
 await page.locator('main.asr-root canvas').first().waitFor({timeout:25000});
 rec.actualNormalJikkuri={id:key,goal:await objective.innerText(),untimed:true};
 await page.screenshot({path:new URL(rec.slug+'-normal-jikkuri.png',out).pathname});
 return true;
}
async function testCard(page,tap,rec){
 await page.locator('.card-club.cc-page-title').waitFor({timeout:30000});
 await tap(page.locator('.cc-title-modes .cc-primary'));await tap(page.locator('.cc-picker-actions .cc-primary'));
 await tap(page.locator('.cc-recommended-filter button'));
 const ids=await page.locator('.cc-games [data-game-id]').evaluateAll(nodes=>nodes.map(x=>x.dataset.gameId));assert.deepEqual([...ids].sort(),[...markers.recommendedIds].sort());
 rec.recommended=ids.length;
 await tap(page.locator('[data-game-id="nap"]'));
 await tap(page.locator('.cc-tutorial-open'));
 const d=page.locator('dialog.cc-tutorial[open]');await d.waitFor();
 assert.equal(await d.getAttribute('data-tutorial-game'),'nap');
 const portraits=await d.locator('.cc-tutorial-figure img').evaluateAll(async nodes=>Promise.all(nodes.map(async n=>{await n.decode();return {path:new URL(n.src).pathname,width:n.naturalWidth,height:n.naturalHeight};})));
 assert.equal(portraits.length,2);assert(portraits.every(x=>x.width===1024&&x.height===1024));
 rec.portraits=portraits;
 await page.waitForFunction(()=>window.__publicObserved.starts.length>=1,{}, {timeout:30000});
 const before=await page.evaluate(()=>window.__publicObserved);assert(before.samples.some(x=>x.length>100&&x.peak>.001));assert.equal(before.system,0);
 await tap(d.locator('[data-tutorial-next]'));
 await page.locator('dialog[data-tutorial-step="terms-1"]').waitFor({timeout:10000});
 const line=await d.locator('.cc-tutorial-line').innerText();assert(line.includes('スート')&&line.includes('トリック'),line);
 rec.firstTerminology=line;
 await page.screenshot({path:new URL(rec.slug+'-card-terms.png',out).pathname});
 // Actual worker output and playback: no fake audio, dictionary substitution or time overrides.
 await page.waitForFunction(()=>window.__publicObserved.starts.length>=2,{}, {timeout:30000});
 const played=await page.evaluate(()=>window.__publicObserved);assert.equal(played.overlap,0);assert.equal(played.system,0);
 rec.realVoice=played.samples.slice(0,2);rec.voices=played.requests.slice(-2);rec.played=played.starts.slice(0,2);
 await tap(d.locator('[data-tutorial-voice]'));await page.locator('dialog[data-voice-state="muted"]').waitFor();
 const count=await page.evaluate(()=>window.__publicObserved.starts.length);
 await tap(d.locator('[data-tutorial-next]'));await page.locator('dialog[data-tutorial-step="terms-2"]').waitFor();
 rec.secondTerminology=await d.locator('.cc-tutorial-line').innerText();
 await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>window.__publicObserved.starts.length),count);rec.muteNoPlayback=true;
 await tap(d.locator('[data-tutorial-voice]'));await page.waitForFunction(n=>window.__publicObserved.starts.length>n,count,{timeout:30000});
 await tap(d.locator('[data-tutorial-close]'));await d.waitFor({state:'detached'});
 const exited=await page.evaluate(()=>window.__publicObserved);assert(exited.ends.some(x=>x.stopped));await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>window.__publicObserved.starts.length),exited.starts.length);rec.exitStopped=true;
 assert.equal(exited.overlap,0);assert.equal(exited.system,0);
 return true;
}
try{
 for(const [i,origin] of origins.entries()){
  const manifestRes=await fetch(new URL('android-asset-pack-manifest.json',origin),{headers:{'cache-control':'no-cache'},signal:AbortSignal.timeout(90000)});
  assert(manifestRes.ok,'exact deployed manifest');assert.equal(createHash('sha256').update(Buffer.from(await manifestRes.arrayBuffer())).digest('hex'),manifest);
  for(const type of ['rush','card']){
   const context=await browser.newContext({viewport:i?{width:390,height:844}:{width:1280,height:800},hasTouch:!!i,isMobile:!!i,locale:'ja-JP',serviceWorkers:'block'});
   if(type==='card')await context.addInitScript(installObserver);
   const page=await context.newPage();page.setDefaultTimeout(18000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const tap=l=>i?l.tap({timeout:5000}):l.click({timeout:5000});
   const rec={origin,type,slug:(i?'custom':'github')+'-'+type,profile:'fresh anonymous context, normal first adventure and grade UI only; no account, time, save or unlock override',errors};
   try{
    await page.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});
    const n=await normalMenu(page,tap);Object.assign(rec,n);if(n.blocked)throw Error(n.blocked);
    const a=await openMode(page,tap,type==='rush'?'AFTER_SCHOOL_RUSH':'CARD_CLUB');Object.assign(rec,a);if(a.blocked)throw Error(a.blocked);
    rec.success=type==='rush'?await testRush(page,tap,rec):await testCard(page,tap,rec);
   }catch(err){rec.success=false;rec.error=String(err);try{rec.visible=(await page.locator('body').innerText()).slice(0,700)}catch{}}
   finally{receipts.push(rec);console.log(JSON.stringify(rec));await context.close()}
  }
 }
}finally{await browser.close();await writeFile(new URL('receipt.json',out),JSON.stringify(receipts,null,2)+'\n')}
assert(receipts.length===4&&receipts.every(r=>r.success),'Some actual public fresh UI routes unavailable or failed; see receipt; no state or TLS bypass');
