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
    .replace('  const game = active ?', `  (window as any).__seekLicensed=(key:string)=>{ const boot=stageRef.current; if((boot.tag!=='ready'&&boot.tag!=='play')||boot.run.mode.kind!=='rush')throw Error('Start normal Mix Rush before seeking.'); const picks=[1,3,5] as const; const seed=Array.from({length:500},(_,i)=>i).find(x=>picks.some(slot=>rushSpecial(x,0,slot).key===key)); if(seed===undefined)throw Error('No real scheduled Pocket trial'); const t=performance.now();let session=start({kind:'rush'},t,seed);for(let round=1;round<8;round++){ if(session.tag!=='ready')throw Error('Expected a real ready round');if(session.round.entry.key===key){show(session);return;}session=step({...session,tag:'feedback',outcome:'clear',since:t-2000},t); }throw Error('Real scheduled Pocket trial was not reached'); };\n  const game = active ?`);
  },configureServer(server){server.middlewares.use('/hopper-pilot',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/hopper-pilot','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/'+fixture+'"></script></html>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/hopper-pilot';
 const modes=[
  {key:'gym/pocket-breakout-v',chapter:/07/,shell:'.bv-pilot',direction:'上',phase:'[data-bv-phase="active"]',controls:2},
  {key:'lab/pocket-hollow-seeker',chapter:/06/,shell:'.pocket-hollow',direction:'右',phase:'[data-hollow-phase="1"]',controls:2},
 ];
 for(const [width,height] of [[568,320],[390,844],[844,390]])for(const mode of modes){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
  const err=[];p.on('pageerror',e=>err.push(e.message));p.setDefaultTimeout(16000);
  const entry=p.locator('[data-asr-library-entry="'+mode.key+'"]');
  const library=async()=>{
   await p.getByRole('button',{name:'お題図鑑'}).tap();
   await p.getByRole('button',{name:mode.chapter}).tap();
  };
  await p.goto(url);await library();assert(await entry.isDisabled());
  await p.getByRole('button',{name:/タイトルへ/}).tap();
  await p.getByRole('button',{name:/ミックスラッシュ/}).tap();
  await p.evaluate(k=>window.__seekLicensed(k),mode.key);
  let device=p.locator(mode.shell).locator('[data-pocket-native]');
  await device.waitFor();await p.locator(mode.phase).waitFor();
  await p.waitForFunction(k=>JSON.parse(localStorage.getItem('learning-rogue:licensed-pocket-wave:v1')||'{}').entries?.[k],mode.key);
  for(const b of await device.getByRole('button').all()) if(await b.isEnabled()) assert(await b.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),mode.key+' '+width+'x'+height+' '+await b.getAttribute('aria-label'));
  assert.equal(await device.locator('button:not(:disabled)').count(),mode.controls);
  const lcd=await device.locator('.arduboy-display').boundingBox();
  const housing=await device.locator('.arduboy-console').boundingBox();
  assert(lcd&&housing);
  if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<=1.5,mode.key+' '+width+' LCD center');
  else assert(housing.width>=width-56,mode.key+' portrait fit');
  for(const lab of ['A','B']){
   const b=device.locator('.arduboy-ab button').filter({hasText:new RegExp('^'+lab+'
  const d=await device.getByRole('button',{name:mode.direction,exact:true}).boundingBox();
  assert(d);const cdp=await p.context().newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:d.x+d.width/2,y:d.y+d.height/2}]});
  if(mode.key.includes('hollow'))await p.waitForFunction(()=>Number(document.querySelector('[data-hollow-score]')?.getAttribute('data-hollow-score'))>=12);
  else await p.waitForTimeout(200);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.screenshot({path:join(output,'rush-'+mode.key.split('/')[1]+'-'+width+'x'+height+'.png')});
  await p.locator('.asr-verdict[data-outcome="clear"]').waitFor();
  await p.reload();await library();assert.equal(await entry.isDisabled(),false);await entry.tap();
  const other=mode===modes[0]?modes[1]:modes[0];
  assert.equal(await p.evaluate(k=>Boolean(JSON.parse(localStorage.getItem('learning-rogue:licensed-pocket-wave:v1')||'{}').entries?.[k]),other.key),false);
  device=p.locator(mode.shell).locator('[data-pocket-native]');await device.waitFor();
  assert((await p.getByRole('link',{name:/MIT/}).count())>=1,'attributed standalone source');
  assert.equal(await p.locator('[data-licensed-embedded]').count(),0);
  if(mode.key.includes('breakout')){
   await device.locator('[data-bv-start]').tap();await p.locator(mode.phase).waitFor();
  }else await p.locator(mode.phase).waitFor();
  await p.screenshot({path:join(output,'library-'+mode.key.split('/')[1]+'-'+width+'x'+height+'.png')});
  await p.getByRole('button',{name:/^(戻る|もどる)$/}).tap();await entry.waitFor();
  assert.equal(await entry.isDisabled(),false);
  assert.deepEqual(err,[]);await p.close();
 }
 // Pressure and all-lives loss must also be driven by their own native engines, not the Rush timeout.
 for (const mode of modes) {
  const p=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(18000);await p.goto(url);await p.getByRole('button',{name:/ミックスラッシュ/}).tap();
  await p.evaluate(k=>window.__seekLicensed(k),mode.key);await p.locator(mode.phase).waitFor();
  if(mode===modes[1])await p.keyboard.down('ArrowRight');
  await p.locator('.asr-verdict[data-outcome="mistake"]').waitFor();
  if(mode===modes[1])await p.keyboard.up('ArrowRight');
  assert(await p.evaluate(k=>JSON.parse(localStorage.getItem('learning-rogue:licensed-pocket-wave:v1')||'{}').entries?.[k]?.best===0,mode.key),'a genuine miss still unlocks');
  await p.close();
 }
 console.log('PASS both actual native short wins and full-game entry/exit after persistent unlock, via touch on three viewports.');
} finally {
 await browser?.close();await vite?.close();
 if(wroteFixture)await rm(fixture,{force:true});
}
)});
   const x=await b.boundingBox();assert(x&&x.width>=44&&x.height>=44,mode.key+' '+lab+' visible');
  }
  const d=await device.getByRole('button',{name:mode.direction,exact:true}).boundingBox();
  assert(d);const cdp=await p.context().newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:d.x+d.width/2,y:d.y+d.height/2}]});
  if(mode.key.includes('hollow'))await p.waitForFunction(()=>Number(document.querySelector('[data-hollow-score]')?.getAttribute('data-hollow-score'))>=12);
  else await p.waitForTimeout(200);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.screenshot({path:join(output,'rush-'+mode.key.split('/')[1]+'-'+width+'x'+height+'.png')});
  await p.locator('.asr-verdict[data-outcome="clear"]').waitFor();
  await p.reload();await library();assert.equal(await entry.isDisabled(),false);await entry.tap();
  const other=mode===modes[0]?modes[1]:modes[0];
  assert.equal(await p.evaluate(k=>Boolean(JSON.parse(localStorage.getItem('learning-rogue:licensed-pocket-wave:v1')||'{}').entries?.[k]),other.key),false);
  device=p.locator(mode.shell).locator('[data-pocket-native]');await device.waitFor();
  assert.equal(await p.locator('[data-licensed-embedded]').count(),0);
  if(mode.key.includes('breakout')){
   await device.locator('[data-bv-start]').tap();await p.locator(mode.phase).waitFor();
  }else await p.locator(mode.phase).waitFor();
  await p.screenshot({path:join(output,'library-'+mode.key.split('/')[1]+'-'+width+'x'+height+'.png')});
  await p.getByRole('button',{name:/^(戻る|もどる)$/}).tap();await entry.waitFor();
  assert.equal(await entry.isDisabled(),false);
  assert.deepEqual(err,[]);await p.close();
 }
 // Pressure and all-lives loss must also be driven by their own native engines, not the Rush timeout.
 for (const mode of modes) {
  const p=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(18000);await p.goto(url);await p.getByRole('button',{name:/ミックスラッシュ/}).tap();
  await p.evaluate(k=>window.__seekLicensed(k),mode.key);await p.locator(mode.phase).waitFor();
  if(mode===modes[1])await p.keyboard.down('ArrowRight');
  await p.locator('.asr-verdict[data-outcome="mistake"]').waitFor();
  if(mode===modes[1])await p.keyboard.up('ArrowRight');
  assert(await p.evaluate(k=>JSON.parse(localStorage.getItem('learning-rogue:licensed-pocket-wave:v1')||'{}').entries?.[k]?.best===0,mode.key),'a genuine miss still unlocks');
  await p.close();
 }
 console.log('PASS both actual native short wins and full-game entry/exit after persistent unlock, via touch on three viewports.');
} finally {
 await browser?.close();await vite?.close();
 if(wroteFixture)await rm(fixture,{force:true});
}
