import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const token=randomUUID();const file='.card-tutorial-'+token+'.tsx';
const screenshots=process.env.TUTORIAL_PROOF;
let server,browser;
try{
 await fs.writeFile(file,`import React from 'react';import {createRoot} from 'react-dom/client';import CardClub from './src/mini-games/card-club/CardClub';import {audioService} from './src/services/audioService';import {tutorialStories} from './src/mini-games/card-club/tutorialContent';import {tutorialCurriculum} from './src/mini-games/card-club/tutorialCurriculum';import {RECOMMENDED_CLUB_IDS} from './src/mini-games/card-club/recommendedModel';import {tutorialPairs} from './src/mini-games/card-club/tutorialHosts';const u=new URLSearchParams(location.search);audioService.playBGM=async()=>{};(window as any).testVoiceVolume=(n:number)=>audioService.setVoiceVolume(n);(window as any).testStories=tutorialStories;(window as any).testCurriculum=tutorialCurriculum;(window as any).testRecommended=RECOMMENDED_CLUB_IDS;(window as any).testPairs=tutorialPairs;audioService.setVoiceVolume(u.has('voice')?1:0);createRoot(document.getElementById('root')!).render(<CardClub languageMode={(u.get('lang')||'ENGLISH') as any} onBack={()=>{}}/>);`);
 server=await createServer({cacheDir:'.vite/tutorial-'+token,optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'card-tutorial-browser-proof',configureServer(s){s.middlewares.use('/__tutorial-proof',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/__tutorial-proof',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/${file}"></script>`));});}}],logLevel:'error'});
 await server.listen();const url='http://127.0.0.1:'+server.httpServer.address().port+'/__tutorial-proof';
 browser=process.env.TUTORIAL_BROWSER==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 if(screenshots)await fs.mkdir(screenshots,{recursive:true});
 const dimensions=[[1280,800],[390,844],[844,390],[320,568],[568,320]];
 async function pageFor(query=''){const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce',hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const original=window.Worker,voices=[],samples=[],starts=[],ends=[],activeVoices=new Set();
   window.__tutorialProof={voices,samples,starts,ends,deviceSpeech:0,overlap:0};
   class TrackedWorker extends original{
    constructor(resource,options){super(resource,options);this.tutorialWorker=String(resource).includes('kotoba-chibi/worker.js');if(this.tutorialWorker)this.addEventListener('message',e=>{const d=e.data;if(d?.audio?.length){let max=0;for(let i=0;i<d.audio.length;i+=17)max=Math.max(max,Math.abs(d.audio[i]));samples.push({length:d.audio.length,sampleRate:d.sampleRate,max});}else samples.push({failed:true});});}
    postMessage(data,...rest){if(this.tutorialWorker)voices.push({voice:data.voice,speed:data.speed,text:data.text});return super.postMessage(data,...rest);}
   }
   window.Worker=TrackedWorker;
   const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
   AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer&&samples.some(s=>s.length===this.buffer.length)){starts.push({length:this.buffer.length,rate:this.playbackRate.value,at:performance.now()});this.__tutorialVoice=true;if(activeVoices.size)window.__tutorialProof.overlap++;activeVoices.add(this);this.addEventListener('ended',()=>{activeVoices.delete(this);ends.push({natural:true,at:performance.now()});},{once:true});}return start.apply(this,args);};
   AudioBufferSourceNode.prototype.stop=function(...args){if(this.__tutorialVoice){activeVoices.delete(this);ends.push({stopped:true,at:performance.now()});}return stop.apply(this,args);};
   if(window.speechSynthesis){const native=window.speechSynthesis.speak.bind(window.speechSynthesis);window.speechSynthesis.speak=(u)=>{window.__tutorialProof.deviceSpeech++;return native(u);};}
  });
  await page.goto(url+query);await page.locator('.cc-title-modes .cc-primary').click();await page.locator('.cc-picker-actions .cc-primary').click();return {page,errors};
 }
 async function filter(page){await page.locator('.cc-recommended-filter button').click();assert.equal(await page.locator('.cc-games [data-game-id]').count(),39);}
 async function select(page,id,header=false){await page.locator('[data-game-id="'+id+'"]').click();await (header?page.locator('.cc-header button').last():page.locator('.cc-tutorial-open')).click();const d=page.locator('dialog.cc-tutorial[open]');await d.waitFor();assert.equal(await d.getAttribute('data-tutorial-game'),id);return d;}
 async function checkGeometry(page,d,w,h){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(40);const geometry=await d.evaluate(node=>{
  const box=(el)=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
  const q=(sel)=>box(node.querySelector(sel));const rows=node.querySelector('.cc-tutorial-rows');const controls=[...node.querySelectorAll('button:not(.cc-tutorial-quiz button)')].filter(x=>x.getClientRects().length).map(box);
  const figures=[...node.querySelectorAll('.cc-tutorial-host img')].map(x=>({width:x.naturalWidth,height:x.naturalHeight}));
  return {d:box(node),shell:q('.cc-tutorial-shell'),table:q('.cc-tutorial-table'),dialogue:q('.cc-tutorial-dialogue'),hosts:[q('.cc-tutorial-host-left'),q('.cc-tutorial-host-right')],controls,figures,overflow:node.scrollWidth>node.clientWidth+1,cardOverflow:rows.scrollHeight-rows.clientHeight};
 });
 assert(!geometry.overflow);assert(geometry.cardOverflow<=3,'diagram card rows clipped at '+w+'x'+h+': '+JSON.stringify(geometry));assert(geometry.figures.every(x=>x.width===1024&&x.height===1024),'art '+JSON.stringify(geometry.figures));
 for(const r of [geometry.table,geometry.dialogue,...geometry.hosts,...geometry.controls])assert(r.x>=-2&&r.y>=-2&&r.x+r.w<=w+2&&r.y+r.h<=h+2&&r.w>=24&&r.h>=24,JSON.stringify({w,h,r,geometry}));
 for(const c of geometry.controls)assert(c.w>=43&&c.h>=43,JSON.stringify(c));
 const overlaps=(a,b)=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>2&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>2;assert(!overlaps(geometry.table,geometry.dialogue));for(const host of geometry.hosts)assert(!overlaps(host,geometry.table)&&!overlaps(host,geometry.dialogue));
 }
 async function pStep(page,step){await page.locator('dialog.cc-tutorial[data-tutorial-step="'+step+'"]').waitFor();}
 async function closeBack(page,d){await d.locator('[data-tutorial-close]').click();await d.waitFor({state:'detached'});assert.equal(await page.locator('.cc-connection .cc-primary').count(),1);await page.locator('.cc-header button').first().click();await page.locator('.cc-games').waitFor();await filter(page);}
 if(process.env.TUTORIAL_ONLY_VOICE!=='1'){
 const {page,errors}=await pageFor();await filter(page);
 const ids=await page.locator('.cc-games [data-game-id]').evaluateAll(els=>els.map(x=>x.dataset.gameId));assert.deepEqual(ids,await page.evaluate(()=>window.testRecommended));
 for(const [i,id] of ids.entries()){
  const d=await select(page,id,i%2===1);const story=await page.evaluate(id=>window.testStories[id],id);const pair=await page.evaluate(id=>window.testPairs[id],id);const lesson=await page.evaluate(id=>window.testCurriculum[id],id);assert.equal(await d.getAttribute('data-tutorial-curriculum-index'),String(i+1));
  await d.locator('.cc-tutorial-figure img').first().evaluate(x=>x.decode());await d.locator('.cc-tutorial-figure img').last().evaluate(x=>x.decode());
  assert.deepEqual(await d.locator('[data-tutorial-host]').evaluateAll(x=>x.map(e=>e.dataset.tutorialHost)),pair);
  for(const [w,h] of dimensions)await checkGeometry(page,d,w,h);
  if(screenshots&&i===0){await page.setViewportSize({width:1280,height:800});await d.screenshot({path:screenshots+'/intro-'+id+'.png'});}
  assert.deepEqual(await d.locator('[data-card]').evaluateAll(x=>x.map(e=>e.dataset.card)),story.diagram.rows.flatMap(r=>r.cards));
  for(const [lineIndex,line] of lesson.lines.entries()){
   await d.locator('[data-tutorial-next]').click();await pStep(page,'terms-'+(lineIndex+1));
   assert.equal(await d.locator('.cc-tutorial-line').innerText(),line[1]);assert.equal(await d.locator('[data-tutorial-speaker]').getAttribute('data-tutorial-speaker'),pair[lineIndex%2]);
   for(const [w,h] of dimensions)await checkGeometry(page,d,w,h);
   if(screenshots&&['nap','fipsen','schnapsen'].includes(id)&&lineIndex===0)await d.screenshot({path:screenshots+'/curriculum-'+id+'.png'});
  }
  for(const step of ['goal','turn','example','quiz']){await d.locator('[data-tutorial-next]').click();await pStep(page,step);}
  const wrong=(story.quiz.correct+1)%story.quiz.options.length;await d.locator('[data-tutorial-answer="'+wrong+'"]').click();await d.locator('[data-tutorial-correct="false"]').waitFor();
  await d.locator('[data-tutorial-answer="'+story.quiz.correct+'"]').click();await d.locator('[data-tutorial-correct="true"]').waitFor();
  if(screenshots&&i<5){await page.setViewportSize({width:dimensions[i][0],height:dimensions[i][1]});await d.screenshot({path:screenshots+'/quiz-'+id+'.png'});}
  await d.locator('[data-tutorial-next]').click();await pStep(page,'tip');await d.locator('[data-tutorial-next]').click();await pStep(page,'trivia');await d.locator('summary').click();assert.equal(await d.locator('a').count(),story.sources.length);
  await d.locator('[data-tutorial-repeat]').click();await pStep(page,'intro');
  if(i===0){await page.keyboard.press('ArrowRight');await pStep(page,'terms-1');await page.keyboard.press('ArrowLeft');await pStep(page,'intro');await page.keyboard.press('Escape');await d.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('cc-tutorial-open')),true);await page.locator('.cc-tutorial-open').click();await d.waitFor();}
  await closeBack(page,d);console.log('PASS real recommended tutorial entry / seven originals plus vocabulary / wrong and correct quiz / references / back '+id);
 }
 await page.locator('[data-game-id="nap"]').click();await page.locator('.cc-connection .cc-primary').click();await page.getByRole('button',{name:'Start this table',exact:true}).click();await page.locator('.cc-match').waitFor();assert.equal(await page.locator('dialog.cc-tutorial').count(),0);await page.getByRole('button',{name:'Rules',exact:true}).click();await page.locator('.cc-modal').waitFor();await page.locator('.cc-modal button').click();await page.locator('.cc-header button').first().click();await page.locator('.cc-games').waitFor();assert.equal(await page.locator('.cc-games [data-game-id]').count(),104);await page.locator('[data-game-id="whist"]').click();assert.equal(await page.locator('.cc-tutorial-open').count(),0);await page.locator('.cc-header button').last().click();await page.locator('.cc-modal').waitFor();assert.equal(await page.locator('dialog.cc-tutorial').count(),0);await page.locator('.cc-modal button').click();assert.deepEqual(errors,[]);await page.close();
 for(const lang of ['JAPANESE','HIRAGANA']){const {page:p,errors:e}=await pageFor('?lang='+lang);await filter(p);const d=await select(p,'bridge');await d.locator('.cc-tutorial-figure img').first().evaluate(x=>x.decode());await d.locator('.cc-tutorial-figure img').last().evaluate(x=>x.decode());await checkGeometry(p,d,390,844);
  await d.locator('[data-tutorial-next]').click();await pStep(p,'terms-1');const text=await d.locator('.cc-tutorial-line').innerText();assert(lang==='HIRAGANA'?/[ぁ-ゖ]/.test(text)&&!/[一-龯A-Za-z]/.test(text):/[一-龯]/.test(text));
  if(screenshots){await d.screenshot({path:screenshots+'/bridge-'+lang+'.png'});await p.setViewportSize({width:844,height:390});await checkGeometry(p,d,844,390);await d.screenshot({path:screenshots+'/bridge-'+lang+'-landscape.png'});}
  assert.deepEqual(e,[]);await p.close();}
 }
 if(process.env.TUTORIAL_SKIP_VOICE!=='1'){
  const {page:p,errors:e}=await pageFor('?voice=1&lang=JAPANESE');await filter(p);const allHosts=new Set(),profile=new Set();
  // Cover every visual host, with the actual chibi Worker and Web Audio (not a synthetic response).
  for(const id of ['nap','put','bridge','coinche','pitch','belote']){
   const pair=await p.evaluate(id=>window.testPairs[id],id);
   if(pair.every(x=>allHosts.has(x)))continue;
   const before=await p.evaluate(()=>window.__tutorialProof.starts.length);
   const d=await select(p,id);
   // Let the original intro speak, then exercise both *new* authored sides. Their
   // dialogue style and actual existing pitch/rate stay tied to the correct host.
   await p.waitForFunction(n=>window.__tutorialProof.starts.length>=n,before+1,{timeout:15000});
   await d.locator('[data-tutorial-next]').click();await pStep(p,'terms-1');
   for(let side=0;side<2;side++){
    const goal=before+side+2;
    const expected=await p.evaluate(({id,side})=>window.testCurriculum[id].lines[side][0],{id,side});
    assert.equal(await d.locator('.cc-tutorial-line').innerText(),expected);
    await p.waitForFunction(n=>window.__tutorialProof.starts.length>=n,goal,{timeout:15000});
    const receipt=await p.evaluate(()=>({voice:window.__tutorialProof.voices.at(-1),sample:window.__tutorialProof.samples.at(-1),play:window.__tutorialProof.starts.at(-1),device:window.__tutorialProof.deviceSpeech}));
    assert(receipt.sample.max>.001&&receipt.sample.length>100&&receipt.sample.sampleRate>0&&receipt.device===0,JSON.stringify(receipt));
    assert(['mio','yamato'].includes(receipt.voice.voice));assert.equal(await d.locator('[data-tutorial-speaker]').getAttribute('data-tutorial-speaker'),pair[side]);allHosts.add(pair[side]);profile.add(JSON.stringify([receipt.voice.voice,receipt.voice.speed,receipt.play.rate]));
    if(screenshots&&!pair.slice(0,side).includes(pair[side])&&['gyaru','senior-man','geek','office'].includes(pair[side])){await p.setViewportSize({width:side===0&&id==='put'?844:1280,height:side===0&&id==='put'?390:800});await d.screenshot({path:screenshots+'/speaking-'+pair[side]+'.png'});}
    console.log('REAL chibi '+pair[side]+' '+JSON.stringify({voice:receipt.voice.voice,speed:receipt.voice.speed,rate:receipt.play.rate,nonzero:receipt.sample.max,length:receipt.sample.length}));
    if(side===0){await d.locator('[data-tutorial-next]').click();await pStep(p,'terms-2');}
   }
   if(id==='nap'){
    const start=await p.evaluate(()=>window.__tutorialProof.starts.length);await p.evaluate(()=>window.testVoiceVolume(0));await p.waitForFunction(()=>document.querySelector('dialog.cc-tutorial')?.dataset.voiceState==='muted');await d.locator('[data-tutorial-replay]').click();await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>window.__tutorialProof.starts.length),start);await p.evaluate(()=>window.testVoiceVolume(1));await d.locator('[data-tutorial-replay]').click();await p.waitForFunction(n=>window.__tutorialProof.starts.length>n,start,{timeout:15000});await d.locator('[data-tutorial-voice]').click();await p.waitForFunction(()=>document.querySelector('dialog.cc-tutorial')?.dataset.voiceState==='muted');await d.locator('[data-tutorial-voice]').click();}
   await closeBack(p,d);
  }
  // Missing engine/model still leaves all of the tutorial readable.
  assert.equal(allHosts.size,10);assert.equal(profile.size,10);assert.equal(await p.evaluate(()=>window.__tutorialProof.overlap),0);assert(await p.evaluate(()=>window.__tutorialProof.ends.some(x=>x.stopped)));
  await p.route('**/kotoba-chibi/worker.js',r=>r.abort());const d=await select(p,'nap');await p.waitForFunction(()=>document.querySelector('dialog.cc-tutorial')?.dataset.voiceState==='unavailable',{}, {timeout:15000});assert(await d.locator('.cc-tutorial-line').innerText());await d.locator('[data-tutorial-next]').click();await pStep(p,'terms-1');assert.equal(await p.evaluate(()=>window.__tutorialProof.deviceSpeech),0);await closeBack(p,d);
  // The intentional failed worker request can cause a browser pageerror on WebKit only; no other JS failure.
  assert(e.every(x=>/worker|network|load/i.test(x)),JSON.stringify(e));await p.close();
 }
 console.log('PASS tutorial proof: '+(process.env.TUTORIAL_ONLY_VOICE==='1'?'real Worker/Web Audio and mute/exit/failure handling':process.env.TUTORIAL_SKIP_VOICE==='1'?'39 actual entries, responsive viewports, Japanese/English/hiragana, legacy rules':'all entry, layout and voice checks'));
}finally{if(browser)await browser.close();if(server)await server.close();await fs.rm(file,{force:true});}
