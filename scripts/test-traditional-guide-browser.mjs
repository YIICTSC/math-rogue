import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const id=randomUUID(),fixture='.traditional-guide-'+id+'.tsx',proof=process.env.TRADITIONAL_GUIDE_PROOF;
let server,browser;
try{
 await fs.writeFile(fixture,`import React from 'react';import {createRoot} from 'react-dom/client';
 import TraditionalGames from './src/mini-games/traditional-games/TraditionalGames';import {audioService} from './src/services/audioService';
 import {traditionalGuideStories,traditionalGuideSpoken} from './src/mini-games/traditional-games/guideContent';import {TABLE_GAMES} from './src/mini-games/traditional-games/catalog';
 import {DOMINO_GAMES} from './src/mini-games/traditional-games/model';
 const u=new URLSearchParams(location.search);audioService.playBGM=async()=>{};(window as any).guideData=traditionalGuideStories;(window as any).guideTitles=TABLE_GAMES;(window as any).guideDominoes=DOMINO_GAMES;
 (window as any).guideVoice=(n:number)=>audioService.setVoiceVolume(n);
 (window as any).guideSpoken=traditionalGuideSpoken;audioService.setVoiceVolume(u.has('voice')?1:0);
 createRoot(document.getElementById('root')!).render(<TraditionalGames languageMode={(u.get('lang')||'ENGLISH') as any} onBack={()=>{}}/>);`);
 server=await createServer({configFile:false,cacheDir:'.vite/tt-guide-'+id,optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','lucide-react']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'traditional-guide-proof',configureServer(s){s.middlewares.use('/__traditional-guide',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/__traditional-guide','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}#root{height:100dvh;position:relative}</style><div id="root"></div><script type="module" src="/'+fixture+'"></script>'));});}}],logLevel:'error'});
 await server.listen();const url='http://127.0.0.1:'+server.httpServer.address().port+'/__traditional-guide';
 browser=process.env.TRADITIONAL_BROWSER==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 if(proof)await fs.mkdir(proof,{recursive:true});
 const dimensions=[[1280,800],[390,844],[844,390],[320,568],[568,320]];
 async function pageFor(lang='ENGLISH',motion='reduce',voice=false){
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,reducedMotion:motion});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Page error',e.stack||e.message);});page.on('requestfailed',r=>{if(r.url().endsWith('.tsx')||r.url().endsWith('.ts'))console.error('Failed source',r.url(),r.failure());});
  await page.addInitScript(()=>{
   const W=window.Worker,voices=[],samples=[],starts=[],ends=[],active=new Set();
   window.guideProof={voices,samples,starts,ends,overlap:0,device:0};
   class TrackedWorker extends W{
    constructor(resource,options){super(resource,options);this.guideWorker=String(resource).includes('kotoba-chibi/worker.js');if(this.guideWorker)this.addEventListener('message',e=>{const d=e.data;if(d?.audio?.length){let max=0;for(let i=0;i<d.audio.length;i+=17)max=Math.max(max,Math.abs(d.audio[i]));samples.push({length:d.audio.length,sampleRate:d.sampleRate,max});}});}
    postMessage(data,...rest){if(this.guideWorker)voices.push({voice:data.voice,speed:data.speed,text:data.text,context:data.context,scope:data.accentScope});return super.postMessage(data,...rest);}
   }
   window.Worker=TrackedWorker;
   const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
   AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer&&samples.some(s=>s.length===this.buffer.length)){starts.push({length:this.buffer.length,rate:this.playbackRate.value,at:performance.now()});this.__ttVoice=true;if(active.size)window.guideProof.overlap++;active.add(this);this.addEventListener('ended',()=>{active.delete(this);ends.push({natural:true});},{once:true});}return start.apply(this,args);};
   AudioBufferSourceNode.prototype.stop=function(...args){if(this.__ttVoice){active.delete(this);ends.push({stopped:true});}return stop.apply(this,args);};
   if(window.speechSynthesis){const original=window.speechSynthesis.speak.bind(window.speechSynthesis);window.speechSynthesis.speak=u=>{window.guideProof.device++;return original(u);};}
  });
  await page.goto(url+'?lang='+lang+(voice?'&voice=1':''));
  await page.locator('.tt-title-menu button').first().click();
  await page.locator('.tt-families').waitFor();
  return {page,errors};
 }
 async function select(p,game,index){
  const table=await p.evaluate(()=>({ids:window.guideDominoes,titles:window.guideTitles}));
  if(table.ids.includes(game)){await p.locator('[data-table-family="domino"]').click();await p.locator('.tt-variants').getByRole('button',{name:table.titles[game].title[index]??table.titles[game].title[0],exact:true}).click();}
  else await p.locator('[data-table-family="'+game+'"]').click();
  await p.locator('[data-traditional-guide-open]').click();
  const d=p.locator('dialog.tt-guide-dialog[open]');await d.waitFor();assert.equal(await d.getAttribute('data-guide-game'),game);
  await d.locator('.cc-tutorial-figure img').first().evaluate(x=>x.decode());await d.locator('.cc-tutorial-figure img').last().evaluate(x=>x.decode());
  return d;
 }
 async function close(d){const p=d.page();await d.locator('[data-guide-close]').click();await d.waitFor({state:'detached'});await p.waitForFunction(()=>document.activeElement?.hasAttribute('data-traditional-guide-open'));}
 async function geometry(p,d,w,h){
  await p.setViewportSize({width:w,height:h});
  const g=await d.evaluate(node=>{
   const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};
   const q=s=>rect(node.querySelector(s)),rows=node.querySelector('.tt-guide-rows');
   const controls=[...node.querySelectorAll('header button,footer button')].map(rect);
   return {table:q('.cc-tutorial-table'),dialogue:q('.cc-tutorial-dialogue'),hosts:[q('.cc-tutorial-host-left'),q('.cc-tutorial-host-right')],controls,overflow:node.scrollWidth-node.clientWidth,rowsVertical:rows.scrollHeight-rows.clientHeight,rowsWidth:rows.scrollWidth-rows.clientWidth,step:node.dataset.guideStep,game:node.dataset.guideGame,figures:[...node.querySelectorAll('.cc-tutorial-figure img')].map(x=>[x.naturalWidth,x.naturalHeight])};
  });
  assert(g.overflow<=2&&g.rowsWidth<=3&&g.rowsVertical<=3,'diagram clipping '+JSON.stringify({w,h,g}));
  assert(g.figures.every(x=>x[0]===1024&&x[1]===1024),'missing authentic host portrait');
  for(const r of [g.table,g.dialogue,...g.hosts,...g.controls])assert(r.x>=-2&&r.y>=-2&&r.x+r.w<=w+2&&r.y+r.h<=h+2&&r.w>=24&&r.h>=24,JSON.stringify({w,h,g,r}));
  for(const c of g.controls)assert(c.w>=43&&c.h>=43,JSON.stringify(c));
  const overlap=(a,b)=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>2&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>2;
  assert(!overlap(g.table,g.dialogue));for(const host of g.hosts)assert(!overlap(host,g.table)&&!overlap(host,g.dialogue));
 }
 async function scene(d,game,step,story,index){
  const quiz=step===story.steps.length,view=d.locator('[data-guide-diagram]');
  assert.equal(await d.getAttribute('data-guide-step'),quiz?'quiz':String(step));
  assert.equal(await view.getAttribute('data-guide-diagram'),game+'/'+step);
  assert.deepEqual(await view.locator('[data-guide-row]').evaluateAll(rs=>rs.map(r=>[r.querySelector('.cc-tutorial-visual-label').textContent,[...r.querySelectorAll('[data-guide-token]')].map(x=>x.dataset.guideToken)])),(quiz?story.quiz.rows:story.steps[step].rows).map(r=>[r.label[index],r.tokens]));
  if(!quiz){const line=await d.page().evaluate(([g,s])=>window.guideSpoken(g,s,null).line,[game,step]);assert.equal(await d.locator('[data-guide-line]').innerText(),line[index]);}
  if(await view.getAttribute('data-guide-motion')==='reduced'){assert.equal(await view.locator('[data-motion-reveal=waiting]').count(),0);assert.equal(await view.locator('[data-guide-motion-control]').count(),0);}
 }
 if(process.env.GUIDE_ONLY_VOICE!=='1'){
  const languages=process.env.GUIDE_LANGUAGE?[process.env.GUIDE_LANGUAGE]:['ENGLISH','JAPANESE','HIRAGANA'];
  for(const lang of languages){
   const {page:p,errors}=await pageFor(lang),index=lang==='ENGLISH'?1:lang==='HIRAGANA'?2:0;
   const stories=await p.evaluate(()=>window.guideData);
   const games=process.env.GUIDE_GAME?[process.env.GUIDE_GAME]:Object.keys(stories);
   for(const game of games){
    const story=stories[game],d=await select(p,game,index);
    const saved=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!=='learning-rogue:card-club-tutorial:voice:v1')));
    for(let s=0;s<=story.steps.length;s++){
     if(s){await d.locator('[data-guide-next]').click();}
     await scene(d,game,s,story,index);
     for(const [w,h] of dimensions)await geometry(p,d,w,h);
     if(proof&&['competitive','goita','crokinole','shanghai','skyscraper','bingo'].includes(game)&&s===3){await p.setViewportSize({width:390,height:844});await d.screenshot({path:proof+'/'+game+'-'+lang+'-portrait.png'});await p.setViewportSize({width:844,height:390});await d.screenshot({path:proof+'/'+game+'-'+lang+'-landscape.png'});}
    }
    const wrong=(story.quiz.correct+1)%3;
    await d.locator('[data-guide-answer="'+wrong+'"]').click();await d.locator('[data-guide-correct=false]').waitFor();
    await d.locator('[data-guide-answer="'+story.quiz.correct+'"]').click();await d.locator('[data-guide-correct=true]').waitFor();
    await d.locator('summary').click();assert.equal(await d.locator('a').count(),story.sources.length);
    await d.locator('[data-guide-repeat]').click();await scene(d,game,0,story,index);
    await d.locator('[data-guide-next]').click();await d.locator('[data-guide-prev]').click();await scene(d,game,0,story,index);
    assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!=='learning-rogue:card-club-tutorial:voice:v1'))),saved,'guide changes no saved game/profile data');
    await close(d);console.log('PASS 6 real '+game+' '+lang+' diagrams × five sizes, quiz wrong/correct, repeat, previous, focus and no save changes');
   }
   assert.deepEqual(errors,[]);await p.close();
  }
  const {page:p,errors}=await pageFor('ENGLISH','no-preference');
  const d=await select(p,'goita',1),diagram=d.locator('[data-guide-diagram]');await d.locator('[data-guide-next]').click();await d.locator('[data-guide-next]').click();
  assert(await diagram.locator('[data-motion-reveal=waiting]').count()>0);
  await diagram.locator('[data-guide-motion-control]').click();
  assert.equal(await diagram.getAttribute('data-guide-motion'),'complete');assert.equal(await diagram.locator('[data-motion-reveal=waiting]').count(),0);
  await diagram.locator('[data-guide-motion-control]').click();assert(await diagram.locator('[data-motion-reveal=waiting]').count()>0);
  await d.locator('[data-guide-prev]').click();await d.locator('[data-guide-next]').click();assert.equal(await d.getAttribute('data-guide-step'),'2');
  await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>document.querySelector('[data-guide-diagram]')?.dataset.guideMotion==='reduced');
  assert.equal(await diagram.locator('[data-motion-reveal=waiting]').count(),0);assert.equal(await diagram.locator('[data-guide-motion-control]').count(),0);
  await p.keyboard.press('Escape');await d.waitFor({state:'detached'});
  const next=await select(p,'goita',1);for(let s=0;s<5;s++)await next.locator('[data-guide-next]').click();
  await next.locator('[data-guide-next]').click();await p.locator('.tt-tutorial .tt-lesson').waitFor();assert.equal(await p.locator('dialog.tt-guide-dialog').count(),0);
  await p.locator('.tt-tutorial .tt-nav button').click();await p.locator('[data-traditional-guide-open]').waitFor();
  assert.equal(await p.getByRole('button',{name:'Tutorial',exact:true}).count(),1);assert.deepEqual(errors,[]);await p.close();console.log('PASS dynamic real stages, skip/replay, reduced motion, Escape and original practice entry');
 }
 if(process.env.GUIDE_SKIP_VOICE!=='1'){
  const {page:p,errors}=await pageFor('JAPANESE','reduce',true);
  const hosts=new Set(),profiles=new Set();
  for(const game of ['competitive','cyprus','chicken','mexican','five-up']){
   const d=await select(p,game,0);
   for(let i=0;i<2;i++){
    const before=await p.evaluate(()=>window.guideProof.starts.length);
    // The first render may have started while decoding portraits, so compare the requested full context.
    const expected=await p.evaluate(([g,s])=>window.guideSpoken(g,s,null).line,[game,i]);
    await p.waitForFunction(e=>window.guideProof.voices.at(-1)?.context===e&&window.guideProof.starts.length>0,expected[0],{timeout:20000});
    await p.waitForFunction(()=>document.querySelector('[data-guide-voice-state]')?.dataset.guideVoiceState==='speaking',{}, {timeout:20000});
    const r=await p.evaluate(()=>({request:window.guideProof.voices.at(-1),sample:window.guideProof.samples.at(-1),play:window.guideProof.starts.at(-1),device:window.guideProof.device}));
    assert.equal(r.request.scope,'traditional-table-guide');assert.equal(r.request.text,expected[2]);assert.equal(r.request.context,expected[0]);assert(r.sample.length>100&&r.sample.sampleRate===24000&&r.sample.max>.001&&r.device===0);assert(['mio','yamato'].includes(r.request.voice));
    hosts.add(await d.locator('[data-guide-speaker]').getAttribute('data-guide-speaker'));profiles.add(JSON.stringify([r.request.voice,r.request.speed,r.play.rate]));
    if(i===0)await d.locator('[data-guide-next]').click();
   }
   if(game==='competitive'){
    const last=await p.evaluate(()=>window.guideProof.starts.length);
    await p.evaluate(()=>window.guideVoice(0));await p.waitForFunction(()=>document.querySelector('[data-guide-voice-state]')?.dataset.guideVoiceState==='muted');await d.locator('[data-guide-replay]').click();await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>window.guideProof.starts.length),last);
    await p.evaluate(()=>window.guideVoice(1));await d.locator('[data-guide-replay]').click();await p.waitForFunction(n=>window.guideProof.starts.length>n,last,{timeout:20000});await d.locator('[data-guide-voice]').click();await p.waitForFunction(()=>document.querySelector('[data-guide-voice-state]')?.dataset.guideVoiceState==='muted');await d.locator('[data-guide-voice]').click();
   }
   await close(d);
  }
  assert.equal(hosts.size,10);assert.equal(profiles.size,10);assert.equal(await p.evaluate(()=>window.guideProof.overlap),0);assert(await p.evaluate(()=>window.guideProof.ends.some(x=>x.stopped)));
  await p.route('**/kotoba-chibi/worker.js',r=>r.abort());const unavailable=await select(p,'goita',0);await p.waitForFunction(()=>document.querySelector('[data-guide-voice-state]')?.dataset.guideVoiceState==='unavailable',{}, {timeout:20000});assert(await unavailable.locator('[data-guide-line]').innerText());await close(unavailable);
  assert(errors.every(e=>/network|worker|load/i.test(e)),JSON.stringify(errors));await p.close();console.log('PASS 10 actual scoped Chibi host profiles, nonzero 24k PCM, mute/replay/exit and missing-worker text fallback');
 }
}finally{if(browser)await browser.close();if(server)await server.close();await fs.rm(fixture,{force:true});}
