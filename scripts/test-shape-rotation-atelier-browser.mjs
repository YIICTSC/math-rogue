import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {shapeDriver,shapeSave} from './fixtures/shape-rotation-atelier-driver.mjs';
import {createShape,flatten,transition} from './fixtures/shape-rotation-atelier-reference.mjs';
const proof=process.env.SHAPE_PROOF,engine=process.env.SHAPE_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'shape-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/shape-rotation-atelier/';
const src=[
"import React,{useRef,useLayoutEffect,useState} from 'react';",
"import {createRoot} from 'react-dom/client';",
"import {ShapeRotationAtelier} from './src/mini-games/after-school-rush/pocket/shape-rotation-atelier/ShapeRotationAtelier';",
"const q=new URLSearchParams(location.search),short=q.has('short');",
"window.shapeProof={found:0,ends:[],scores:[],audio:0};",
"const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.shapeProof.audio++;return original.apply(this,a)};",
"if(window.AudioContext){const create=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.shapeProof.audio++;return create.apply(this,a)};}",
"function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
"useLayoutEffect(()=>{b.current?.focus();},[]);",
"return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button type='button' id='ink' onClick={()=>I(!ink)}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
"<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
"<ShapeRotationAtelier embedded={short} palette={ink?'pocket':'original'} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={short} untimedTrial={q.has('untimed')} trialVariant={Number(q.get('seed')??0)} getSfxLevel={()=>1}",
"onPlayable={()=>window.shapeProof.found++} onTrialEnd={short?n=>window.shapeProof.ends.push(n):undefined} onScore={n=>window.shapeProof.scores.push(n)}/></div></>;}",
"createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/shape-rotation-atelier/'+n,[(n.endsWith('wasm')&&process.env.SHAPE_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-25T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(url+flags);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const root=page.locator('.shape-rotation-atelier'),lcd=root.locator('canvas');
  await root.locator('[data-shape-control="16"]:enabled').waitFor({timeout:12000});
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name)=>{for(let i=0;i<80;i++){if(await f())return;await advance(17);}throw Error(name+' missing');};
  const tapControl=touch?async mask=>{
   const button=root.locator('[data-shape-control="'+mask+'"]'),box=await button.boundingBox();
   assert.ok(box&&await button.isVisible()&&await button.isEnabled(),'visible enabled control '+mask);
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  }:undefined;
  const d=shapeDriver({host:root,advance,hold,reach,tapControl});
  await root.evaluate(e=>e.focus());
  return {page,root,lcd,d,advance,hold,errors};
 }
 const state=p=>p.evaluate(()=>window.shapeProof);
 const raw=async lcd=>Buffer.from(await lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
 async function setButton(page,id){await page.locator('#'+id).evaluate(b=>b.click());await page.clock.runFor(34);}
 async function verifyNative(d,ref){
  const value=flatten(ref);
  for(const [i,k] of ['phase','level','cols','count','cursor','moves','minimum','budget','remaining','matched','score','stars','trial','variant','left','untimed','reason','turns','last','event','serial'].entries())assert.equal(await d.n(k),value[i],k);
  for(const [k,off] of [['shapes',24],['orient',32],['target',40]])assert.deepEqual(await d.list(k),value.slice(off,off+ref.count));
 }
 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 for(const [w,h] of sizes){
  const {page,root,lcd,d,advance,hold,errors}=await harness(w,h,'?short&seed=0'+(w===390?'&untimed':''));
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06,'2:1 LCD '+w);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-shape-lang'),'2');
  for(const k of [1,2,4,8,16,32]){
   const b=await root.locator('[data-shape-control="'+k+'"]').boundingBox();
   assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+w+' '+k);
   assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible '+w+' '+k);
  }
  const ref=createShape(0,true,0);await verifyNative(d,ref);
  await d.press(2);await d.want('cursor',1);await d.want('moves',0);assert.equal((await state(page)).found,0);
  await d.press(1);await d.want('cursor',0);
  if(w===390){
   const before=await d.read('orient');await advance(47000);await d.want('phase',0);assert.equal(await d.read('orient'),before);
   await setButton(page,'cut');await d.want('cut',0);await d.want('phase',0);
   await setButton(page,'pause');const release=await hold('z');await advance(200);await release();await d.want('moves',0);
   await setButton(page,'pause');await root.evaluate(e=>e.focus());
  }
  await d.partial(2);await d.want('cursor',2);await d.want('moves',2);await d.want('matched',2);await d.want('remaining',4);await d.want('phase',0);
  assert.equal((await state(page)).found,1);
  if(w===844&&proof){
   const img=await sharp(await raw(lcd)).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   await writeFile(join(proof,'lab--pocket-shape-rotation-atelier.webp'),img);
   await page.screenshot({path:join(proof,'shape-real-gameplay-'+engine+'.png')});
  }
  const baseImage=await raw(lcd);await setButton(page,'lang');assert.equal(await lcd.getAttribute('data-shape-lang'),'1');assert.notDeepEqual(await raw(lcd),baseImage);
  assert.match(await root.locator('figcaption').innerText(),/D-pad/i);
  await setButton(page,'lang');assert.equal(await lcd.getAttribute('data-shape-lang'),'0');await setButton(page,'lang');assert.equal(await lcd.getAttribute('data-shape-lang'),'2');
  assert.doesNotMatch(await root.locator('figcaption').innerText(),/[\u3400-\u9fff]/);
  await setButton(page,'ink');assert.notDeepEqual(await raw(lcd),baseImage);await setButton(page,'ink');
  await root.evaluate(e=>e.focus());await d.win();await d.want('stars',3);await d.want('score',280);assert.deepEqual(await state(page),{found:1,ends:[true],scores:[280],audio:0});
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),shapeSave),null);assert.deepEqual(errors,[]);
  if(proof&&w===390)await page.screenshot({path:join(proof,'shape-'+engine+'-390.png')});
  if(proof&&w===844)await page.screenshot({path:join(proof,'shape-'+engine+'-844.png')});
  await page.close();console.log('PASS real five-size controls, 2:1 LCD, all three languages, short win, silence '+w+'x'+h);
 }
 for(let seed=0;seed<8;seed++){
  const v=await harness(844,390,'?short&seed='+seed,false);await verifyNative(v.d,createShape(0,true,seed));await v.d.win();await v.d.want('score',280);assert.deepEqual((await state(v.page)).ends,[true]);await v.page.close();
  const n=await harness(390,844,'?short&seed='+seed,true);await n.d.lose();assert.deepEqual(await state(n.page),{found:1,ends:[false],scores:[],audio:0});await n.page.close();
 }
 console.log('PASS all eight short variants real optimal win and true rotation exhaustion');
 const cutoff=await harness(390,844,'?short',false);await cutoff.d.press(2);await cutoff.d.want('moves',0);await setButton(cutoff.page,'cut');await cutoff.d.want('phase',3);assert.deepEqual(await state(cutoff.page),{found:0,ends:[],scores:[],audio:0});await cutoff.page.close();
 const cutoff2=await harness(844,390,'?short',false);await cutoff2.d.partial(1);await setButton(cutoff2.page,'cut');await cutoff2.d.want('phase',3);assert.deepEqual(await state(cutoff2.page),{found:1,ends:[],scores:[],audio:0});await cutoff2.page.close();
 const lateLose=await harness(390,844,'?short&untimed',false);await lateLose.advance(47500);await setButton(lateLose.page,'cut');await lateLose.d.lose();assert.deepEqual((await state(lateLose.page)).ends,[false]);await lateLose.page.close();
 console.log('PASS ordinary cutoff no duplicate child callback, untimed true delayed win and loss');
 const full=await harness(1280,800,'',false),{page,root,d}=full;
 await d.want('scene','title');assert.match(await root.locator('footer').innerText(),/darekbx.*Arduboy Match-The-Shape/i);
 await d.press(16);await d.want('scene','levels');await d.press(16);await d.want('scene','field');
 await d.lose();await d.press(16);await d.want('phase',0);await d.want('moves',0);assert.deepEqual(d.list?await d.list('orient'):[],createShape(0,false,0).parts.map(p=>p.current));
 const scores=[];
 for(let i=0;i<8;i++){
  await d.want('stage',i);await verifyNative(d,createShape(i,false,0));
  await d.win();await d.want('stars',3);scores.push(await d.n('score'));
  await d.want('open',Math.min(i+2,8));
  const record=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),shapeSave);
  assert.equal(record.open,Math.min(i+2,8));assert.deepEqual(record.stars,Array.from({length:8},(_,j)=>j<=i?3:0));
  assert.deepEqual(record.scores,Array.from({length:8},(_,j)=>scores[j]??0));assert.equal(record.best,Math.max(...scores));
  await d.press(16);
 }
 await d.want('scene','complete');assert.equal((await state(page)).audio,0);assert.deepEqual(full.errors,[]);
 await page.reload();await root.locator('[data-shape-control="16"]:enabled').waitFor({timeout:12000});await d.want('scene','title');await d.want('open',8);await d.want('best',370);
 await root.evaluate(e=>e.focus());await d.press(16);await d.want('scene','levels');await d.want('stage',7);
 await page.close();console.log('PASS genuine full eight boards, prior failure/retry, exact progression/star/score save and reload');
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
