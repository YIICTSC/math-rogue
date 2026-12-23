import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {lotKeys,lotMasks,lotThumbInput,lotFullFirstWin,lotShortWin,lotShortLose,lotSave,lotMute} from './fixtures/art-supply-lot-rush-driver.mjs';
const base='/math-rogue/';
const bundled=await build({write:false,bundle:true,format:'esm',platform:'browser',outfile:'lot-proof.js',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},
 stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
 import {useEffect,useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {ArtSupplyLot} from './src/mini-games/after-school-rush/pocket/art-supply-lot/ArtSupplyLot';
 import {artSupplyLotMissingKana} from './src/mini-games/after-school-rush/pocket/art-supply-lot/lotDraw';
 import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
 const q=new URLSearchParams(location.search),v={seen:0,painted:[],ends:[],points:[],volume:.6,voices:0,closed:0};
 window.bench=v;v.missingKana=artSupplyLotMissingKana;
 const scope=new PocketNativeAudio(()=>({bgm:0,sfx:v.volume}));
 scope.setAudible(true);
 const o=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){v.voices++;return o.apply(this,a);};
  const close=AudioContext.prototype.close;AudioContext.prototype.close=function(...a){v.closed++;return close.apply(this,a);};
 function App(){
  const [settings,set]=useState({lang:q.has('en')?'ENGLISH':'HIRAGANA',end:false,open:true});
  window.setBench=e=>set(x=>({...x,...e}));
  window.setVolume=n=>{v.volume=n;scope.refresh();};
  useEffect(()=>{scope.setAudible(settings.open&&!settings.end);},[settings.end,settings.open]);
  const trial=q.has('trial');
  if(!settings.open)return <button id="reopen" onClick={()=>set(s=>({...s,open:true}))}>Library / reopen</button>;
  return <div data-asr-full-player><PocketNativeAudioContext.Provider value={scope}>
   <ArtSupplyLot embedded={trial} languageMode={settings.lang} palette={q.has('mono')?'original':'pocket'}
    hostOwnsDeadline={q.has('host')} hostTimedOut={settings.end} untimedTrial={q.has('untimed')}
    onBack={()=>set(s=>({...s,open:false}))} onTrialEnd={trial?x=>v.ends.push(x):undefined} onPlayable={()=>{v.seen++;v.painted.push(document.querySelector('canvas')?.getContext('2d')?.getImageData(0,0,1,1).data[3]);}} onScore={n=>v.points.push(n)} getSfxLevel={()=>v.volume}/>
  </PocketNativeAudioContext.Provider></div>;
 }
 createRoot(document.getElementById('app')).render(<App/>);
 `},
});
const wasm=await readFile('public/arcade/art-supply-lot/core.wasm');
const responses=new Map(bundled.outputFiles.map(f=>[base+f.path.split('/').at(-1),{b:f.contents,m:f.path.endsWith('.css')?'text/css':'text/javascript'}]));
responses.set(base+'arcade/art-supply-lot/core.wasm',{b:wasm,m:'application/wasm'});
for(const file of ['SOURCE.txt','COPYING.txt','BUILD.txt'])responses.set(base+'arcade/art-supply-lot/'+file,{b:await readFile('public/arcade/art-supply-lot/'+file),m:'text/plain; charset=utf-8'});
responses.set(base,{m:'text/html; charset=utf-8',b:'<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="lot-proof.css"><style>body{margin:0;background:#22283a;color:white}#app{min-height:100dvh;display:grid;align-content:center}button{color:inherit}</style></head><body><div id="app"></div><script type="module" src="lot-proof.js"></script></body></html>'});
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const f=responses.get(path);if(!f){res.statusCode=404;return res.end();}
 res.setHeader('Content-Type',f.m);res.end(f.b);
});
await new Promise(r=>server.listen(Number(process.env.LOT_PORT)||0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+base;
const engine=process.env.LOT_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.LOT_PROOF;
const sha256=b=>createHash('sha256').update(b).digest('hex');
const thumbFile='public/sprites/after-school-rush/gameplay-thumbs/lab--pocket-art-supply-lot.webp';
const pixelHash=async file=>sha256(await sharp(file).ensureAlpha().raw().toBuffer());
let browser;
try{
 if(process.env.LOT_SMOKE==='1'){
  for(const key of [base,base+'lot-proof.js',base+'lot-proof.css',base+'arcade/art-supply-lot/core.wasm']){
   const response=await fetch(url.slice(0,-base.length)+key);assert.equal(response.status,200);
   console.log(key,response.headers.get('content-type'),(await response.arrayBuffer()).byteLength);
  }
  process.exitCode=0;
 }else{
  browser=await (engine==='webkit'?webkit.launch({executablePath:process.env.LOT_WEBKIT_PATH}):chromium.launch({executablePath:process.env.CHROMIUM_PATH}));
  if(proof)await mkdir(proof,{recursive:true});
  async function open(w,h,args,touch=false){
   const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const date=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:date});await page.clock.pauseAt(new Date(+date+1000));
   const r=page.locator('.art-supply-lot'),get=k=>r.getAttribute('data-lot-'+k),go=async()=>{
    await page.goto(url+args,{waitUntil:'domcontentloaded'});await r.waitFor();
    for(let i=0;i<30&&!await get('scene');i++)await page.clock.runFor(49);
    assert.ok(await get('scene'));
   };
   await go();
   async function want(k,value){
    for(let i=0;i<45;i++){if(await get(k)===String(value))return;await page.clock.runFor(40);}
    assert.equal(await get(k),String(value),engine+' '+w+'×'+h+' observed '+k+' after completed input');
   }
   async function type(seq){for(const k of seq){
    if(touch){const elem=r.locator('[data-lot-control="'+lotMasks[k]+'"]');await elem.scrollIntoViewIfNeeded();
     const b=await elem.boundingBox();assert.ok(b);await elem.tap();}
    else {await r.focus();await page.keyboard.press(lotKeys[lotMasks[k]]);}
    await page.clock.runFor(85);
   }}
   return {page,r,get,want,type,go,ends:()=>page.evaluate(()=>window.bench.ends),finish:async()=>{assert.deepEqual(errors,[]);await page.close();}};
  }
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1363,936]]){
   const run=await open(w,h,'?trial&untimed',w<1000),canvas=run.r.locator('canvas'),dim=await canvas.boundingBox();
   assert.ok(dim&&Math.abs(dim.width/dim.height-2)<.05&&dim.width<=w&&dim.x>=0);
   for(const el of await run.r.locator('[data-lot-control]').all()){
    const size=await el.boundingBox();assert.ok(size&&size.width>=44&&size.height>=44);
    assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'each cabinet control is actually hit-testable');
   }
   assert.deepEqual(await run.page.evaluate(()=>window.bench.missingKana),[],'owned LCD glyphs cover each Japanese title, material, and result character');
   assert.deepEqual(await run.page.evaluate(()=>window.bench.painted),[255],'one loaded and already visible LCD triggers readiness');
   assert.deepEqual(await run.ends(),[],'ready is not a verdict');
   assert.deepEqual(await canvas.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,1,1).data)),[21,41,45,255],'pocket option is in color');
   await run.type(lotThumbInput);await run.want('units','4,6,3');
   if(w===844){
    const img=Buffer.from((await canvas.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
    const packed=await sharp(img).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
    const meta=await sharp(packed).metadata();assert.equal(meta.width,256);assert.equal(meta.height,128);
    if(process.env.LOT_VERIFY_THUMB==='1'){
     const existing=await readFile(thumbFile);
     assert.equal(await pixelHash(existing),await pixelHash(packed),'shipped WebP equals actual browser LCD pixels');
     if(process.env.LOT_VERIFY_THUMB_BYTES==='1')assert.deepEqual(existing,packed,'lossless WebP bytes');
    }
    console.log(engine+' browser LCD pixels '+await pixelHash(packed)+'; WebP '+sha256(packed));
    if(proof){
     await writeFile(resolve(proof,'lab--pocket-art-supply-lot.webp'),packed);
     await run.page.screenshot({path:resolve(proof,'art-supply-lot-844x390.png')});
    }
   }
   if(proof&&w===320)await run.page.screenshot({path:resolve(proof,'art-supply-lot-320x568.png')});
   await run.type('LADA');await run.want('phase',1);assert.deepEqual(await run.ends(),[true]);
   assert.equal(await run.get('units'),'4,6,4');
   assert.equal(await run.page.evaluate(k=>localStorage.getItem(k),lotSave),null,'trial cannot write full campaign save');
   assert.ok(Math.abs((await canvas.boundingBox()).y-dim.y)<=.2,'unchanging LCD when status text changes');
   await run.finish();
  }
  const late=await open(1363,936,'?trial&untimed&mono');await late.page.clock.runFor(44000);assert.equal(await late.get('ticks'),'-1');
  assert.deepEqual(await late.r.locator('canvas').evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,1,1).data)),[27,39,31,255],'original option is monochrome');
  await late.type(lotShortWin);assert.deepEqual(await late.ends(),[true]);await late.finish();
  const lost=await open(1363,936,'?trial&untimed');await lost.type(lotShortLose);await lost.want('phase',3);assert.deepEqual(await lost.ends(),[false]);await lost.finish();
  const timer=await open(1363,936,'?trial');await timer.page.clock.runFor(27000);await timer.want('phase',2);assert.equal(await timer.get('cut'),'0');assert.deepEqual(await timer.ends(),[false]);await timer.finish();
  const host=await open(1363,936,'?trial&host');
  assert.equal(await host.r.locator('[data-lot-control="64"]').count(),0,'host already owns pause controls');
  await host.type('M');assert.equal(await host.get('paused'),'0','no second local pause under host ownership');
  await host.page.clock.runFor(27000);assert.equal(await host.get('phase'),'0');
  await host.page.evaluate(()=>window.setBench({end:true}));await host.page.clock.runFor(120);await host.want('phase',2);assert.equal(await host.get('cut'),'1');assert.deepEqual(await host.ends(),[]);await host.finish();
  const full=await open(1363,936,'?en');await full.type('AA');await full.want('scene','board');
  await full.type('MA');assert.equal(await full.get('boxes'),'0');assert.equal(await full.get('paused'),'1');await full.type('M');
  await full.type(lotFullFirstWin);await full.want('phase',1);assert.equal(await full.get('unlocked'),'2');
  const record=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),lotSave);
  assert.equal(record.open,2);assert.equal(record.best,record.scores[0]);assert.ok(record.best>0);
  await full.go();assert.equal(await full.get('unlocked'),'2');assert.equal(await full.get('open'),'2');await full.type('ARA');await full.want('stage',2);
  assert.match(await full.r.locator('figcaption').textContent(),/Up\/Down selects a material/);
  const license=full.r.getByRole('link',{name:'MIT'});
  assert.equal(await license.getAttribute('href'),base+'arcade/art-supply-lot/COPYING.txt');
  assert.match(await (await fetch(new URL(await license.getAttribute('href'),url))).text(),/Copyright \(c\) 2023 Benjamin Martin/);
  const source=full.r.getByRole('link',{name:'Source'});
  assert.equal(await source.getAttribute('href'),base+'arcade/art-supply-lot/SOURCE.txt');
  assert.match(await (await fetch(new URL(await source.getAttribute('href'),url))).text(),/Benjamin Martin/);
  if(engine==='chromium'){
   const voiced=()=>full.page.evaluate(()=>window.bench.voices);
   await full.type('A');const first=await voiced();assert.ok(first>0);
   await full.page.evaluate(()=>window.setVolume(0));await full.type('B');assert.equal(await voiced(),first);
   await full.page.evaluate(()=>window.setVolume(.6));await full.type('A');const again=await voiced();assert.ok(again>first);
   await full.r.getByRole('button',{name:'Game sounds'}).click();assert.equal(await full.page.evaluate(k=>localStorage.getItem(k),lotMute),'on');await full.type('B');assert.equal(await voiced(),again);
   await full.r.getByRole('button',{name:'Back'}).click();assert.equal(await full.r.count(),0);
   assert.ok(await full.page.evaluate(()=>window.bench.closed)>0,'native-only AudioContext closes on return');
   await full.page.locator('#reopen').click();
   for(let i=0;i<43&&await full.get('scene')!=='title';i++)await full.page.clock.runFor(40);
   assert.equal(await full.get('unlocked'),'2');
   assert.equal(await full.r.getByRole('button',{name:'Game sounds'}).getAttribute('aria-pressed'),'false','explicit mute survives library return');
   await full.type('AA');await full.type('A');assert.equal(await voiced(),again);
   await full.r.getByRole('button',{name:'Game sounds'}).click();await full.type('B');assert.ok(await voiced()>again);
  }
  await full.finish();console.log('Art Supply Lot '+engine+': five real cabinets, actual keyboard/touch, trial and full, save, deadlines, audio and LCD proof.');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
