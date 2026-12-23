import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {heightKeys,heightSave,heightMute} from './fixtures/cloud-height-rush-driver.mjs';
const prefix='/math-rogue/',asset='public/arcade/cloud-height-control/',thumb='public/sprites/after-school-rush/gameplay-thumbs/lab--pocket-cloud-height-control.webp';
const result=await build({write:false,bundle:true,format:'esm',platform:'browser',outfile:'height-proof.js',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)},stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
 import React,{useEffect,useState} from 'react';import {createRoot} from 'react-dom/client';
 import {CloudHeightControl} from './src/mini-games/after-school-rush/pocket/cloud-height-control/CloudHeightControl';
 import {heightMissingKana} from './src/mini-games/after-school-rush/pocket/cloud-height-control/heightDraw';
 import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
 const q=new URLSearchParams(location.search),v={seen:[],ends:[],vol:.65,voices:0,closed:0,missing:heightMissingKana};
 window.heightProof=v;
 const native=new PocketNativeAudio(()=>({bgm:0,sfx:v.vol}));
 const osc=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){v.voices++;return osc.apply(this,a);};
 const close=AudioContext.prototype.close;AudioContext.prototype.close=function(...a){v.closed++;return close.apply(this,a);};
 const short=q.has('trial');
 function App(){
  const [open,O]=useState(true),[dead,D]=useState(false),[paused,P]=useState(false);
  window.heightDead=()=>D(true);window.heightPaused=x=>P(x);window.heightVol=x=>{v.vol=x;native.refresh();};
  useEffect(()=>native.setAudible(open&&!dead&&!paused),[open,dead,paused]);
  if(!open)return <button id="reopen" onClick={()=>O(true)}>Library / reopen</button>;
  return <section data-asr-full-player><PocketNativeAudioContext.Provider value={native}>
  <CloudHeightControl embedded={short} untimedTrial={q.has('untimed')} hostOwnsDeadline={q.has('host')} hostTimedOut={dead} paused={paused}
   languageMode={q.has('en')?'ENGLISH':'HIRAGANA'} palette={q.has('mono')?'original':'pocket'}
   getSfxLevel={()=>v.vol} onBack={()=>O(false)} onPlayable={()=>v.seen.push(document.querySelector('canvas')?.getContext('2d')?.getImageData(0,0,1,1).data[3])}
   onTrialEnd={short?x=>v.ends.push(x):undefined}/>
  </PocketNativeAudioContext.Provider></section>;
 }
 createRoot(document.getElementById('app')).render(<App/>);
 `}});
const all=new Map(result.outputFiles.map(o=>[prefix+o.path.split('/').at(-1),[o.contents,o.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])all.set(prefix+'arcade/cloud-height-control/'+f,[await readFile(asset+f),f.endsWith('wasm')?'application/wasm':'text/plain; charset=utf-8']);
all.set(prefix,[`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="height-proof.css"><style>body{margin:0;background:#243958;color:white}#app{min-height:100dvh;display:grid;align-content:center}button{color:inherit}</style><div id="app"></div><script type="module" src="height-proof.js"></script></html>`,'text/html; charset=utf-8']);
const server=createServer((req,res)=>{const f=all.get(new URL(req.url,'http://localhost').pathname);if(!f){res.statusCode=404;return res.end();}res.setHeader('content-type',f[1]);res.end(f[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+prefix;
const engine=process.env.HEIGHT_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.HEIGHT_PROOF,sh=b=>createHash('sha256').update(b).digest('hex');
let browser;
try{
 browser=await (engine==='webkit'?webkit.launch({executablePath:process.env.HEIGHT_WEBKIT_PATH}):chromium.launch({executablePath:process.env.CHROMIUM_PATH}));
 if(proof)await mkdir(proof,{recursive:true});
 async function open(w,h,params,touch=false){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date('2026-12-23T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-23T00:00:01Z'));
  const root=page.locator('.cloud-height-control'),read=k=>root.getAttribute('data-height-'+k),n=async k=>Number(await read(k)),a=ms=>page.clock.runFor(ms);
  async function want(k,v){for(let j=0;j<45;j++){if(await read(k)===String(v))return;await a(37);}
   assert.equal(await read(k),String(v),engine+' '+w+'×'+h+' '+k);}
  const go=async()=>{await page.goto(base+params,{waitUntil:'domcontentloaded'});await root.waitFor();await want('scene',params.includes('trial')?'field':'title');};
  await go();
  const tap=async k=>{
   if(touch)await root.locator('[data-height-control="'+k+'"]').tap();
   else {await root.focus();await page.keyboard.press(heightKeys[k]);}
   await a(74);
  };
  async function steer(k,ms){
   if(touch){await tap(k);return;}
   await root.focus();await page.keyboard.down(heightKeys[k]);await a(ms);await page.keyboard.up(heightKeys[k]);await a(70);
  }
  async function until(check,key,limit=52){
   for(let i=0;i<limit;i++){if(await check())return;await tap(key);}
   assert(await check(),engine+' '+w+'×'+h+' failed real route');
  }
  async function aim(){
   await a(300);const y=await n('gate'),cloud=await n('cloud');
   for(let i=0;i<25&&await n('y')!==y;++i)await tap(await n('y')>y?4:8);
   await want('y',y);await tap(y<=cloud?16:32);await want('pass',y<=cloud?1:2);
  }
  async function lap(){
   const before=await n('passed');await aim();
   if(!touch)await steer(2,1010);
   await until(async()=>await n('passed')>before,2);await want('passed',before+1);
  }
  return {page,root,go,n,a,want,tap,steer,until,aim,lap,touch,close:async()=>{assert.deepEqual(errors,[]);await page.close();}};
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1363,936]]){
  const x=await open(w,h,'?trial&untimed',w<1000),canvas=x.root.locator('canvas'),bounds=await canvas.boundingBox();
  assert(bounds&&Math.abs(bounds.width/bounds.height-2)<.04&&bounds.x>=0&&bounds.x+bounds.width<=w+.1&&bounds.y>=0&&bounds.y+bounds.height<=h+.1);
  assert.deepEqual(await x.page.evaluate(()=>window.heightProof.missing),[]);
  assert.deepEqual(await x.page.evaluate(()=>window.heightProof.seen),[255]);
  assert.deepEqual(await x.page.evaluate(()=>window.heightProof.ends),[],'ready is not a verdict');
  for(const el of await x.root.locator('[data-height-control]').all()){
   assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return b.width>=44&&b.height>=44&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'44 px accessible touch area');
  }
  if(w===844){
   await x.aim();await x.until(async()=>await x.n('inside')===1,2);await x.want('x',74);await x.tap(2);await x.want('x',77);await x.want('y',18);await x.want('passed',0);await x.want('score',0);
   const png=Buffer.from((await canvas.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
   const webp=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const pixels=await sharp(webp).ensureAlpha().raw().toBuffer(),m=await sharp(webp).metadata();assert.equal(m.width,256);assert.equal(m.height,128);
   if(process.env.HEIGHT_VERIFY_THUMB==='1')assert.deepEqual(webp,await readFile(thumb));
   if(proof){await writeFile(join(proof,'lab--pocket-cloud-height-control.webp'),webp);await x.page.screenshot({path:join(proof,'cloud-height-844x390.png')});}
   console.log(engine+' real LCD '+webp.length+' B WebP '+sh(webp)+' / RGBA '+sh(pixels));
   await x.until(async()=>await x.n('passed')===1,2);
  }else await x.lap();
  await x.lap();await x.want('phase',1);await x.want('miss',0);
  assert.deepEqual(await x.page.evaluate(()=>window.heightProof.ends),[true]);assert(Math.abs((await canvas.boundingBox()).y-bounds.y)<.2);
  assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),heightSave),null);await x.close();
 }
 if(engine==='chromium'){
  const held=await open(390,844,'?trial&untimed',true);
  const box=await held.root.locator('[data-height-control="2"]').boundingBox();assert(box);
  const cdp=await held.page.context().newCDPSession(held.page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}]});
  await held.a(355);const flying=await held.n('x');assert(flying>=38&&flying<74,'continuous real touch travels more than a tap');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await held.a(130);const resting=await held.n('x');await held.a(330);
  await held.want('x',resting);await held.want('phase',0);await held.want('passed',0);await held.close();
 }
 const late=await open(1363,936,'?trial&untimed&mono');await late.a(45000);await late.want('left',-1);await late.want('phase',0);await late.want('x',14);
 assert.deepEqual(await late.root.locator('canvas').evaluate(c=>Array.from(c.getContext('2d').getImageData(0,12,1,1).data)),[29,44,36,255]);
 await late.lap();await late.lap();await late.want('phase',1);assert.deepEqual(await late.page.evaluate(()=>window.heightProof.ends),[true]);await late.close();
 const lost=await open(1363,936,'?trial&untimed');
 for(let i=1;i<=3;++i){await lost.a(310);await lost.steer(2,820);await lost.want('miss',i);}
 await lost.want('phase',3);await lost.want('passed',0);assert.deepEqual(await lost.page.evaluate(()=>window.heightProof.ends),[false]);await lost.close();
 const timed=await open(1363,936,'?trial');await timed.a(23000);await timed.want('phase',2);await timed.want('cut',0);assert.deepEqual(await timed.page.evaluate(()=>window.heightProof.ends),[false]);await timed.close();
 const host=await open(1363,936,'?trial&host');await host.a(23000);await host.want('phase',0);
 assert.equal(await host.root.locator('[data-height-control="64"]').count(),0);
 await host.page.evaluate(()=>window.heightDead());await host.want('phase',2);await host.want('cut',1);
 assert.deepEqual(await host.page.evaluate(()=>window.heightProof.ends),[]);await host.close();
 const full=await open(1363,936,'?en');await full.tap(16);await full.want('scene','route');await full.tap(16);await full.want('scene','field');
 await full.tap(64);await full.want('pause',1);await full.steer(2,350);await full.want('x',14);await full.tap(64);await full.want('pause',0);
 for(let i=0;i<4;++i)await full.lap();
 await full.want('phase',1);await full.want('open',2);
 const record=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),heightSave);
 assert.equal(record.open,2);assert.equal(record.records[0],record.best);assert.ok(record.best>0);
 assert.equal(await full.root.getByRole('link',{name:'Apache-2.0'}).getAttribute('href'),prefix+'arcade/cloud-height-control/COPYING.txt');
 await full.go();await full.want('open',2);await full.tap(16);await full.tap(2);await full.tap(16);await full.want('stage',2);assert.match(await full.root.locator('figcaption').textContent(),/Align up\/down/);
 if(engine==='chromium'){
  const sound=()=>full.page.evaluate(()=>window.heightProof.voices);
  await full.tap(16);const first=await sound();assert(first>0);await full.page.evaluate(()=>window.heightVol(0));await full.tap(32);assert.equal(await sound(),first);
  await full.page.evaluate(()=>window.heightVol(.7));await full.tap(16);const next=await sound();assert(next>first);
  await full.root.getByRole('button',{name:'Game sounds'}).click();await full.tap(32);assert.equal(await sound(),next);
  assert.equal(await full.page.evaluate(k=>localStorage.getItem(k),heightMute),'y');
  await full.root.getByRole('button',{name:'Back'}).click();assert.equal(await full.root.count(),0);assert(await full.page.evaluate(()=>window.heightProof.closed)>0);
  await full.page.locator('#reopen').click();await full.want('scene','title');await full.want('open',2);
  assert.equal(await full.root.getByRole('button',{name:'Game sounds'}).getAttribute('aria-pressed'),'false');
 }
 await full.go();await full.tap(16);await full.tap(16);await full.want('scene','field');
 for(let i=1;i<=3;++i){await full.a(310);await full.steer(2,820);await full.want('miss',i);}
 await full.want('phase',3);await full.want('passed',0);
 assert.deepEqual(await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),heightSave),record,'full loss does not alter the saved progress');
 await full.tap(16);await full.want('phase',0);await full.want('miss',0);
 await full.close();console.log('Cloud Height Control '+engine+' actual five viewports, physical flight and failure, host/native deadlines, late untimed, save and sound.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
