import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const origins=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'];
const ids=['nap','fipsen','500','bridge','hombre','solow','vira','piquet','put','sheepshead','skat2','schnapsen','ulti','spady','belote','coinche','mittlere','botifarra','pitch','heart2','cansellation','99','mizerka','spar','cribbage','ginrummy','jamaicankaluki','500rummy','canasta','scopone','cuarenta','daihinmin','doudizhu','newmarket','poker','pontoon','speculation','golf','eleusis'];
const out='card-tutorial-public-proof';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
const results=[];const expectedManifest=await readFile('public/android-asset-pack-manifest.json');const manifestSha=createHash('sha256').update(expectedManifest).digest('hex');
async function visibleText(page){return (await page.locator('body').innerText()).slice(0,1600);}
function installObserver(){
 const Original=window.Worker,voices=[],samples=[],starts=[],ends=[],active=new Set(),voiceRequests=[];
 window.__tutorialPublicProof={voices,samples,starts,ends,overlap:0,system:0,voiceRequests};
 class TrackedWorker extends Original{
  constructor(resource,options){super(resource,options);this.actual=String(resource).includes('kotoba-chibi/worker.js');if(this.actual)this.addEventListener('message',e=>{const d=e.data;if(d?.audio?.length){let max=0;for(let i=0;i<d.audio.length;i+=17)max=Math.max(max,Math.abs(d.audio[i]));samples.push({sampleRate:d.sampleRate,length:d.audio.length,max});}else samples.push({failed:true});});}
  postMessage(data,...rest){if(this.actual)voices.push({voice:data.voice,speed:data.speed,text:data.text});return super.postMessage(data,...rest);}
 }
 window.Worker=TrackedWorker;
 const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
 AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer&&samples.some(s=>s.length===this.buffer.length)){this.__tutorialSpeech=true;if(active.size)window.__tutorialPublicProof.overlap++;active.add(this);starts.push({length:this.buffer.length,rate:this.playbackRate.value,at:performance.now()});this.addEventListener('ended',()=>{active.delete(this);ends.push({natural:true,at:performance.now()});},{once:true});}return start.apply(this,args);};
 AudioBufferSourceNode.prototype.stop=function(...args){if(this.__tutorialSpeech){active.delete(this);ends.push({stopped:true,at:performance.now()});}return stop.apply(this,args);};
 if(window.speechSynthesis){const speak=window.speechSynthesis.speak.bind(window.speechSynthesis);window.speechSynthesis.speak=(utterance)=>{window.__tutorialPublicProof.system++;return speak(utterance);};}
}
async function openNormal(page,tap){
 const menu=page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/i}).first();
 const dismiss=async()=>{
  const notice=page.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if(await notice.isVisible()){
   const text=await notice.innerText();console.log('Web notice:',text.replace(/\s+/g,' '));
   if(/(使い切|上限に達|今日はここまで|再開.*明日|limit reached|time is up)/i.test(text))return false;
   const buttons=notice.getByRole('button');if(await buttons.count()===1)await tap(buttons);
  }
  for(const label of [/^(あとで|後で|Later)$/, /^(あとで決める|Decide Later)$/, /^(ランキングに参加しない|Do Not Join the Ranking)$/]){
   const button=page.getByText(label,{exact:true}).filter({visible:true}).first();if(await button.isVisible())await tap(button).catch(()=>{});
  }
  return true;
 };
 await page.waitForFunction(()=>document.querySelector('[role=dialog][aria-labelledby=web-play-limit-title],[data-first-adventure-action]')||Array.from(document.querySelectorAll('button')).some(x=>/^(ミニゲーム|Mini-games)$/i.test(x.textContent?.trim()||'')),{}, {timeout:75000});
 if(!await dismiss())return {blocked:'daily limit reached'};
 const first=page.locator('[data-first-adventure-action]');
 let onboarding='already normal title in fresh context';
 if(!await menu.isVisible()&&await first.isVisible()){
  // Normal first-run control: App.startFirstAdventure invokes the grade survey.
  // Selecting a grade launches only mode selection. Back there returns to title
  // without choosing a unit, answering a question, or modifying a time limit.
  await tap(first);
  const grade=page.locator('[data-gamepad-initial-scope="student-grade"]');
  await grade.waitFor({timeout:15000});
  await tap(grade.getByRole('button',{name:/^(小学5年生|小学校5年生|小学５年生)$/}).first());
  const mode=page.locator('.main-mode-selection-screen');await mode.waitFor({timeout:20000});
  await tap(mode.getByRole('button',{name:/^戻る$/}).first());
  onboarding='normal title → first adventure → grade 5 UI → mode selection → Back; no unit chosen';
  console.log('Normal first-run path:',onboarding);
 }
 for(let i=0;i<6;i++){if(!await dismiss())return {blocked:'daily limit reached',onboarding};if(await tap(menu).then(()=>true,()=>false))break;}
 const entry=page.locator('button[data-mini-game-id="CARD_CLUB"]');
 if(!await entry.isVisible()){console.log('Menu visible:',await visibleText(page));return {blocked:'normal menu or onboarding unavailable'};}
 await tap(entry);
 if(await page.locator('[role=dialog][aria-labelledby=web-play-limit-title]').isVisible()){const t=await page.locator('[role=dialog][aria-labelledby=web-play-limit-title]').innerText();return {blocked:'web limit notice after entering: '+t};}
 await page.locator('.card-club.cc-page-title').waitFor({timeout:30000});
 return {onboarding};
}
try{
 for(const [i,origin] of origins.entries()){
  const width=i?390:1280,height=i?844:800;const context=await browser.newContext({viewport:{width,height},hasTouch:!!i,isMobile:!!i,locale:'ja-JP',serviceWorkers:'block'});
  await context.addInitScript(installObserver);
  const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[],media=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().includes('kotoba-chibi/')||r.url().includes('card-club/tutorial/'))media.push({url:r.url(),status:r.status(),mime:r.headers()['content-type']});});
  const tap=l=>i?l.tap({timeout:4500}):l.click({timeout:4500});
  let receipt={origin,width,height,profile:'fresh Playwright browser context, normal first-adventure start and grade selection via UI only; return before selecting any problem. No account, unlock count or time-limit overrides.',errors};
  try{
   const response=await fetch(new URL('android-asset-pack-manifest.json?tutorial-public-proof=756672dc6fdf',origin),{headers:{'cache-control':'no-cache'}});assert(response.ok,'current manifest request');const bytes=Buffer.from(await response.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),manifestSha,'deployed version must match exact product before browser UI');receipt.manifestSha=manifestSha;
   await page.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});
   const entry=await openNormal(page,tap);
   receipt.onboarding=entry.onboarding;
   if(entry.blocked){receipt.blocked=entry.blocked;await page.screenshot({path:out+'/origin-'+i+'-normal-blocked.png'});results.push(receipt);console.log('PUBLIC UI limited:',origin,entry.blocked);await context.close();continue;}
   await tap(page.locator('.cc-title-modes .cc-primary'));
   await tap(page.locator('.cc-picker-actions .cc-primary'));
   await tap(page.locator('.cc-recommended-filter button'));
   const shown=await page.locator('.cc-games [data-game-id]').evaluateAll(nodes=>nodes.map(x=>x.dataset.gameId));assert.deepEqual([...shown].sort(),[...ids].sort());receipt.recommendedIds=shown;
   const id=i?'coinche':'put';
   await tap(page.locator('[data-game-id="'+id+'"]'));
   const systemBefore=await page.evaluate(()=>window.__tutorialPublicProof.system);const open=page.locator('.cc-tutorial-open');await tap(open);
   const d=page.locator('dialog.cc-tutorial[open]');await d.waitFor();assert.equal(await d.getAttribute('data-tutorial-game'),id);
   const portraits=await d.locator('.cc-tutorial-figure img').evaluateAll(async nodes=>Promise.all(nodes.map(async n=>{await n.decode();return {path:new URL(n.src).pathname,width:n.naturalWidth,height:n.naturalHeight};})));assert(portraits.every(x=>x.width===1024&&x.height===1024));
   receipt.representative={game:id,portraits,steps:[]};
   // Wait for actual chibi worker output and matching real AudioBufferSourceNode playback.
   await page.waitForFunction(()=>window.__tutorialPublicProof.starts.length>=1,{}, {timeout:18000});
   let audio=await page.evaluate(()=>window.__tutorialPublicProof);assert(audio.samples.some(x=>x.max>.001&&x.length>100));assert(audio.starts.length>=1);
   await d.screenshot({path:out+'/origin-'+i+'-speaking.png'});
   // Moving to the next line stops current speech; try actual new speaker.
   await tap(d.locator('[data-tutorial-next]'));await page.locator('dialog[data-tutorial-step="goal"]').waitFor();
   await page.waitForFunction(()=>window.__tutorialPublicProof.starts.length>=2,{}, {timeout:18000});
   audio=await page.evaluate(()=>window.__tutorialPublicProof);assert.equal(audio.overlap,0);assert(audio.ends.some(x=>x.stopped));assert.equal(audio.system,systemBefore);
   receipt.representative.voiceProfiles=audio.voices.slice(-2);receipt.representative.voiceSamples=audio.samples.slice(-2);
   // Mute via the real tutorial control, try another line, and verify no new speech.
   await tap(d.locator('[data-tutorial-voice]'));await page.locator('dialog[data-voice-state="muted"]').waitFor();let starts=await page.evaluate(()=>window.__tutorialPublicProof.starts.length);
   await tap(d.locator('[data-tutorial-next]'));await page.locator('dialog[data-tutorial-step="turn"]').waitFor();await page.waitForTimeout(200);
   assert.equal(await page.evaluate(()=>window.__tutorialPublicProof.starts.length),starts);receipt.representative.muteNoPlayback=true;
   for(const step of ['example','quiz']){await tap(d.locator('[data-tutorial-next]'));await page.locator('dialog[data-tutorial-step="'+step+'"]').waitFor();receipt.representative.steps.push(step);}
   const choices=await d.locator('[data-tutorial-answer]').count();assert(choices>=2);let correct=-1;for(let answer=0;answer<choices;answer++){await tap(d.locator('[data-tutorial-answer="'+answer+'"]'));await d.locator('[data-tutorial-answer="'+answer+'"][aria-pressed="true"]').waitFor();await d.locator('[data-tutorial-correct]').waitFor();if(await d.locator('[data-tutorial-correct]').getAttribute('data-tutorial-correct')==='true'){correct=answer;break;}}
   assert(correct>=0);await d.screenshot({path:out+'/origin-'+i+'-quiz.png'});receipt.representative.quizCorrect=correct;
   for(const step of ['tip','trivia']){await tap(d.locator('[data-tutorial-next]'));await page.locator('dialog[data-tutorial-step="'+step+'"]').waitFor();receipt.representative.steps.push(step);}
   await tap(d.locator('summary'));assert(await d.locator('a[href^="https://"]').count()>=1);receipt.representative.sourceLinks=await d.locator('a').count();
   // Turn voice back on, then close while actual speech is active.
   await tap(d.locator('[data-tutorial-voice]'));await page.waitForFunction(n=>window.__tutorialPublicProof.starts.length>n,starts,{timeout:18000});
   await tap(d.locator('[data-tutorial-close]'));await d.waitFor({state:'detached'});await page.locator('.cc-connection .cc-primary').waitFor();
   const past=await page.evaluate(()=>window.__tutorialPublicProof);assert(past.ends.some(x=>x.stopped));await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>window.__tutorialPublicProof.starts.length),past.starts.length);
   receipt.representative.exitStopped=true;receipt.representative.noOverlap=past.overlap===0;receipt.representative.noSystemSpeech=past.system===systemBefore;receipt.media=media;receipt.directCpuStillAvailable=true;receipt.success=true;
   console.log('PASS actual public normal entry',origin,'39 recommended, '+id+' native chibi worker/real audio, mute and close, actual quiz');
  }catch(error){receipt.error=String(error);receipt.state=await visibleText(page).catch(()=>null);receipt.media=media;await page.screenshot({path:out+'/origin-'+i+'-error.png'}).catch(()=>{});console.log('PUBLIC UI issue',origin,receipt.error,receipt.state?.slice(0,1000));}
  if(!results.includes(receipt))results.push(receipt);await context.close();
 }
}finally{await browser.close();await writeFile(out+'/receipt.json',JSON.stringify(results,null,2));}
console.log('Actual UI receipt',JSON.stringify(results.map(x=>({origin:x.origin,success:x.success,blocked:x.blocked,error:x.error,ids:x.recommendedIds?.length,voice:x.representative?.voiceSamples,exit:x.representative?.exitStopped}))));
assert(results.length===2&&results.every(x=>x.success===true),'One or both actual public UI checks blocked or failed; see receipt');
