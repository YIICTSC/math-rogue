// Real Card Club normal setup entry, every additional guide/locale/layout,
// real Chibi worker and WebAudio, and dynamic examples. No user profile or
// live save is touched; temporary isolated browser contexts only.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const token=randomUUID(),file='.card-all-guide-'+token+'.tsx',screenshots=process.env.ALL_GUIDE_PROOF;
const dims=[[1280,800],[390,844],[844,390],[320,568],[568,320]],steps=['intro','goal','turn','example','quiz','tip','trivia'];
const shard=Number(process.env.GUIDE_SHARD??0),shards=Number(process.env.GUIDE_SHARDS??1);
assert(Number.isInteger(shard)&&shard>=0&&shard<shards);
let server,browser;
try{
 await fs.writeFile(file,`import React from 'react';import {createRoot} from 'react-dom/client';import CardClub from './src/mini-games/card-club/CardClub';import {audioService} from './src/services/audioService';import {CLUB_GAMES} from './src/mini-games/card-club/catalog';import {RECOMMENDED_CURRICULUM_IDS} from './src/mini-games/card-club/recommendedModel';import {extraTutorialStories,extraTutorialVisuals,allTutorialPairs} from './src/mini-games/card-club/tutorialAll';import {beginnerLessonsFor} from './src/mini-games/card-club/recommendedBeginnerLessons';import {withPersonality} from './src/mini-games/card-club/tutorialHosts';const u=new URLSearchParams(location.search);audioService.playBGM=async()=>{};audioService.setVoiceVolume(u.has('voice')?1:0);(window as any).testVoiceVolume=(n:number)=>audioService.setVoiceVolume(n);(window as any).guideProof={ids:CLUB_GAMES.map(x=>x.id).filter(x=>!(RECOMMENDED_CURRICULUM_IDS as readonly string[]).includes(x)),stories:extraTutorialStories,visuals:extraTutorialVisuals,pairs:allTutorialPairs,withPersonality,beginner:beginnerLessonsFor};createRoot(document.getElementById('root')!).render(<CardClub languageMode={(u.get('lang')||'ENGLISH') as any} onBack={()=>{}}/>);`);
 server=await createServer({cacheDir:'.vite/card-all-guide-'+token,optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'card-all-guide-browser-proof',configureServer(s){s.middlewares.use('/__all-guide-proof',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/__all-guide-proof',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/${file}"></script>`));});}}],logLevel:'error'});
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port+'/__all-guide-proof';
 browser=process.env.TUTORIAL_BROWSER==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 if(screenshots)await fs.mkdir(screenshots,{recursive:true});
 async function enter(lang,voice=false,motion='reduce'){
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,reducedMotion:motion});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const orig=window.Worker,requests=[],samples=[],starts=[],ends=[],active=new Set();
   window.__allGuideProof={requests,samples,starts,ends,overlap:0,device:0};
   class GuideWorker extends orig{
    constructor(resource,options){super(resource,options);this.guideWorker=String(resource).includes('kotoba-chibi/worker.js')||String(resource).includes('kotoba-chibi/card-club-beginner-worker-v2.js');this.workerPath=String(resource);if(this.guideWorker)this.addEventListener('message',e=>{const d=e.data;if(d?.audio?.length){let peak=0;for(let i=0;i<d.audio.length;i+=11)peak=Math.max(peak,Math.abs(d.audio[i]));samples.push({length:d.audio.length,sampleRate:d.sampleRate,peak});}else samples.push({failed:true});});}
    postMessage(data,...rest){if(this.guideWorker)requests.push({worker:this.workerPath,scope:data.accentScope,context:data.context,text:data.text,voice:data.voice,speed:data.speed});return super.postMessage(data,...rest);}
   }
   window.Worker=GuideWorker;
   const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
   AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer&&samples.some(x=>x.length===this.buffer.length)){starts.push({length:this.buffer.length,rate:this.playbackRate.value});this.__guideVoice=true;if(active.size)window.__allGuideProof.overlap++;active.add(this);this.addEventListener('ended',()=>{active.delete(this);ends.push('ended');},{once:true});}return start.apply(this,args);};
   AudioBufferSourceNode.prototype.stop=function(...args){if(this.__guideVoice){active.delete(this);ends.push('stopped');}return stop.apply(this,args);};
   if(window.speechSynthesis){const native=window.speechSynthesis.speak.bind(window.speechSynthesis);window.speechSynthesis.speak=u=>{window.__allGuideProof.device++;return native(u);};}
   window.__guideActive=()=>active.size;
  });
  await page.goto(base+'?lang='+lang+(voice?'&voice=1':''));await page.locator('.cc-title-modes .cc-primary').click();await page.locator('.cc-picker-actions .cc-primary').click();
  await showAll(page);
  const ids=await page.evaluate(()=>window.guideProof.ids);assert.equal(ids.length,65);return {page,errors,ids:ids.filter((_,i)=>i%shards===shard)};
 }
 async function showAll(page){const recommended=page.locator('.cc-recommended-filter button');assert.equal(await recommended.getAttribute('aria-pressed'),'true','Default after entering the chooser is recommended');assert.equal(await page.locator('.cc-games [data-game-id]').count(),42);await recommended.click();assert.equal(await page.locator('.cc-games [data-game-id]').count(),104,'All 104 remain available by explicit filter switch');}
 async function select(page,id,n){await page.locator('[data-game-id="'+id+'"]').click();await (n%2?page.locator('.cc-header button').last():page.locator('.cc-tutorial-open')).click();const d=page.locator('dialog.cc-tutorial[open]');await d.waitFor();assert.equal(await d.getAttribute('data-tutorial-game'),id);assert.equal(await d.getAttribute('data-tutorial-curriculum-index'),null);return d;}
 async function closeReturn(page,d,last=false){await d.locator(last?'[data-tutorial-next]':'[data-tutorial-close]').click();await d.waitFor({state:'detached'});assert.equal(await page.locator('.cc-connection .cc-primary').count(),1);await page.locator('.cc-header button').first().click();await page.locator('.cc-games').waitFor();await showAll(page);}
 async function geometry(page,d,w,h){
  await page.setViewportSize({width:w,height:h});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const g=await d.evaluate(n=>{const rect=x=>{const q=x.getBoundingClientRect();return{x:q.x,y:q.y,w:q.width,h:q.height}};const q=s=>rect(n.querySelector(s));const rows=n.querySelector('.cc-tutorial-rows');return {game:n.dataset.tutorialGame,step:n.dataset.tutorialStep,visual:n.querySelector('[data-tutorial-visual]').dataset.tutorialVisual,rows:[...rows.children].map(x=>({h:x.getBoundingClientRect().height,text:x.innerText})),table:q('.cc-tutorial-table'),dialogue:q('.cc-tutorial-dialogue'),hosts:[q('.cc-tutorial-host-left'),q('.cc-tutorial-host-right')],controls:[...n.querySelectorAll('button:not(.cc-tutorial-quiz button)')].filter(e=>e.getClientRects().length).map(rect),overflow:n.scrollWidth>n.clientWidth+1,rowH:rows.scrollHeight-rows.clientHeight,rowW:rows.scrollWidth-rows.clientWidth};});
  const inside=b=>b.x>=-2&&b.y>=-2&&b.x+b.w<=w+2&&b.y+b.h<=h+2&&b.w>=24&&b.h>=24,overlap=(a,b)=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>2&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>2;
  assert(!g.overflow&&g.rowH<=3&&g.rowW<=3,'diagram clipping '+w+'x'+h+' '+JSON.stringify(g));assert([g.table,g.dialogue,...g.hosts,...g.controls].every(inside),JSON.stringify({w,h,g}));assert(g.controls.every(r=>r.w>=43&&r.h>=43),JSON.stringify(g.controls));assert(!overlap(g.table,g.dialogue)&&g.hosts.every(h=>!overlap(h,g.table)&&!overlap(h,g.dialogue)));
 }
 async function compare(d,id,k,idx,data){
  const board=d.locator('[data-tutorial-diagram]');assert.equal(await board.getAttribute('data-tutorial-visual'),id+'/'+k);
  const scene=data.visuals[k]??data.basics.find(x=>x.id===k)?.visual,story=data.story;
  assert.equal(await board.getAttribute('data-tutorial-visual-kind'),scene?.kind??'original');
  assert.equal(await board.locator('.cc-tutorial-table-heading strong').innerText(),(scene?.title??story.diagram.label)[idx]);
  assert.equal(await board.locator('[data-motion-reveal=waiting]').count(),0);
  if(scene){assert.deepEqual(await board.locator('[data-visual-row]').evaluateAll(nodes=>nodes.map(n=>[n.querySelector('.cc-tutorial-visual-label').textContent,[...n.querySelectorAll('[data-visual-token]')].map(e=>e.dataset.visualToken)])),scene.rows.map(r=>[r.label[idx],r.items.map(i=>i.raw)]));assert.deepEqual(await board.locator('[data-card]').evaluateAll(x=>x.map(e=>e.dataset.card)),scene.rows.flatMap(r=>r.items.filter(i=>i.type==='card').map(i=>i.card)));}
  else {assert.equal(k,'quiz');assert.deepEqual(await board.locator('[data-card]').evaluateAll(x=>x.map(e=>e.dataset.card)),story.diagram.rows.flatMap(r=>r.cards));assert.equal(await board.locator('[data-tutorial-visual-control]').count(),0);}
  if(k!=='quiz'){const line=await d.locator('.cc-tutorial-line').innerText();const foundation=data.basics.find(x=>x.id===k);assert(line.includes((foundation?.text??story[k])[idx]),id+'/'+k+' caption');}
 }
 const locales=process.env.GUIDE_LOCALE?[process.env.GUIDE_LOCALE]:['ENGLISH','JAPANESE','HIRAGANA'];
 let layouts=0,games=0;
 if(process.env.GUIDE_ONLY_VOICE!=='1')for(const lang of locales){
  const {page,errors,ids}=await enter(lang);const idx=lang==='ENGLISH'?1:lang==='HIRAGANA'?2:0;
  for(const [i,id] of ids.entries()){
   const data=await page.evaluate(id=>({story:window.guideProof.stories[id],visuals:window.guideProof.visuals[id],pair:window.guideProof.pairs[id],basics:window.guideProof.beginner(id)}),id);
   const d=await select(page,id,i);
   await d.locator('.cc-tutorial-host img').first().evaluate(x=>x.decode());await d.locator('.cc-tutorial-host img').last().evaluate(x=>x.decode());
   assert.deepEqual(await d.locator('[data-tutorial-host]').evaluateAll(x=>x.map(e=>e.dataset.tutorialHost)),data.pair);
   for(const [n,k] of ['intro',...data.basics.map(x=>x.id),...steps.slice(1)].entries()){
    if(n)await d.locator('[data-tutorial-next]').click();
    assert.equal(await d.getAttribute('data-tutorial-step'),k);await compare(d,id,k,idx,data);
    if(k==='quiz'){const q=data.story.quiz;await d.locator('[data-tutorial-answer="'+((q.correct+1)%3)+'"]').click();await d.locator('[data-tutorial-correct=false]').waitFor();await d.locator('[data-tutorial-answer="'+q.correct+'"]').click();await d.locator('[data-tutorial-correct=true]').waitFor();}
    for(const [w,h] of dims){await geometry(page,d,w,h);layouts++;}
   }
   await d.locator('summary').click();assert.equal(await d.locator('a').count(),data.story.sources.length);
   // Test final return for half and close for the rest, including focus restoration.
   if(screenshots&&i<2){await page.setViewportSize({width:844,height:390});await d.screenshot({path:screenshots+'/'+id+'-'+lang+'.png'});}
   await closeReturn(page,d,i%2===0);games++;
   console.log('PASS '+id+' '+lang+' all seven diagrams, five sizes, quiz, return');
  }
  assert.deepEqual(errors,[]);await page.close();
 }
 if(process.env.GUIDE_SKIP_VOICE!=='1'){
  const {page,errors,ids}=await enter('JAPANESE',true,'no-preference');
  for(const [i,id] of ids.entries()){
   const old=await page.evaluate(()=>({n:window.__allGuideProof.starts.length,r:window.__allGuideProof.requests.length}));
   const d=await select(page,id,i),board=d.locator('[data-tutorial-diagram]');
   await page.waitForFunction(n=>window.__allGuideProof.starts.length>n,old.n,{timeout:20000});
   const a=await page.evaluate(()=>({scope:window.__allGuideProof.requests.at(-1)?.scope,sample:window.__allGuideProof.samples.at(-1)}));assert.equal(a.scope,'card-club-all');assert(a.sample.sampleRate===24000&&a.sample.peak>.01,id+' real PCM');
   const basics=await page.evaluate(id=>window.guideProof.beginner(id),id);
   let newStart=await page.evaluate(()=>window.__allGuideProof.requests.length);
   for(const row of basics){const n=await page.evaluate(()=>window.__allGuideProof.starts.length);await d.locator('[data-tutorial-next]').click();assert.equal(await d.getAttribute('data-tutorial-step'),row.id);await page.waitForFunction(n=>window.__allGuideProof.starts.length>n,n,{timeout:25000});const request=await page.evaluate(()=>window.__allGuideProof.requests.at(-1));assert.equal(request.scope,'card-club-beginner');assert(request.worker.includes('card-club-beginner-worker-v2.js'));assert.equal(request.context,row.text[0]);assert.equal(request.text,row.text[2]);}
   const afterBasics=await page.evaluate(()=>window.__allGuideProof.requests.length);
   const before=await page.evaluate(()=>window.__allGuideProof.starts.length);
   await d.locator('[data-tutorial-next]').click();assert.equal(await d.getAttribute('data-tutorial-step'),'goal');
   await page.waitForFunction(n=>window.__allGuideProof.starts.length>n,before,{timeout:20000});
   // Rapid progression cancels the former voice; board motion has its own state.
   await d.locator('[data-tutorial-next]').click();await d.locator('[data-tutorial-next]').click();
   assert.equal(await d.getAttribute('data-tutorial-step'),'example');
   const last=Number(await board.getAttribute('data-visual-motion-last'));
   if(last>0){
    const control=d.locator('[data-tutorial-visual-control]');await control.waitFor();
    if(await board.getAttribute('data-visual-motion-state')==='playing')await control.click();
    await page.waitForFunction(()=>document.querySelector('[data-tutorial-diagram]')?.dataset.visualMotionState==='complete');
    assert.equal(await board.locator('[data-motion-reveal=waiting]').count(),0);
    await control.click();await page.waitForFunction(()=>document.querySelector('[data-tutorial-diagram]')?.dataset.visualMotionState==='playing');
    await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('[data-tutorial-diagram]')?.dataset.visualMotionState==='reduced');assert.equal(await board.locator('[data-motion-reveal=waiting]').count(),0);
    await page.emulateMedia({reducedMotion:'no-preference'});
   }
   if(screenshots&&i<2)await d.screenshot({path:screenshots+'/'+id+'-motion.png'});
   // Every closure must finish the current voice even if a render is pending.
   await closeReturn(page,d);await page.waitForFunction(()=>window.__guideActive()===0);
   const stats=await page.evaluate(()=>window.__allGuideProof);assert.equal(stats.overlap,0,id+' voices overlapped');assert.equal(stats.device,0,id+' device voice fallback');
   assert(stats.requests.slice(old.r,newStart).every(t=>t.scope==='card-club-all'),id+' old intro scope crossed');assert(stats.requests.slice(newStart,afterBasics).every(t=>t.scope==='card-club-beginner'),id+' new scope crossed');assert(stats.requests.slice(afterBasics).every(t=>t.scope==='card-club-all'),id+' old later scope crossed');
   console.log('PASS '+id+' two voiced speakers, actual PCM, motion skip/replay/reduced+cancel and return');
  }
  // Explicit mute and repeat through actual game menu.
  const d=await select(page,ids[0],0);await d.locator('[data-tutorial-voice]').click();await page.waitForFunction(()=>window.__guideActive()===0);const before=await page.evaluate(()=>window.__allGuideProof.starts.length);await d.locator('[data-tutorial-next]').click();await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>window.__allGuideProof.starts.length),before);await closeReturn(page,d);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('ALL GUIDE SHARD '+shard+'/'+shards+' PASS '+games+' game/locale openings '+layouts+' diagram layouts');
}finally{await browser?.close();await server?.close();await fs.rm(file,{force:true});}

