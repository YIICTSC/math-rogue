import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {prismDriver,prismSave,routes} from './fixtures/prism-cargo-driver.mjs';
const proof=process.env.PRISM_PROOF,engine=process.env.PRISM_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'prism-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/prism-cargo-path/';
const src=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PrismCargoPath} from './src/mini-games/after-school-rush/pocket/prism-cargo-path/PrismCargoPath';
const q=new URLSearchParams(location.search),short=q.has('short');
window.prismProof={found:0,ends:[],scores:[],audio:0};
const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.prismProof.audio++;return original.apply(this,a)};
if(window.AudioContext){const create=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.prismProof.audio++;return create.apply(this,a)};}
function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{b.current?.focus();},[]);
 return <><div className="qa-tools"><button type="button" id="lang" onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button type="button" id="ink" onClick={()=>I(!ink)}>INK</button><button type="button" id="pause" onClick={()=>P(!pause)}>STOP</button><button type="button" id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button type="button" id="back" ref={b} data-asr-library-back>Back</button>}
 <PrismCargoPath embedded={short} palette={ink?'pocket':'original'} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} getSfxLevel={()=>0}
 onPlayable={()=>window.prismProof.found++} onTrialEnd={short?n=>window.prismProof.ends.push(n):undefined} onScore={n=>window.prismProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);
`;
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/prism-cargo-path/'+n,[(n.endsWith('wasm')&&process.env.PRISM_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+server.address().port+sub;
 async function harness(w,h,flags='',touch=w<=930){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  let errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(url+flags);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const root=page.locator('.prism-cargo-path');
  await root.locator('[data-prism-control="16"]:enabled').waitFor({timeout:12000});
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name)=>{for(let i=0;i<80;i++){if(await f())return;await advance(17);}throw Error(name+' missing');};
  const tapControl=touch?async mask=>{
   const button=root.locator('[data-prism-control="'+mask+'"]'),box=await button.boundingBox();
   assert.ok(box&&await button.isVisible()&&await button.isEnabled(),'visible enabled real control '+mask);
   // Clock is deliberately paused for deterministic long waits. WebKit locator
   // actionability otherwise waits forever for its two animation frames.
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  }:undefined;
  const d=prismDriver({host:root,advance,hold,reach,tapControl});
  return {page,root,advance,hold,d,errors};
 }
 const proofState=p=>p.evaluate(()=>window.prismProof);
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  console.log(engine+' viewport '+w+'x'+h);
  const {page,root,advance,d,hold,errors}=await harness(w,h,'?short&host');
  const lcd=root.locator('canvas'),g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06,'2:1 LCD '+w);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-prism-lang'),'2');
  for(const k of [1,2,4,8,16,32]){
   const b=await root.locator('[data-prism-control="'+k+'"]').boundingBox();
   assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+w+' '+k);
   assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible '+w+' '+k);
  }
  await d.want('left',-1);await d.want('untimed',1);await d.want('stage',8);await d.want('actions',0);
  await root.evaluate(e=>e.focus());
  if(w===390){
   const grid=await d.read('grid');await advance(47000);await d.want('phase',0);await d.want('actions',0);assert.equal(await d.read('grid'),grid);
   await page.locator('#pause').evaluate(b=>b.click());await advance(34);
   const release=await hold('ArrowRight');await advance(1200);await release();await d.want('actions',0);
   await page.locator('#pause').evaluate(b=>b.click());await root.evaluate(e=>e.focus());
  }
  await d.route(routes[8].win.slice(0,7));await d.want('face',2);await d.want('bridges',0);await d.want('pulses',0);
  const before=await d.read('grid');await d.press(32);await d.want('preview',1);await d.want('reflections',1);await d.want('bridges',0);await d.want('pulses',0);assert.equal(await d.read('grid'),before);
  await d.press(32);await d.want('preview',0);await d.want('rayLength',0);await d.press(16);await d.want('bridges',1);await d.want('pulses',1);await d.want('reflections',1);await d.want('phase',0);
  const cells=(await d.read('grid')).split(',').map(Number);assert.equal(cells[3*16+8],3);
  if(proof&&engine==='chromium'&&w===844){
   await page.locator('#ink').evaluate(b=>b.click());await advance(34);
   const raw=await lcd.evaluate(c=>c.toDataURL().split(',')[1]);
   const img=await sharp(Buffer.from(raw,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   await writeFile(join(proof,'lab--pocket-prism-cargo-path.webp'),img);
   await page.screenshot({path:join(proof,'prism-real-gameplay-'+engine+'.png')});await root.evaluate(e=>e.focus());
  }
  await d.route(routes[8].win.slice(8));await d.want('phase',1);await d.want('bridges',1);await d.want('score',536);
  const after=await lcd.boundingBox();assert.ok(after&&Math.abs(after.y-g.y)<1&&Math.abs(after.x-g.x)<1&&Math.abs(after.width-g.width)<1,'LCD stable across outcome at '+w);
  assert.deepEqual((await proofState(page)).ends,[true]);assert.equal((await proofState(page)).found,1);assert.equal((await proofState(page)).audio,0);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),prismSave),null);
  if(proof&&(w===390||w===844))await page.screenshot({path:join(proof,'prism-'+engine+'-'+w+'.png')});
  assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,advance,errors}=await harness(1280,800);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back','Return focus retained');
  await root.evaluate(e=>e.focus());await d.press(32);await d.want('scene','info');await d.press(16);await d.want('scene','levels');await d.press(16);await d.want('stage',0);
  for(let i=0;i<8;i++){
   await d.want('stage',i);await d.win(i);
   if(i===0){await d.want('score',532);assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),prismSave),{open:2,best:532});}
   if(i===6)await d.want('totalReflections',2);if(i===7)await d.want('totalReflections',4);
   await d.press(16);
  }
  await d.want('scene','complete');const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),prismSave);
  assert.equal(save.open,8);assert.equal(save.best,604);assert.equal((await proofState(page)).scores.length,8);
  await page.reload();await root.locator('[data-prism-control="16"]:enabled').waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),prismSave),save);
  await root.evaluate(e=>e.focus());await d.press(16);await d.press(16);await d.want('stage',7);
  const data=()=>root.locator('canvas').evaluate(c=>c.toDataURL());
  const kana=await data();await d.press(64);await d.want('pause',1);const actions=await d.n('actions');await advance(1200);await d.want('actions',actions);
  await d.press(16);await d.want('pause',0);
  await page.locator('#lang').evaluate(b=>b.click());await advance(34);assert.equal(await root.locator('canvas').getAttribute('data-prism-lang'),'1');const en=await data();assert.notEqual(kana,en);
  await page.locator('#lang').evaluate(b=>b.click());await advance(34);assert.equal(await root.locator('canvas').getAttribute('data-prism-lang'),'0');const ja=await data();assert.notEqual(en,ja);assert.notEqual(ja,kana);
  await page.locator('#ink').evaluate(b=>b.click());await advance(34);assert.notEqual(await data(),ja,'color pixels drawn');
  assert.equal((await proofState(page)).audio,0);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,advance,errors}=await harness(568,320,'?short&host');
  await root.evaluate(e=>e.focus());await d.press(16);await d.want('pulses',1);await d.want('bridges',0);await d.want('phase',0);
  await advance(47000);await d.want('phase',0);await d.lose();
  assert.deepEqual((await proofState(page)).ends,[false]);assert.equal((await proofState(page)).audio,0);
  const actions=await d.n('actions');await advance(5000);await d.want('actions',actions);assert.deepEqual((await proofState(page)).ends,[false]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,advance}=await harness(844,390,'?short');
  await d.want('untimed',0);await d.want('left',-1);
  await page.locator('#cut').evaluate(b=>b.click());await d.want('phase',3);await d.want('cut',1);
  const before=await d.n('actions');await advance(5000);await d.want('actions',before);assert.deepEqual((await proofState(page)).ends,[]);
  assert.ok(await root.locator('[data-prism-control="16"]').isDisabled());await page.close();
 }
 console.log(engine+': 5 real cabinets, 44px touch, light preview no mutation, actual reflected bridge, 8 full clears/record/reload, real canal fall, 47s late Jikkuri clear, host cutoff, 3 LCD languages, mono/color, silence.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
