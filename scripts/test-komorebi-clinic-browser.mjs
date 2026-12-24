import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {clinicDriver,clinicKeys,clinicSave,clinicMute} from './fixtures/komorebi-clinic-rush-driver.mjs';
const prefix='/math-rogue/',asset='public/arcade/komorebi-clinic/',thumb='public/sprites/after-school-rush/gameplay-thumbs/yard--pocket-komorebi-clinic.webp';
const result=await build({write:false,bundle:true,format:'esm',platform:'browser',outfile:'clinic-proof.js',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)},stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
 import React,{useEffect,useState} from 'react';import {createRoot} from 'react-dom/client';
 import {KomorebiClinic} from './src/mini-games/after-school-rush/pocket/komorebi-clinic/KomorebiClinic';
 import {clinicLcdWords,hasClinicKana} from './src/mini-games/after-school-rush/pocket/komorebi-clinic/clinicDraw';
 import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
 const q=new URLSearchParams(location.search),v={seen:[],ends:[],vol:.65,voices:0,closed:0,missing:clinicLcdWords.filter(x=>!hasClinicKana(x))};
 window.clinicProof=v;
 const native=new PocketNativeAudio(()=>({bgm:0,sfx:v.vol}));
 const osc=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){v.voices++;return osc.apply(this,a);};
 const close=AudioContext.prototype.close;AudioContext.prototype.close=function(...a){v.closed++;return close.apply(this,a);};
 const short=q.has('trial');
 function App(){
  const [open,O]=useState(true),[dead,D]=useState(false),[paused,P]=useState(false);
  window.clinicDead=()=>D(true);window.clinicPaused=x=>P(x);window.clinicVol=x=>{v.vol=x;native.refresh();};
  useEffect(()=>native.setAudible(open&&!dead&&!paused),[open,dead,paused]);
  if(!open)return <button id="reopen" onClick={()=>O(true)}>Library / reopen</button>;
  return <section data-asr-full-player><PocketNativeAudioContext.Provider value={native}>
  <KomorebiClinic embedded={short} untimedTrial={q.has('untimed')} hostOwnsDeadline={q.has('host')} hostTimedOut={dead} paused={paused}
   languageMode={q.has('en')?'ENGLISH':'HIRAGANA'} palette={q.has('mono')?'original':'pocket'}
   getSfxLevel={()=>v.vol} onBack={()=>O(false)} onPlayable={()=>v.seen.push(document.querySelector('canvas')?.getContext('2d')?.getImageData(0,0,1,1).data[3])}
   onTrialEnd={short?x=>v.ends.push(x):undefined}/>
  </PocketNativeAudioContext.Provider></section>;
 }
 createRoot(document.getElementById('app')).render(<App/>);
 `}});
const all=new Map(result.outputFiles.map(o=>[prefix+o.path.split('/').at(-1),[o.contents,o.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])all.set(prefix+'arcade/komorebi-clinic/'+f,[await readFile(asset+f),f.endsWith('wasm')?'application/wasm':'text/plain; charset=utf-8']);
all.set(prefix,[`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="clinic-proof.css"><style>body{margin:0;background:#243958;color:white}#app{min-height:100dvh;display:grid;align-content:center}button{color:inherit}</style><div id="app"></div><script type="module" src="clinic-proof.js"></script></html>`,'text/html; charset=utf-8']);
const server=createServer((req,res)=>{const f=all.get(new URL(req.url,'http://localhost').pathname);if(!f){res.statusCode=404;return res.end();}res.setHeader('content-type',f[1]);res.end(f[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+prefix;
const engine=process.env.CLINIC_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.CLINIC_PROOF,sh=b=>createHash('sha256').update(b).digest('hex');
let browser;
try{
 browser=await (engine==='webkit'?webkit.launch({executablePath:process.env.CLINIC_WEBKIT_PATH}):chromium.launch({executablePath:process.env.CHROMIUM_PATH}));
 if(proof)await mkdir(proof,{recursive:true});
 async function open(w,h,params,touch=false){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date('2026-12-23T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-23T00:00:01Z'));
  const root=page.locator('.komorebi-clinic'),read=k=>root.getAttribute('data-clinic-'+k),n=async k=>Number(await read(k)),a=ms=>page.clock.runFor(ms);
  async function want(k,v){for(let j=0;j<45;j++){if(await read(k)===String(v))return;await a(37);}
   assert.equal(await read(k),String(v),engine+' '+w+'×'+h+' '+k);}
  const go=async()=>{await page.goto(base+params,{waitUntil:'domcontentloaded'});await root.waitFor();await want('scene',params.includes('trial')?'field':'title');};
  await go();
  const keys=clinicKeys;
  async function hold(k){
   if(touch){
    const control=root.locator('[data-clinic-control="'+k+'"]');
    if(k!==16){await control.tap();return async()=>{};}
    const b=await control.boundingBox();assert(b);
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
    return ()=>page.mouse.up();
   }
   await root.focus();
   await page.keyboard.down(keys[k]);return ()=>page.keyboard.up(keys[k]);
  }
  async function reach(check,label){for(let i=0;i<85;i++){if(await check())return;await a(18);}assert(await check(),engine+' '+w+'×'+h+' '+label);}
  const driver=clinicDriver({host:root,hold,reach,advance:a});
  async function tap(k){
   if(touch)await root.locator('[data-clinic-control="'+k+'"]').tap();
   else {await root.focus();await page.keyboard.press(keys[k]);}
   await a(67);
  }
  return {page,root,go,n,a,tap,hold,driver,...driver,close:async()=>{assert.deepEqual(errors,[]);await page.close();}};
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1363,936]]){
  const x=await open(w,h,'?trial&untimed',w<1000),canvas=x.root.locator('canvas'),bounds=await canvas.boundingBox();
  assert(bounds&&Math.abs(bounds.width/bounds.height-2)<.04&&bounds.x>=0&&bounds.x+bounds.width<=w+.1&&bounds.y>=0&&bounds.y+bounds.height<=h+.1);
  assert.deepEqual(await x.page.evaluate(()=>window.clinicProof.missing),[]);
  assert.deepEqual(await x.page.evaluate(()=>window.clinicProof.seen),[255]);
  assert.deepEqual(await x.page.evaluate(()=>window.clinicProof.ends),[],'ready does not award a win');
  for(const el of await x.root.locator('[data-clinic-control]').all())assert(await el.evaluate(e=>{
   const b=e.getBoundingClientRect();return b.width>=44&&b.height>=44&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'controls atop the 2:1 LCD, 44px+');
  if(w===844){
   for(let i=0;i<16;++i)await x.tap(2);
   await x.want('x',39);await x.want('kit',0);await x.want('near',0);
   const rel=await x.hold(16);
   for(let i=0;i<100&&await x.n('progress')!==6;++i)await x.a(9);
   assert.equal(await x.n('progress'),6);await x.want('served',0);await x.want('walked',0);await x.want('score',0);
   const png=Buffer.from((await canvas.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
   const webp=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const pixels=await sharp(webp).ensureAlpha().raw().toBuffer(),m=await sharp(webp).metadata();assert.equal(m.width,256);assert.equal(m.height,128);
   if(process.env.CLINIC_VERIFY_THUMB==='1')assert.deepEqual(webp,await readFile(thumb));
   if(proof){await writeFile(join(proof,'yard--pocket-komorebi-clinic.webp'),webp);await x.page.screenshot({path:join(proof,'clinic-844x390.png')});}
   console.log(engine+' real LCD '+webp.length+' B WebP '+sh(webp)+' / RGBA '+sh(pixels));
   await rel();await x.want('progress',0);assert.equal(await x.n('served'),0);
  }
  await x.win();await x.want('walked',2);await x.want('mistakes',0);
  assert.deepEqual(await x.page.evaluate(()=>window.clinicProof.ends),[true]);assert(Math.abs((await canvas.boundingBox()).y-bounds.y)<.2);
  assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),clinicSave),null);await x.close();
 }
 if(engine==='chromium'){
  const m=await open(390,844,'?trial&untimed',true);
  await m.move(39);const p=await m.root.locator('[data-clinic-control="16"]').boundingBox();assert(p);
  const cdp=await m.page.context().newCDPSession(m.page),xy={x:p.x+p.width/2,y:p.y+p.height/2,id:1};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy]});
  await m.a(185);assert((await m.n('progress'))>0);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await m.want('progress',0);await m.want('served',0);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy]});
  await m.a(453);await m.want('served',1);assert.equal(await m.n('walked'),0,'cannot award for A itself');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await m.close();
 }
 const late=await open(1363,936,'?trial&untimed&mono');await late.a(48000);await late.want('left',-1);await late.want('phase',0);
 assert.deepEqual(await late.root.locator('canvas').evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,1,1).data)),[19,33,38,255]);
 await late.win();assert.deepEqual(await late.page.evaluate(()=>window.clinicProof.ends),[true]);await late.close();
 const shortLost=await open(1363,936,'?trial&untimed');await shortLost.lose();await shortLost.want('served',0);
 assert.deepEqual(await shortLost.page.evaluate(()=>window.clinicProof.ends),[false]);await shortLost.close();
 const timed=await open(1363,936,'?trial');await timed.a(24000);await timed.want('phase',2);await timed.want('cut',0);
 assert.deepEqual(await timed.page.evaluate(()=>window.clinicProof.ends),[false]);await timed.close();
 const host=await open(1363,936,'?trial&host');await host.a(24000);await host.want('phase',0);
 assert.equal(await host.root.locator('[data-clinic-control="64"]').count(),0);
 await host.page.evaluate(()=>window.clinicDead());await host.want('phase',2);await host.want('cut',1);
 assert.deepEqual(await host.page.evaluate(()=>window.clinicProof.ends),[]);await host.close();
 const full=await open(1363,936,'?en');await full.tap(16);await full.want('scene','shift');await full.tap(16);await full.want('scene','field');
 await full.tap(64);await full.want('pause',1);await full.tap(2);await full.want('x',7);await full.tap(64);await full.want('pause',0);
 await full.win();await full.want('walked',3);await full.want('refills',1);await full.want('open',2);
 const record=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),clinicSave);
 assert.equal(record.open,2);assert.equal(record.records[0],record.best);assert.ok(record.best>500);assert.equal(record.completed,1);
 assert.equal(await full.root.getByRole('link',{name:'Apache-2.0'}).getAttribute('href'),prefix+'arcade/komorebi-clinic/COPYING.txt');
 await full.go();await full.want('open',2);await full.tap(16);await full.tap(2);await full.tap(16);await full.want('stage',2);assert.match(await full.root.locator('figcaption').textContent(),/Choose water, snack or towel/);
 const sound=()=>full.page.evaluate(()=>window.clinicProof.voices);
 await full.tap(8);const first=await sound();assert(first>0);await full.page.evaluate(()=>window.clinicVol(0));await full.tap(8);assert.equal(await sound(),first);
 await full.page.evaluate(()=>window.clinicVol(.7));await full.tap(8);const next=await sound();assert(next>first);
 await full.root.getByRole('button',{name:'Game sounds'}).click();await full.tap(8);assert.equal(await sound(),next);
 assert.equal(await full.page.evaluate(k=>localStorage.getItem(k),clinicMute),'y');
 await full.root.getByRole('button',{name:'Back'}).click();assert.equal(await full.root.count(),0);assert(await full.page.evaluate(()=>window.clinicProof.closed)>0);
 await full.page.locator('#reopen').click();await full.want('scene','title');await full.want('open',2);
 assert.equal(await full.root.getByRole('button',{name:'Game sounds'}).getAttribute('aria-pressed'),'false');
 await full.go();await full.tap(16);await full.tap(16);await full.want('scene','field');await full.lose();await full.want('served',0);
 assert.deepEqual(await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),clinicSave),record,'full loss preserves valid records');
 await full.tap(16);await full.want('phase',0);await full.want('mistakes',0);
 await full.close();console.log('Komorebi Clinic '+engine+' actual play in five viewports, overlap-free touch, finite care/refill/misuse, walk-out wins, deadlines, late untimed, save and sound.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
