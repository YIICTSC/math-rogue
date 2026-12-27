import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const token=randomUUID();const file='.card-tutorial-'+token+'.tsx';
const screenshots=process.env.TUTORIAL_PROOF;
let server,browser;
try{
 await fs.writeFile(file,`import React from 'react';import {createRoot} from 'react-dom/client';import CardClub from './src/mini-games/card-club/CardClub';import {audioService} from './src/services/audioService';import {tutorialStories} from './src/mini-games/card-club/tutorialContent';import {tutorialCurriculum} from './src/mini-games/card-club/tutorialCurriculum';import {tutorialVisuals} from './src/mini-games/card-club/tutorialVisuals';import {beginnerLessonsFor} from './src/mini-games/card-club/recommendedBeginnerLessons';import {RECOMMENDED_CLUB_IDS,RECOMMENDED_CURRICULUM_IDS} from './src/mini-games/card-club/recommendedModel';import {tutorialPairs} from './src/mini-games/card-club/tutorialHosts';const u=new URLSearchParams(location.search);audioService.playBGM=async()=>{};(window as any).testVoiceVolume=(n:number)=>audioService.setVoiceVolume(n);(window as any).testStories=tutorialStories;(window as any).testCurriculum=tutorialCurriculum;(window as any).testVisuals=tutorialVisuals;(window as any).testBeginner=beginnerLessonsFor;(window as any).testRecommended=RECOMMENDED_CURRICULUM_IDS;(window as any).testListed=RECOMMENDED_CLUB_IDS;(window as any).testPairs=tutorialPairs;audioService.setVoiceVolume(u.has('voice')?1:0);createRoot(document.getElementById('root')!).render(<CardClub languageMode={(u.get('lang')||'ENGLISH') as any} onBack={()=>{}}/>);`);
 server=await createServer({cacheDir:'.vite/tutorial-'+token,optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'card-tutorial-browser-proof',configureServer(s){s.middlewares.use('/__tutorial-proof',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/__tutorial-proof',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/${file}"></script>`));});}}],logLevel:'error'});
 await server.listen();const url='http://127.0.0.1:'+server.httpServer.address().port+'/__tutorial-proof';
 browser=process.env.TUTORIAL_BROWSER==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 if(screenshots)await fs.mkdir(screenshots,{recursive:true});
 const dimensions=process.env.TUTORIAL_LAYOUT==='compact'?[[320,568],[568,320]]:[[1280,800],[390,844],[844,390],[320,568],[568,320]];
 async function pageFor(query='',motion='reduce'){const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:motion,hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const original=window.Worker,voices=[],samples=[],starts=[],ends=[],activeVoices=new Set();
   window.__tutorialProof={voices,samples,starts,ends,deviceSpeech:0,overlap:0};
   class TrackedWorker extends original{
    constructor(resource,options){super(resource,options);this.workerPath=String(resource);this.tutorialWorker=this.workerPath.includes('kotoba-chibi/worker.js')||this.workerPath.includes('kotoba-chibi/card-club-beginner-worker-v2.js');if(this.tutorialWorker)this.addEventListener('message',e=>{const d=e.data;if(d?.audio?.length){let max=0;for(let i=0;i<d.audio.length;i+=17)max=Math.max(max,Math.abs(d.audio[i]));samples.push({length:d.audio.length,sampleRate:d.sampleRate,max});}else samples.push({failed:true});});}
    postMessage(data,...rest){if(this.tutorialWorker)voices.push({worker:this.workerPath,scope:data.accentScope??null,context:data.context,voice:data.voice,speed:data.speed,text:data.text});return super.postMessage(data,...rest);}
   }
   window.Worker=TrackedWorker;
   const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
   AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer&&samples.some(s=>s.length===this.buffer.length)){starts.push({length:this.buffer.length,rate:this.playbackRate.value,at:performance.now()});this.__tutorialVoice=true;if(activeVoices.size)window.__tutorialProof.overlap++;activeVoices.add(this);this.addEventListener('ended',()=>{activeVoices.delete(this);ends.push({natural:true,at:performance.now()});},{once:true});}return start.apply(this,args);};
   AudioBufferSourceNode.prototype.stop=function(...args){if(this.__tutorialVoice){activeVoices.delete(this);ends.push({stopped:true,at:performance.now()});}return stop.apply(this,args);};
   if(window.speechSynthesis){const native=window.speechSynthesis.speak.bind(window.speechSynthesis);window.speechSynthesis.speak=(u)=>{window.__tutorialProof.deviceSpeech++;return native(u);};}
  });
  await page.goto(url+query,{waitUntil:'domcontentloaded',timeout:120000});await page.locator('.cc-title-modes .cc-primary').click({timeout:90000});await page.locator('.cc-picker-actions .cc-primary').click({timeout:90000});await page.locator('.cc-recommended-filter button').waitFor({timeout:90000});return {page,errors};
 }
 async function filter(page){const button=page.locator('.cc-recommended-filter button');assert.equal(await button.getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.cc-games [data-game-id]').count(),42);assert.deepEqual(await page.locator('.cc-games [data-game-id]').evaluateAll(els=>els.map(x=>x.dataset.gameId)),await page.evaluate(()=>window.testListed));}
 async function select(page,id,header=false){await page.locator('[data-game-id="'+id+'"]').click();await (header?page.locator('.cc-header button').last():page.locator('.cc-tutorial-open')).click();const d=page.locator('dialog.cc-tutorial[open]');await d.waitFor();assert.equal(await d.getAttribute('data-tutorial-game'),id);return d;}
 async function checkGeometry(page,d,w,h){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(40);const geometry=await d.evaluate(node=>{
  const box=(el)=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
  const q=(sel)=>box(node.querySelector(sel));const rows=node.querySelector('.cc-tutorial-rows');const controls=[...node.querySelectorAll('button:not(.cc-tutorial-quiz button)')].filter(x=>x.getClientRects().length).map(box);
  const figures=[...node.querySelectorAll('.cc-tutorial-host img')].map(x=>({width:x.naturalWidth,height:x.naturalHeight}));
  return {d:box(node),shell:q('.cc-tutorial-shell'),table:q('.cc-tutorial-table'),dialogue:q('.cc-tutorial-dialogue'),hosts:[q('.cc-tutorial-host-left'),q('.cc-tutorial-host-right')],controls,figures,overflow:node.scrollWidth>node.clientWidth+1,cardOverflow:rows.scrollHeight-rows.clientHeight,rowWidthOverflow:rows.scrollWidth-rows.clientWidth,heading:node.querySelector('.cc-tutorial-table-heading').innerText,visual:node.querySelector('[data-tutorial-visual]').dataset.tutorialVisual,labelLines:node.querySelector('.cc-tutorial-title>span').getClientRects().length};
 });
 assert(!geometry.overflow);if(w===568&&h===320)assert.equal(geometry.labelLines,1,'Compact recommended genre heading must stay one line '+JSON.stringify(geometry));assert(geometry.cardOverflow<=3&&geometry.rowWidthOverflow<=3,'diagram rows clipped at '+w+'x'+h+': '+JSON.stringify(geometry));assert(geometry.figures.every(x=>x.width===1024&&x.height===1024),'art '+JSON.stringify(geometry.figures));
 for(const r of [geometry.table,geometry.dialogue,...geometry.hosts,...geometry.controls])assert(r.x>=-2&&r.y>=-2&&r.x+r.w<=w+2&&r.y+r.h<=h+2&&r.w>=24&&r.h>=24,JSON.stringify({w,h,r,geometry}));
 for(const c of geometry.controls)assert(c.w>=43&&c.h>=43,JSON.stringify(c));
 const overlaps=(a,b)=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>2&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>2;assert(!overlaps(geometry.table,geometry.dialogue));for(const host of geometry.hosts)assert(!overlaps(host,geometry.table)&&!overlaps(host,geometry.dialogue));
 }
 async function pStep(page,step){await page.locator('dialog.cc-tutorial[data-tutorial-step="'+step+'"]').waitFor();}
 async function assertVisual(d,id,step,index,story,visuals){
  const diagram=d.locator('[data-tutorial-diagram]');assert.equal(await diagram.getAttribute('data-tutorial-visual'),id+'/'+step);
  const motion=await diagram.getAttribute('data-visual-motion-state');if(motion==='reduced'){assert.equal(await diagram.locator('[data-motion-reveal=waiting]').count(),0);assert.equal(await diagram.locator('[data-tutorial-visual-control]').count(),0);}
  const visual=visuals[step];assert.equal(await diagram.getAttribute('data-tutorial-visual-kind'),visual?.kind??'original');
  assert.equal(await diagram.locator('.cc-tutorial-table-heading strong').innerText(),(visual?.title??story.diagram.label)[index],id+'/'+step+' title');
  if(visual){
   assert.deepEqual(await diagram.locator('[data-visual-row]').evaluateAll(nodes=>nodes.map(n=>[n.querySelector('.cc-tutorial-visual-label').textContent,[...n.querySelectorAll('[data-visual-token]')].map(e=>[e.dataset.visualToken,e.dataset.visualTone])])),visual.rows.map(r=>[r.label[index],r.items.map(i=>[i.raw,i.tone])]),id+'/'+step+' scene content');
   const chips=await diagram.locator('.cc-tutorial-visual-chip').evaluateAll(es=>es.map(e=>e.textContent));
   const expected=visual.rows.flatMap(row=>row.items.filter(i=>i.type==='chip').map(i=>i.text[index]));
   assert.equal(chips.length,expected.length);for(let j=0;j<chips.length;j++)assert(chips[j].includes(expected[j]),id+'/'+step+' chip locale '+expected[j]);
   assert.deepEqual(await diagram.locator('[data-card]').evaluateAll(x=>x.map(e=>e.dataset.card)),visual.rows.flatMap(r=>r.items.filter(i=>i.type==='card').map(i=>i.card)));
  }else{assert(['example','quiz'].includes(step),id+'/'+step+' missing distinct visual');assert.deepEqual(await diagram.locator('[data-card]').evaluateAll(x=>x.map(e=>e.dataset.card)),story.diagram.rows.flatMap(r=>r.cards));}
 }
 async function closeBack(page,d){await d.locator('[data-tutorial-close]').click();await d.waitFor({state:'detached'});assert.equal(await page.locator('.cc-connection .cc-primary').count(),1);await page.locator('.cc-header button').first().click();await page.locator('.cc-games').waitFor();await filter(page);}
 if(process.env.TUTORIAL_ONLY_VOICE!=='1'&&process.env.TUTORIAL_ONLY_MOTION!=='1'){
 const {page,errors}=await pageFor();await filter(page);
 const listed=await page.locator('.cc-games [data-game-id]').evaluateAll(els=>els.map(x=>x.dataset.gameId));const ids=await page.evaluate(()=>window.testRecommended);assert.deepEqual(listed,["spar","put","heart2","blacklady","cansellation","nap","fipsen","pitch","500","solow","99","mizerka","schnapsen","sheepshead","mittlere","piquet","spady","belote","coinche","botifarra","hombre","skat2","ulti","bridge","vira","scopone","cuarenta","royalcassino","ginrummy","yaniv","500rummy","jamaicankaluki","canasta","newmarket","daihinmin","doudizhu","cribbage","poker","golf","eleusis","pontoon","speculation"]);assert.deepEqual([...listed].sort(),[...ids,'blacklady','yaniv','royalcassino'].sort());
 for(const [i,id] of ids.entries()){
  const d=await select(page,id,i%2===1);const story=await page.evaluate(id=>window.testStories[id],id);const pair=await page.evaluate(id=>window.testPairs[id],id);const lesson=await page.evaluate(id=>window.testCurriculum[id],id);const basics=await page.evaluate(id=>window.testBeginner(id),id);const visuals={...(await page.evaluate(id=>window.testVisuals[id],id)),...Object.fromEntries(basics.map(x=>[x.id,x.visual]))};assert.equal(await d.getAttribute('data-tutorial-curriculum-index'),String(i+1));
  await d.locator('.cc-tutorial-figure img').first().evaluate(x=>x.decode());await d.locator('.cc-tutorial-figure img').last().evaluate(x=>x.decode());
  assert.deepEqual(await d.locator('[data-tutorial-host]').evaluateAll(x=>x.map(e=>e.dataset.tutorialHost)),pair);
  await assertVisual(d,id,'intro',1,story,visuals);
  for(const [w,h] of dimensions)await checkGeometry(page,d,w,h);
  if(screenshots&&i===0){await page.setViewportSize({width:1280,height:800});await d.screenshot({path:screenshots+'/intro-'+id+'.png'});}
  for(const [k,row] of basics.entries()){await d.locator('[data-tutorial-next]').click();await pStep(page,row.id);assert.equal(await d.locator('.cc-tutorial-line').innerText(),row.text[1]);assert.equal(await d.locator('[data-tutorial-speaker]').getAttribute('data-tutorial-speaker'),pair[k%2]);await assertVisual(d,id,row.id,1,story,visuals);for(const [w,h] of dimensions)await checkGeometry(page,d,w,h);}
  for(const [lineIndex,line] of lesson.lines.entries()){
   await d.locator('[data-tutorial-next]').click();await pStep(page,'terms-'+(lineIndex+1));
   assert.equal(await d.locator('.cc-tutorial-line').innerText(),line[1]);assert.equal(await d.locator('[data-tutorial-speaker]').getAttribute('data-tutorial-speaker'),pair[lineIndex%2]);
   await assertVisual(d,id,'terms-'+(lineIndex+1),1,story,visuals);
   for(const [w,h] of dimensions)await checkGeometry(page,d,w,h);
   if(screenshots&&['nap','fipsen','schnapsen'].includes(id)&&lineIndex===0)await d.screenshot({path:screenshots+'/curriculum-'+id+'.png'});
  }
  for(const step of ['goal','turn','example','quiz']){await d.locator('[data-tutorial-next]').click();await pStep(page,step);await assertVisual(d,id,step,1,story,visuals);for(const [w,h] of dimensions)await checkGeometry(page,d,w,h);}
  const wrong=(story.quiz.correct+1)%story.quiz.options.length;await d.locator('[data-tutorial-answer="'+wrong+'"]').click();await d.locator('[data-tutorial-correct="false"]').waitFor();
  await d.locator('[data-tutorial-answer="'+story.quiz.correct+'"]').click();await d.locator('[data-tutorial-correct="true"]').waitFor();await assertVisual(d,id,'quiz',1,story,visuals);
  if(screenshots&&i<dimensions.length){await page.setViewportSize({width:dimensions[i][0],height:dimensions[i][1]});await d.screenshot({path:screenshots+'/quiz-'+id+'.png'});}
  await d.locator('[data-tutorial-next]').click();await pStep(page,'tip');await assertVisual(d,id,'tip',1,story,visuals);for(const [w,h] of dimensions)await checkGeometry(page,d,w,h);await d.locator('[data-tutorial-next]').click();await pStep(page,'trivia');await assertVisual(d,id,'trivia',1,story,visuals);for(const [w,h] of dimensions)await checkGeometry(page,d,w,h);await d.locator('summary').click();assert.equal(await d.locator('a').count(),story.sources.length);
  await d.locator('[data-tutorial-repeat]').click();await pStep(page,'intro');await assertVisual(d,id,'intro',1,story,visuals);
  if(i===0){await page.keyboard.press('ArrowRight');await pStep(page,'terms-1');await assertVisual(d,id,'terms-1',1,story,visuals);await page.keyboard.press('ArrowLeft');await pStep(page,'intro');await assertVisual(d,id,'intro',1,story,visuals);await page.keyboard.press('Escape');await d.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('cc-tutorial-open')),true);await page.locator('.cc-tutorial-open').click();await d.waitFor();}
  await closeBack(page,d);console.log('PASS real recommended tutorial entry / every diagram state in five sizes / wrong and correct quiz / references / back '+id);
 }
 await page.locator('[data-game-id="nap"]').click();await page.locator('.cc-connection .cc-primary').click();await page.getByRole('button',{name:'Start this table',exact:true}).click();await page.locator('.cc-match').waitFor();assert.equal(await page.locator('dialog.cc-tutorial').count(),0);await page.getByRole('button',{name:'Rules',exact:true}).click();await page.locator('.cc-modal').waitFor();await page.locator('.cc-modal button').click();await page.locator('.cc-header button').first().click();await page.locator('.cc-games').waitFor();await filter(page);await page.locator('.cc-recommended-filter button').click();assert.equal(await page.locator('.cc-games [data-game-id]').count(),104);await page.locator('[data-game-id="whist"]').click();assert.equal(await page.locator('.cc-tutorial-open').count(),1);await page.locator('.cc-header button').last().click();const whistGuide=page.locator('dialog.cc-tutorial[open][data-tutorial-game=whist]');await whistGuide.waitFor();assert.equal(await whistGuide.getAttribute('data-tutorial-curriculum-index'),null);await whistGuide.locator('[data-tutorial-close]').click();await whistGuide.waitFor({state:'detached'});assert.deepEqual(errors,[]);await page.close();
 for(const lang of ['JAPANESE','HIRAGANA']){
  const {page:p,errors:e}=await pageFor('?lang='+lang);await filter(p);const index=lang==='HIRAGANA'?2:0;
  const langIds=await p.evaluate(()=>window.testRecommended);
  for(const id of langIds){
   const d=await select(p,id);const story=await p.evaluate(id=>window.testStories[id],id),lesson=await p.evaluate(id=>window.testCurriculum[id],id),basics=await p.evaluate(id=>window.testBeginner(id),id),visuals={...(await p.evaluate(id=>window.testVisuals[id],id)),...Object.fromEntries(basics.map(x=>[x.id,x.visual]))};
   await d.locator('.cc-tutorial-figure img').first().evaluate(x=>x.decode());await d.locator('.cc-tutorial-figure img').last().evaluate(x=>x.decode());
   const order=['intro',...basics.map(x=>x.id),...lesson.lines.map((_,i)=>'terms-'+(i+1)),'goal','turn','example','quiz','tip','trivia'];
   for(const [i,step] of order.entries()){
    if(i){await d.locator('[data-tutorial-next]').click();await pStep(p,step);}
    await assertVisual(d,id,step,index,story,visuals);for(const [w,h] of dimensions)await checkGeometry(p,d,w,h);
    if(basics.some(x=>x.id===step))assert.equal(await d.locator('.cc-tutorial-line').innerText(),basics.find(x=>x.id===step).text[index]);
    if(step.startsWith('terms-'))assert.equal(await d.locator('.cc-tutorial-line').innerText(),lesson.lines[Number(step.slice(6))-1][index]);
    if(screenshots&&['nap','fipsen','schnapsen','bridge','doudizhu','golf','eleusis'].includes(id)&&['terms-1','terms-2'].includes(step)){
     await d.screenshot({path:screenshots+'/'+id+'-'+step+'-'+lang+'-landscape.png'});await checkGeometry(p,d,390,844);await d.screenshot({path:screenshots+'/'+id+'-'+step+'-'+lang+'-portrait.png'});
    }
   }
   await closeBack(p,d);
  }
  assert.deepEqual(e,[]);await p.close();console.log('PASS all 39 diagram states in selected layouts, '+lang);
 }
 }
 if(process.env.TUTORIAL_SKIP_MOTION!=='1'&&process.env.TUTORIAL_ONLY_VOICE!=='1'){
  const {page:p,errors:e}=await pageFor('?lang=JAPANESE','no-preference');await filter(p);
  const motionOf=d=>d.locator('[data-tutorial-diagram]');
  const advance=async(d,step)=>{await d.locator('[data-tutorial-next]').click();await pStep(d.page(),step);};
  const playing=async(d)=>{const b=motionOf(d);assert.equal(await b.getAttribute('data-visual-motion-state'),'playing');assert(Number(await b.getAttribute('data-visual-motion-last'))>0);assert(await b.locator('[data-motion-reveal=waiting]').count()>0);return b;};
  const finish=async(d)=>{const b=motionOf(d);await d.page().waitForFunction(()=>document.querySelector('[data-tutorial-diagram]')?.dataset.visualMotionState==='complete',{}, {timeout:10000});assert.equal(await b.locator('[data-motion-reveal=waiting]').count(),0);return b;};
  const skip=async(d)=>{await d.locator('[data-tutorial-visual-control]').click();return finish(d);};
  const d=await select(p,'nap');
  // Observe the three individual arrivals of a real trick, not just the
  // presence of a badge on the final static picture.
  const trickStates=await d.evaluate(async(node)=>{
   node.querySelector('[data-tutorial-next]').click();
   const seen=[];const tick=()=>new Promise(r=>requestAnimationFrame(r));const start=performance.now();
   while(performance.now()-start<10000){
    await tick();if(node.dataset.tutorialStep!=='terms-1')continue;
    const board=node.querySelector('[data-tutorial-diagram]');
    if(board?.dataset.tutorialVisual!=='nap/terms-1')continue;
    const cards=[...board.querySelectorAll('[data-motion-order]')].map(el=>[el.dataset.motionOrder,el.dataset.visualToken,el.dataset.motionReveal]);
    const mask=cards.map(c=>c[2]==='shown'?'1':'0').join('');if(seen.at(-1)?.mask!==mask)seen.push({mask,cards});
    if(board.dataset.visualMotionState==='complete')break;
   }return seen;
  });
  assert.deepEqual(trickStates.at(-1).cards.map(c=>c.slice(0,2)),[['1','C7'],['2','CJ'],['3','+CA']]);
  assert(trickStates.some(s=>s.mask==='100')&&trickStates.some(s=>s.mask==='110')&&trickStates.at(-1).mask==='111',JSON.stringify(trickStates));
  if(screenshots){await p.waitForTimeout(260);await d.screenshot({path:screenshots+'/animated-nap-three-card-trick.png'});}
  await advance(d,'terms-2');let b=await playing(d);
  const bounds=await b.boundingBox();assert.equal(await b.locator('[data-motion-order="1"]').count(),1);
  assert.equal(await b.locator('[data-motion-order="1"]').getAttribute('data-visual-token'),'*H7');
  if(screenshots)await d.screenshot({path:screenshots+'/animated-nap-sequence-start.png'});
  await skip(d);assert.deepEqual(await b.boundingBox(),bounds,'animation must not move the stage');
  if(screenshots){await p.waitForTimeout(250);await d.screenshot({path:screenshots+'/animated-nap-sequence-end.png'});}
  for(const [w,h] of dimensions)await checkGeometry(p,d,w,h);
  // Board replay is independent of voice, and keyboard focus can show all.
  await d.locator('[data-tutorial-visual-control]').click();await playing(d);
  await d.locator('[data-tutorial-visual-control]').focus();await p.keyboard.press('Enter');await finish(d);
  await d.locator('[data-tutorial-visual-control]').click();await playing(d);await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>document.querySelector('[data-tutorial-diagram]')?.dataset.visualMotionState==='reduced');
  assert.equal(await b.locator('[data-motion-reveal=waiting]').count(),0);assert.equal(await d.locator('[data-tutorial-visual-control]').count(),0);
  await p.emulateMedia({reducedMotion:'no-preference'});await p.waitForFunction(()=>document.querySelector('[data-tutorial-diagram]')?.dataset.visualMotionState==='playing');
  // Rapid next/back replaces the entire drawing and cancels old timers.
  await advance(d,'terms-3');await d.locator('[data-tutorial-prev]').click();await pStep(p,'terms-2');await playing(d);await finish(d);
  assert.equal(await b.getAttribute('data-tutorial-visual'),'nap/terms-2');
  await advance(d,'terms-3');await advance(d,'terms-4');await advance(d,'goal');await advance(d,'turn');await advance(d,'example');await playing(d);await skip(d);
  await advance(d,'quiz');assert.equal(await b.getAttribute('data-visual-motion-last'),'0');assert.equal(await b.locator('[data-motion-reveal=waiting]').count(),0);assert.equal(await d.locator('[data-tutorial-visual-control]').count(),0);
  await closeBack(p,d);
  const formation=await select(p,'piquet');await advance(formation,'terms-1');await advance(formation,'terms-2');b=await playing(formation);
  assert(await b.locator('[data-motion-group=true][data-motion-row-ready=false]').count());
  if(screenshots)await formation.screenshot({path:screenshots+'/animated-piquet-meld-start.png'});
  await finish(formation);assert.equal(await b.locator('[data-motion-group=true][data-motion-row-ready=true]').count(),2);
  if(screenshots){await p.waitForTimeout(250);await formation.screenshot({path:screenshots+'/animated-piquet-meld-end.png'});}for(const [w,h] of dimensions)await checkGeometry(p,formation,w,h);
  await closeBack(p,formation);
  const exchange=await select(p,'fipsen');await advance(exchange,'terms-1');await playing(exchange);await finish(exchange);for(const [w,h] of dimensions)await checkGeometry(p,exchange,w,h);await closeBack(p,exchange);
  const scoring=await select(p,'bridge');await advance(scoring,'terms-1');await advance(scoring,'terms-2');await advance(scoring,'goal');b=await playing(scoring);
  assert(await b.locator('[data-motion-result=true][data-motion-row-ready=false]').count());await finish(scoring);assert(await b.locator('[data-motion-result=true][data-motion-row-ready=true]').count());for(const [w,h] of dimensions)await checkGeometry(p,scoring,w,h);
  await closeBack(p,scoring);assert.deepEqual(e,[]);await p.close();
  // Real voice alongside the sequence: speech replay resets the animation,
  // but showing all does not stop speech or queue another voice.
  const {page:q,errors:qe}=await pageFor('?voice=1&lang=JAPANESE','no-preference');await filter(q);const talk=await select(q,'nap');
  await advance(talk,'terms-1');await advance(talk,'terms-2');await playing(talk);
  await q.waitForFunction(()=>window.__tutorialProof.starts.length>=1,{}, {timeout:20000});
  const before=await q.evaluate(()=>window.__tutorialProof.starts.length);
  await talk.locator('[data-tutorial-replay]').click();await playing(talk);await skip(talk);
  await q.waitForFunction(n=>window.__tutorialProof.starts.length>n,before,{timeout:20000});
  assert.equal(await q.evaluate(()=>window.__tutorialProof.overlap),0);await closeBack(q,talk);
  assert.deepEqual(qe,[]);await q.close();console.log('PASS actual diagram play order, group formation, score result, natural completion, skip/replay, keyboard, reduced motion, rapid navigation and real voice synchronization.');
 }
 if(process.env.TUTORIAL_SKIP_VOICE!=='1'&&process.env.TUTORIAL_ONLY_MOTION!=='1'){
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
   for(const row of await p.evaluate(id=>window.testBeginner(id),id)){const n=await p.evaluate(()=>window.__tutorialProof.starts.length);await d.locator('[data-tutorial-next]').click();await pStep(p,row.id);await p.waitForFunction(n=>window.__tutorialProof.starts.length>n,n,{timeout:20000});const voice=await p.evaluate(()=>window.__tutorialProof.voices.at(-1));assert.equal(voice.scope,'card-club-beginner');assert.equal(voice.context,row.text[0]);assert.equal(voice.text,row.text[2]);}let oldStart=await p.evaluate(()=>window.__tutorialProof.starts.length);await d.locator('[data-tutorial-next]').click();await pStep(p,'terms-1');
   for(let side=0;side<2;side++){
    const goal=Math.max(before+side+2,oldStart+1);
    const expected=await p.evaluate(({id,side})=>window.testCurriculum[id].lines[side][0],{id,side});
    assert.equal(await d.locator('.cc-tutorial-line').innerText(),expected);
    await p.waitForFunction(n=>window.__tutorialProof.starts.length>=n,goal,{timeout:15000});
    const receipt=await p.evaluate(()=>({voice:window.__tutorialProof.voices.at(-1),sample:window.__tutorialProof.samples.at(-1),play:window.__tutorialProof.starts.at(-1),device:window.__tutorialProof.deviceSpeech}));
    assert(receipt.sample.max>.001&&receipt.sample.length>100&&receipt.sample.sampleRate>0&&receipt.device===0,JSON.stringify(receipt));
    assert(['mio','yamato'].includes(receipt.voice.voice));assert.equal(receipt.voice.scope,null);assert(receipt.voice.worker.includes('kotoba-chibi/worker.js'));assert.equal(receipt.voice.context,expected);assert.equal(receipt.voice.text,await p.evaluate(({id,side})=>window.testCurriculum[id].lines[side][2],{id,side}));assert.equal(await d.locator('[data-tutorial-speaker]').getAttribute('data-tutorial-speaker'),pair[side]);allHosts.add(pair[side]);profile.add(JSON.stringify([receipt.voice.voice,receipt.voice.speed,receipt.play.rate]));
    if(screenshots&&!pair.slice(0,side).includes(pair[side])&&['gyaru','senior-man','geek','office'].includes(pair[side])){await p.setViewportSize({width:side===0&&id==='put'?844:1280,height:side===0&&id==='put'?390:800});await d.screenshot({path:screenshots+'/speaking-'+pair[side]+'.png'});}
    console.log('REAL chibi '+pair[side]+' '+JSON.stringify({voice:receipt.voice.voice,speed:receipt.voice.speed,rate:receipt.play.rate,nonzero:receipt.sample.max,length:receipt.sample.length}));
    if(side===0){oldStart=await p.evaluate(()=>window.__tutorialProof.starts.length);await d.locator('[data-tutorial-next]').click();await pStep(p,'terms-2');}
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
