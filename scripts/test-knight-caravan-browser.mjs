import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {caravanDriver,caravanSave,caravanThumbRecipe} from './fixtures/knight-caravan-driver.mjs';
import {boards} from './fixtures/knight-caravan-boards.mjs';
const proof=process.env.CARAVAN_PROOF,engine=process.env.CARAVAN_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'caravan-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/knight-caravan-crossing/';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {KnightCaravanCrossing} from './src/mini-games/after-school-rush/pocket/knight-caravan-crossing/KnightCaravanCrossing';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.caravanProof={found:0,ends:[],scores:[],audio:0};",
 "const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.caravanProof.audio++;return original.apply(this,a);};",
 "if(window.AudioContext){const a=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...v){window.caravanProof.audio++;return a.apply(this,v);};}",
 "function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);",
 "return <><div className='qa-tools'><button id='lang' onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='ink' onClick={()=>I(!ink)}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button id='back' ref={b} data-asr-library-back>Back</button>}",
 "<KnightCaravanCrossing embedded={short} palette={ink?'pocket':'original'} languageMode={lang} paused={pause} hostTimedOut={cut} untimedTrial={q.has('untimed')} hostOwnsDeadline={short} getSfxLevel={()=>1} onPlayable={()=>window.caravanProof.found++} onTrialEnd={short?n=>window.caravanProof.ends.push(n):undefined} onScore={n=>window.caravanProof.scores.push(n)}/>",
 "</div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/knight-caravan-crossing/'+n,[(n.endsWith('wasm')&&process.env.CARAVAN_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+server.address().port+sub;
 async function harness(w,h,flags='',touch=w<=930){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  let errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(url+flags);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const root=page.locator('.knight-caravan-crossing');
  await root.locator('[data-caravan-control="16"]:enabled').waitFor({timeout:15000});
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name)=>{for(let i=0;i<100;i++){if(await f())return;await advance(17);}throw Error(name+' missing');};
  const tapControl=touch?async mask=>{
   const button=root.locator('[data-caravan-control="'+mask+'"]'),box=await button.boundingBox();assert.ok(box&&await button.isVisible()&&await button.isEnabled());
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  }:undefined;
  const d=caravanDriver({host:root,advance,hold,reach,tapControl});
  return {page,root,advance,d,errors};
 }
 const state=p=>p.evaluate(()=>window.caravanProof);
 const record=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)??'null'),caravanSave);
 async function runThumb(h){
  const {root,d,page}=h;await d.partial(3);await d.moveTo(caravanThumbRecipe.selected);await d.press(16);
  for(const [k,v] of Object.entries({stage:8,selected:12,arrived:1,blockmoves:1,moves:3,phase:0}))await d.want(k,v);
  const bytes=Buffer.from(await root.locator('canvas').evaluate(e=>Array.from(e.getContext('2d').getImageData(0,0,128,64).data)));
  const exact=Buffer.alloc(256*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++)bytes.copy(exact,(y*256+x)*4,(Math.floor(y/2)*128+Math.floor(x/2))*4,(Math.floor(y/2)*128+Math.floor(x/2))*4+4);
  const webp=await sharp(bytes,{raw:{width:128,height:64,channels:4}}).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  const decoded=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([decoded.info.width,decoded.info.height,decoded.info.channels],[256,128,4]);assert.deepEqual(decoded.data,exact,'nearest 2x all source RGBA');
  if(proof){await writeFile(join(proof,'lab--pocket-knight-caravan-crossing.webp'),webp);await page.screenshot({path:join(proof,engine+'-caravan-actual.png')});}
  const packaged='public/sprites/after-school-rush/gameplay-thumbs/lab--pocket-knight-caravan-crossing.webp';
  if(engine==='chromium'){let old;try{old=await readFile(packaged);}catch(e){if(e.code!=='ENOENT')throw e;}if(old)assert.deepEqual(webp,old,'canonical actual image reproduced');}
  console.log(engine+' exact actual nearest RGBA '+webp.length+' bytes at three real moves, one gate reached and one obstacle relocated, still active');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const harn=await harness(w,h,'?short'),{page,root,d,advance,errors}=harn;
  const lcd=root.locator('canvas'),g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-caravan-lang'),'2');
  for(const k of [1,2,4,8,16,32]){
   const b=await root.locator('[data-caravan-control="'+k+'"]').boundingBox();
   assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+w+' '+k);
   assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'in viewport '+w+' '+k);
  }
  assert.ok(await root.locator('figcaption').evaluate(e=>e.scrollHeight<=e.clientHeight+1),'instruction text fits '+w+'x'+h);
  await d.want('left',-1);assert.equal((await state(page)).found,0);
  // Move the cursor, select, then attempt capture: no legal movement or discovery.
  await d.press(32);await d.moveTo(12);await d.press(16);await d.moveTo(15);await d.press(16);await d.want('moves',0);await d.want('invalid',1);await d.want('selected',12);assert.equal((await state(page)).found,0);await d.press(32);await d.want('selected',-1);
  if(w===844&&h===390)await runThumb(harn);
  if(proof&&w===390&&h===844){await d.partial(2);await page.screenshot({path:join(proof,engine+'-caravan-portrait.png')});}
  const score=await d.win();assert.ok(score>0);
  const observed=await state(page);assert.deepEqual(observed.ends,[true]);assert.equal(observed.found,1);assert.deepEqual(observed.scores,[score]);assert.equal(observed.audio,0);assert.equal(await record(page),null);assert.deepEqual(errors,[]);
  console.log(engine+' real short win '+w+'x'+h+' score '+score);
  await page.close();
 }
 {
  const {page,root,d,advance,errors}=await harness(390,844,'?short&untimed');
  await d.partial(1);const couriers=await d.n('couriers');await advance(47500);await d.want('phase',0);await d.want('couriers',couriers);await d.want('left',-1);await d.want('untimed',1);
  await page.locator('#cut').evaluate(e=>e.click());await d.want('cut',0);await d.win();assert.deepEqual((await state(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,d,advance}=await harness(844,390,'?short&untimed');
  await d.press(32);await d.press(2);assert.equal((await state(page)).found,0);await advance(47500);await d.partial(1);assert.equal((await state(page)).found,1);assert.deepEqual((await state(page)).ends,[]);await d.lose();assert.deepEqual((await state(page)).ends,[false]);await d.want('remaining',0);assert.deepEqual((await state(page)).scores,[]);assert.equal((await state(page)).audio,0);assert.equal(await record(page),null);await page.close();
 }
 {
  const {page,d}=await harness(844,390,'?short');
  await d.partial(1);await page.locator('#cut').evaluate(e=>e.click());await d.want('phase',3);assert.deepEqual((await state(page)).ends,[]);await page.close();
 }
 {
  const {page,root,d,advance,errors}=await harness(1280,800,'',false);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');await root.focus();
  await d.press(16);await d.press(16);await d.want('stage',0);
  const a=await d.solution();await d.moveTo(12);await d.press(16);await d.moveTo(13);await d.press(16);await d.want('moves',0);await d.want('invalid',1);await d.press(32);
  await d.win();let save=await record(page);assert.equal(save.open,2);assert.equal(save.scores[0],await d.n('score'));
  for(let i=1;i<8;i++){await d.press(16);await d.want('stage',i);await d.win();}
  save=await record(page);assert.equal(save.open,8);assert.ok(save.scores.every(n=>n>0));assert.deepEqual(save.moveRecords,boards.slice(0,8).map(b=>b.par));
  await d.press(16);await d.want('scene','complete');
  await page.reload();await root.locator('[data-caravan-control="16"]:enabled').waitFor();await d.want('open',8);await d.want('best',save.best);
  await root.focus();await d.press(16);await d.want('stage',7);await d.press(16);await d.lose();assert.deepEqual(await record(page),save);
  await d.press(16);await d.want('phase',0);await d.press(64);await d.want('pause',1);await d.press(16);await d.want('pause',0);
  const images=[];for(let l=0;l<3;l++){images.push(await root.locator('canvas').evaluate(e=>e.toDataURL()));await page.locator('#lang').evaluate(e=>e.click());await advance(34);}
  assert.equal(new Set(images).size,3,'inside LCD language changes');const before=await root.locator('canvas').evaluate(e=>e.toDataURL());await page.locator('#ink').evaluate(e=>e.click());await advance(34);assert.notEqual(await root.locator('canvas').evaluate(e=>e.toDataURL()),before);
  assert.equal((await state(page)).audio,0);assert.deepEqual(errors,[]);assert.ok(a.length>0);
  if(proof)await page.screenshot({path:join(proof,engine+'-caravan-full.png')});await page.close();
 }
 console.log(engine+' PASS 5 viewports actual controls, short genuine win/loss, 47.5s untimed, exact host cut, all 8 full boards/save/back, three LCD languages and silent.');
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
