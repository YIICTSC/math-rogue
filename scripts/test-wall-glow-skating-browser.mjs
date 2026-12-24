import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {skateDriver,skateKeys,skateSave,skateMute} from './fixtures/wall-glow-skating-rush-driver.mjs';
const prefix='/math-rogue/',asset='public/arcade/wall-glow-skating/',thumb='public/sprites/after-school-rush/gameplay-thumbs/gym--pocket-wall-glow-skating.webp';
const result=await build({write:false,bundle:true,format:'esm',platform:'browser',outfile:'skate-proof.js',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)},stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
 import React,{useEffect,useState} from 'react';import {createRoot} from 'react-dom/client';
 import {WallGlowSkating} from './src/mini-games/after-school-rush/pocket/wall-glow-skating/WallGlowSkating';
 import {skateLcdWords,hasSkateKana} from './src/mini-games/after-school-rush/pocket/wall-glow-skating/skateDraw';
 import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
 const q=new URLSearchParams(location.search),v={seen:[],ends:[],vol:.65,voices:0,closed:0,missing:skateLcdWords.filter(x=>!hasSkateKana(x))};
 window.skateProof=v;
 const native=new PocketNativeAudio(()=>({bgm:0,sfx:v.vol}));
 const osc=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){v.voices++;return osc.apply(this,a);};
 const close=AudioContext.prototype.close;AudioContext.prototype.close=function(...a){v.closed++;return close.apply(this,a);};
 const short=q.has('trial');
 function App(){
  const [open,O]=useState(true),[dead,D]=useState(false),[paused,P]=useState(false);
  window.skateDead=()=>D(true);window.skatePaused=x=>P(x);window.skateVol=x=>{v.vol=x;native.refresh();};
  useEffect(()=>native.setAudible(open&&!dead&&!paused),[open,dead,paused]);
  if(!open)return <button id="reopen" onClick={()=>O(true)}>Library / reopen</button>;
  return <section data-asr-full-player><PocketNativeAudioContext.Provider value={native}>
  <WallGlowSkating embedded={short} untimedTrial={q.has('untimed')} hostOwnsDeadline={q.has('host')} hostTimedOut={dead} paused={paused}
   languageMode={q.has('en')?'ENGLISH':'HIRAGANA'} palette={q.has('mono')?'original':'pocket'}
   getSfxLevel={()=>v.vol} onBack={()=>O(false)} onPlayable={()=>v.seen.push(document.querySelector('canvas')?.getContext('2d')?.getImageData(0,0,1,1).data[3])}
   onTrialEnd={short?x=>v.ends.push(x):undefined}/>
  </PocketNativeAudioContext.Provider></section>;
 }
 createRoot(document.getElementById('app')).render(<App/>);
 `}});
const all=new Map(result.outputFiles.map(o=>[prefix+o.path.split('/').at(-1),[o.contents,o.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])all.set(prefix+'arcade/wall-glow-skating/'+f,[await readFile(asset+f),f.endsWith('wasm')?'application/wasm':'text/plain; charset=utf-8']);
all.set(prefix,[`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="skate-proof.css"><style>body{margin:0;background:#243958;color:white}#app{min-height:100dvh;display:grid;align-content:center}button{color:inherit}</style><div id="app"></div><script type="module" src="skate-proof.js"></script></html>`,'text/html; charset=utf-8']);
const server=createServer((req,res)=>{const f=all.get(new URL(req.url,'http://localhost').pathname);if(!f){res.statusCode=404;return res.end();}res.setHeader('content-type',f[1]);res.end(f[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+prefix;
const engine=process.env.SKATE_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.SKATE_PROOF,sh=b=>createHash('sha256').update(b).digest('hex');
let browser;
try{
 browser=await (engine==='webkit'?webkit.launch({executablePath:process.env.SKATE_WEBKIT_PATH}):chromium.launch({executablePath:process.env.CHROMIUM_PATH}));
 if(proof)await mkdir(proof,{recursive:true});
 async function open(w,h,params,touch=false){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date('2026-12-23T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-23T00:00:01Z'));
  const root=page.locator('.wall-glow-skating'),read=k=>root.getAttribute('data-skate-'+k),n=async k=>Number(await read(k)),a=ms=>page.clock.runFor(ms);
  async function want(k,v){for(let j=0;j<45;j++){if(await read(k)===String(v))return;await a(37);}
   assert.equal(await read(k),String(v),engine+' '+w+'×'+h+' '+k);}
  const go=async()=>{await page.goto(base+params,{waitUntil:'domcontentloaded'});await root.waitFor();await want('scene',params.includes('trial')?'field':'title');};
  await go();
  const keys=skateKeys;
  async function hold(mask){
   await root.focus();const names=Object.entries(keys).filter(([bit])=>mask&Number(bit)).map(([,key])=>key);
   for(const key of names)await page.keyboard.down(key);
   return async()=>{for(const key of names.reverse())await page.keyboard.up(key);};
  }
  async function reach(check,label){for(let i=0;i<260;i++){if(await check())return;await a(9);}assert(await check(),engine+' '+w+'×'+h+' '+label);}
  const driver=skateDriver({host:root,hold,reach,advance:a});
  async function tap(k){
   if(touch)await root.locator('[data-skate-control="'+k+'"]').tap();
   else {await root.focus();await page.keyboard.press(keys[k]);}
   await a(65);
  }
  return {page,root,go,n,a,tap,hold,driver,...driver,close:async()=>{assert.deepEqual(errors,[]);await page.close();}};
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1363,936]]){
  const x=await open(w,h,'?trial&untimed',w<1000),canvas=x.root.locator('canvas'),bounds=await canvas.boundingBox();
  assert(bounds&&Math.abs(bounds.width/bounds.height-2)<.04&&bounds.x>=0&&bounds.x+bounds.width<=w+.1&&bounds.y>=0&&bounds.y+bounds.height<=h+.1);
  assert.deepEqual(await x.page.evaluate(()=>window.skateProof.missing),[]);
  assert.deepEqual(await x.page.evaluate(()=>window.skateProof.seen),[255]);
  assert.deepEqual(await x.page.evaluate(()=>window.skateProof.ends),[],'ready does not award a win');
  for(const el of await x.root.locator('[data-skate-control]').all())assert(await el.evaluate(e=>{
   const b=e.getBoundingClientRect();return b.width>=44&&b.height>=44&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'accessible 44px+ touch area');
  if(w===844){
   const wall=()=>canvas.evaluate(c=>Array.from(c.getContext('2d').getImageData(122,27,1,1).data));
   const unlit=await wall();await x.firstContact(0);await x.want('x',1936);await x.want('y',528);
   await x.want('lit',1);await x.want('flash',12);await x.want('score',0);assert.notDeepEqual(await wall(),unlit);
   const png=Buffer.from((await canvas.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
   const webp=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const pixels=await sharp(webp).ensureAlpha().raw().toBuffer(),m=await sharp(webp).metadata();assert.equal(m.width,256);assert.equal(m.height,128);
   if(process.env.SKATE_VERIFY_THUMB==='1')assert.deepEqual(webp,await readFile(thumb));
   if(proof){await writeFile(join(proof,'gym--pocket-wall-glow-skating.webp'),webp);await x.page.screenshot({path:join(proof,'skating-844x390.png')});}
   console.log(engine+' real LCD '+webp.length+' B WebP '+sh(webp)+' / RGBA '+sh(pixels));
   await x.brake(14);await x.want('flash',0);assert.deepEqual(await wall(),unlit,'wall highlight genuinely disappears');
  }
  await x.win();await x.want('lit',2);await x.want('fault',0);
  assert.deepEqual(await x.page.evaluate(()=>window.skateProof.ends),[true]);assert(Math.abs((await canvas.boundingBox()).y-bounds.y)<.2);
  assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),skateSave),null);await x.close();
 }
 if(engine==='chromium'){
  const m=await open(390,844,'?trial&untimed',true),cdp=await m.page.context().newCDPSession(m.page);
  async function touchStart(k){const b=await m.root.locator('[data-skate-control="'+k+'"]').boundingBox();assert(b);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});}
  const end=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await touchStart(2);await m.a(183);assert((await m.n('x'))>1080);
  const was=await m.n('x');await end();await m.a(75);
  assert((await m.n('x'))>was,'coasts naturally on finger release');
  await touchStart(32);await m.a(135);await m.want('vx',0);const stop=await m.n('x');
  await end();await m.a(200);await m.want('x',stop);await m.want('lit',0);await m.close();
 }
 const late=await open(1363,936,'?trial&untimed&mono');await late.a(50000);await late.want('left',-1);await late.want('phase',0);
 assert.deepEqual(await late.root.locator('canvas').evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,1,1).data)),[18,39,34,255]);
 await late.win();assert.deepEqual(await late.page.evaluate(()=>window.skateProof.ends),[true]);await late.close();
 const shortLoss=await open(1363,936,'?trial&untimed');await shortLoss.lose();
 assert.deepEqual(await shortLoss.page.evaluate(()=>window.skateProof.ends),[false]);await shortLoss.close();
 const timed=await open(1363,936,'?trial');await timed.a(25200);await timed.want('phase',2);await timed.want('cut',0);
 assert.deepEqual(await timed.page.evaluate(()=>window.skateProof.ends),[false]);await timed.close();
 const host=await open(1363,936,'?trial&host');await host.a(25100);await host.want('phase',0);
 assert.equal(await host.root.locator('[data-skate-control="64"]').count(),0);
 await host.page.evaluate(()=>window.skateDead());await host.want('phase',2);await host.want('cut',1);
 assert.deepEqual(await host.page.evaluate(()=>window.skateProof.ends),[]);await host.close();
 const full=await open(1363,936,'?en');await full.tap(16);await full.want('scene','course');await full.tap(16);await full.want('scene','field');
 await full.tap(64);await full.want('pause',1);await full.tap(2);await full.want('x',1024);await full.tap(64);await full.want('pause',0);
 await full.win();await full.want('lit',3);await full.want('open',2);
 const record=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),skateSave);
 assert.equal(record.open,2);assert.equal(record.records[0],record.best);assert.ok(record.best>=660);assert.equal(record.completed,1);
 assert.equal(await full.root.getByRole('link',{name:'MIT',exact:true}).getAttribute('href'),prefix+'arcade/wall-glow-skating/COPYING.txt');
 await full.go();await full.want('open',2);await full.tap(16);await full.tap(2);await full.tap(16);await full.want('stage',2);
 assert.match(await full.root.locator('figcaption').textContent(),/rebound at the marked wall/);
 const sound=()=>full.page.evaluate(()=>window.skateProof.voices);
 await full.tap(16);const first=await sound();assert(first>0);await full.brake(20);await full.page.evaluate(()=>window.skateVol(0));
 await full.tap(16);assert.equal(await sound(),first);
 await full.brake(20);await full.page.evaluate(()=>window.skateVol(.7));await full.tap(16);const next=await sound();assert(next>first);
 await full.brake(20);await full.root.getByRole('button',{name:'Game sounds'}).click();await full.tap(16);assert.equal(await sound(),next);
 assert.equal(await full.page.evaluate(k=>localStorage.getItem(k),skateMute),'y');
 await full.root.getByRole('button',{name:'Back'}).click();assert.equal(await full.root.count(),0);assert(await full.page.evaluate(()=>window.skateProof.closed)>0);
 await full.page.locator('#reopen').click();await full.want('scene','title');await full.want('open',2);
 assert.equal(await full.root.getByRole('button',{name:'Game sounds'}).getAttribute('aria-pressed'),'false');
 await full.go();await full.tap(16);await full.tap(16);await full.want('scene','field');await full.lose();
 assert.deepEqual(await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),skateSave),record,'failed course preserves true records');
 await full.tap(16);await full.want('phase',0);await full.want('fault',0);
 await full.close();console.log('Wall-Glow Skating '+engine+' actual play in five viewports, transient contact, real inertia and brake, short/full wins and losses, 50 s late untimed, both deadlines, save and sound.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
