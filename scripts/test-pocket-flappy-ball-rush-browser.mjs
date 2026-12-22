import assert from 'node:assert/strict';
import {writeFile,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT??'tmp/hopper-pilot-proof';

await mkdir(output,{recursive:true});
let wroteFixture=false,vite,browser;
const fixture='.hopper-pilot-proof-'+process.pid+'.tsx';
try {
 await writeFile(fixture,`import React from 'react';
 import {createRoot} from 'react-dom/client';
 import Rush from './src/mini-games/after-school-rush/AfterSchoolRush';
 createRoot(document.getElementById('root')).render(<Rush onBack={()=>{document.body.dataset.back='yes';}}/>);`,{flag:'wx'});
 wroteFixture=true;
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:join(output,'vite-cache'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'hopper-fixture',enforce:'pre',transform(code,id){
   if(!id.endsWith('/after-school-rush/AfterSchoolRush.tsx'))return;
   return code.replace("import { rushCategory } from './rushRotation';","import { rushCategory,rushSpecial } from './rushRotation';")
    .replace('  const game = active ?', `  (window as any).__seekLicensed=(key:string)=>{ const boot=stageRef.current; if((boot.tag!=='ready'&&boot.tag!=='play')||boot.run.mode.kind!=='rush')throw Error('Start normal Mix Rush before seeking.'); const picks=[1,3,5] as const; const seed=Array.from({length:500},(_,i)=>Math.imul(i,2654435761)>>>0).find(x=>picks.some(slot=>rushSpecial(x,0,slot).key===key)); if(seed===undefined)throw Error('No real scheduled Pocket trial'); const t=performance.now();let session=start({kind:'rush'},t,seed);for(let round=1;round<8;round++){ if(session.tag!=='ready')throw Error('Expected a real ready round');if(session.round.entry.key===key){show(session);return;}session=step({...session,tag:'feedback',outcome:'clear',since:t-2000},t); }throw Error('Real scheduled Pocket trial was not reached'); };\n  const game = active ?`);
  },configureServer(server){server.middlewares.use('/hopper-pilot',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/hopper-pilot','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/'+fixture+'"></script></html>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/hopper-pilot';
 const key='roof/pocket-flappy-ball', store='learning-rogue:licensed-pocket-wave:v1';
 for(const [width,height] of [[390,844],[568,320],[844,390]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   page.setDefaultTimeout(14000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const touch=await page.context().newCDPSession(page);
   await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
   await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
   const tap=async locus=>{
    await locus.waitFor({state:'visible'});
    await locus.evaluate(e=>e.scrollIntoView({block:'nearest',inline:'nearest'}));
    const r=await locus.boundingBox();assert(r);
    const point={x:r.x+r.width/2,y:r.y+r.height/2};
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   };
   const host=page.locator('.fb-pilot'),card=page.locator('[data-asr-library-entry="'+key+'"]');
   const library=async()=>{await tap(page.getByRole('button',{name:'お題図鑑',exact:true}));await tap(page.getByRole('button',{name:/09/}));};
   const active=async()=>host.getAttribute('data-fb');
   const frame=async()=>Number(await host.getAttribute('data-fb-frame'));
   const advance=async n=>{for(let i=0;i<260&&await frame()<n&&['ready','active'].includes(await active());i++)await page.clock.runFor(16);};
   const known=()=>page.evaluate(([store,key])=>JSON.parse(localStorage.getItem(store)||'{}').entries?.[key]??null,[store,key]);
   await page.goto(url);await library();assert.equal(await card.count(),0,'undiscovered title must remain anonymous');
  assert(await page.locator('[data-asr-locked="true"]:disabled .asr-locked-thumb').count()>0);
   await tap(page.getByRole('button',{name:/タイトルへ/}));
   await tap(page.getByRole('button',{name:/ミックスラッシュ/}));await page.evaluate(k=>window.__seekLicensed(k),key);
   for(let i=0;i<220&&!await host.count();i++)await page.clock.runFor(16);
   await host.locator('[data-fb-message="ready"]').waitFor();
   assert.equal(await frame(),0,'deterministic real source challenge starts from the initial ready frame');
   assert.equal(await known(),null,'loading, READY and time at the start do not unlock the game');
   const hw=host.locator('.arduboy-console'), lcd=await hw.locator('.arduboy-display').boundingBox();assert(lcd);
   if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<=1);
   for(const b of await hw.locator('.arduboy-ab button').all())assert(await b.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
   const a=host.locator('[data-fb-button="16"]');
   for(const at of [0,23,41,59,77]){
    await advance(at);assert.equal(await active(),at?'active':'ready');
    if(at===41){
      await tap(page.getByRole('button',{name:'一時停止',exact:true}));
      const frozen=await frame();await page.clock.runFor(550);assert.equal(await frame(),frozen);
      await tap(page.locator('[data-asr-resume]'));
    }
    if(at===77)await page.screenshot({path:join(output,'flappy-rush-'+width+'x'+height+'.png')});
    await tap(a);
   }
   await advance(87);
   assert.equal(await active(),'complete');assert.equal(await host.locator('[data-fb-score]').innerText(),'1');
   await page.locator('.asr-verdict[data-outcome="clear"]').waitFor();
   assert.deepEqual(await known(),{best:0},'trial discovers; scores only persist from the whole game');
   await page.reload();await library();assert.equal(await card.isDisabled(),false);await tap(card);
   await host.locator('[data-fb-message="ready"]').waitFor();assert.equal(await host.getAttribute('data-fb-embedded'),null);
   assert.equal(await host.getByRole('link',{name:'BSD-3-Clause'}).count(),1);
   await tap(host.locator('[data-fb-button="32"]'));await advance(1);assert.equal(await active(),'active');
   await page.screenshot({path:join(output,'flappy-full-'+width+'x'+height+'.png')});
   await page.clock.runFor(4500);assert.equal(await active(),'over','real full mode collision without repeated flaps');
   await tap(host.locator('[data-fb-button="32"]'));await page.clock.runFor(200);assert.equal(await active(),'ready');
   await tap(page.getByRole('button',{name:'もどる',exact:true}));await card.waitFor();
   assert.deepEqual(errors,[]);await touch.detach();await page.close();
 }
 // In a fresh room allow the native READY animation to tick before starting and dying.
 const miss=await browser.newPage({viewport:{width:568,height:320}});miss.setDefaultTimeout(14000);
 await miss.clock.install({time:new Date('2026-12-01T00:00:00Z')});
 await miss.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
 await miss.goto(url);await miss.getByRole('button',{name:/ミックスラッシュ/}).evaluate(e=>e.click());
 await miss.evaluate(k=>window.__seekLicensed(k),key);
 for(let i=0;i<220&&!await miss.locator('.fb-pilot').count();i++)await miss.clock.runFor(16);
 await miss.locator('[data-fb-message="ready"]').waitFor();await miss.clock.runFor(500);
 const saved=()=>miss.evaluate(([store,key])=>JSON.parse(localStorage.getItem(store)||'{}').entries?.[key]??null,[store,key]);
 assert.equal(await saved(),null);
 await miss.keyboard.press('z');
 for(let i=0;i<24&&await miss.locator('.fb-pilot').getAttribute('data-fb')!=='active';i++)await miss.clock.runFor(16);
 assert.equal(await miss.locator('.fb-pilot').getAttribute('data-fb'),'active','keyboard input enters live native flight');
 assert.deepEqual(await saved(),{best:0},'encounter locked to actual active flight');
 const verdict=miss.locator('.asr-verdict[data-outcome="mistake"]');
 for(let i=0;i<170&&!await verdict.count();i++)await miss.clock.runFor(16);
 await verdict.waitFor();assert.deepEqual(await saved(),{best:0});
 await miss.close();
 console.log('PASS three orientations, true native gate, paused timing, no idle discovery, persistent encyclopedia, B flight, collision/retry and BSD credit.');
} finally {
 await browser?.close();await vite?.close();
 if(wroteFixture)await rm(fixture,{force:true});
}
