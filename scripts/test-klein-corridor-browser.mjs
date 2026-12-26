import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {kleinDriver} from './fixtures/klein-corridor-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'klein-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/klein-corridor-trail/',proof=process.env.KLEIN_PROOF??'klein-proof';
const saveKey='learning-rogue:klein-corridor-trail:v1';
const src=[
 "import React,{useState,useEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {KleinCorridorTrail} from './src/mini-games/after-school-rush/pocket/klein-corridor-trail/KleinCorridorTrail';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.kleinProof={found:0,ends:[],scores:[],audio:0};",
 "const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...a){window.kleinProof.audio++;return orig.apply(this,a);};",
 "function App(){const [lang,L]=useState('JAPANESE'),[ink,I]=useState('original'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player><KleinCorridorTrail embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} onPlayable={()=>window.kleinProof.found++} onTrialEnd={short?(v)=>window.kleinProof.ends.push(v):undefined} onScore={n=>window.kleinProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/klein-corridor-trail/'+n,[(n==='core.wasm'&&process.env.KLEIN_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:fixed;top:0;left:0;z-index:5;display:flex;gap:2px}.qa-tools button{font-size:9px;padding:1px;height:15px}a{color:inherit}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});let browser;
try{
 browser=process.env.KLEIN_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));
  await page.goto(base+flags);const root=page.locator('.klein-corridor-trail');
  for(let i=0;i<60&&!await root.getAttribute('data-klein-scene');i++)await page.clock.runFor(40);
  assert.ok(await root.getAttribute('data-klein-scene'));await page.evaluate(()=>document.fonts.ready.then(()=>true));
  return {page,root,d:await kleinDriver(page,root),errors};
 }
 const state=p=>p.evaluate(()=>window.kleinProof);
 const pngs=[];
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
  const {page,root,d,errors}=await harness(width,height,'?short&host');
  const c=await root.locator('canvas').boundingBox();assert.ok(c&&Math.abs(c.width/c.height-2)<.035,'LCD not 2:1');assert.ok(c.x>=0&&c.y>=0&&c.x+c.width<=width+1&&c.y+c.height<=height+1);
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-klein-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'control '+k+' not visible/44px');}
  assert.equal(await d.attr('stage'),8);assert.equal(await d.attr('mode'),0);
  await page.screenshot({path:join(proof,width+'x'+height+'-short.png')});
  if(width===390){
   const before=await root.locator('canvas').evaluate(c=>c.toDataURL());
   for(const lang of [2,1,0]){await page.locator('#lang').click();await d.tick(2);assert.equal(await root.locator('canvas').getAttribute('data-klein-lang'),String(lang));}
   await page.locator('#ink').click();await d.tick(2);assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),before);
   await root.locator('[data-klein-control="32"]').tap();await d.tick(2);assert.equal(await d.attr('guide'),0);
   await root.locator('[data-klein-control="32"]').tap();await d.tick(2);assert.equal(await d.attr('guide'),1);
   await root.locator('[data-klein-control="16"]').tap();await d.tick(2);assert.equal(await d.attr('mode'),1);
  }else{await root.focus();await d.start();}
  await d.leg(2,3);
  assert.equal(await d.attr('head-x'),0);assert.equal(await d.attr('head-y'),5);assert.equal(await d.attr('mirror'),1);assert.equal(await d.attr('orient'),1);assert.equal(await d.attr('collected'),1);assert.equal(await d.attr('length'),4);
  if(width===390){
   const canvas=root.locator('canvas'),data=await canvas.evaluate(c=>c.toDataURL()),png=Buffer.from(data.split(',')[1],'base64'),thumbPath=join(proof,'yard--pocket-klein-corridor-trail.webp');
   await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(thumbPath);
   const source=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true}),scaled=await sharp(thumbPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.deepEqual([source.info.width,source.info.height,source.info.channels],[128,64,4]);assert.deepEqual([scaled.info.width,scaled.info.height,scaled.info.channels],[256,128,4]);
   for(let y=0;y<128;y++)for(let x=0;x<256;x++){const si=(Math.floor(y/2)*128+Math.floor(x/2))*4,di=(y*256+x)*4;for(let k=0;k<4;k++)assert.equal(scaled.data[di+k],source.data[si+k],'nearest-neighbor source mismatch');}
   await page.screenshot({path:join(proof,'390x844-mirror-play.png')});
   /* Turn using the real touch button, then observe the next two steps. */
   const target=await d.attr('steps')+2;await root.locator('[data-klein-control="4"]').tap();await d.tick();await d.advanceTo(target);
  }else await d.leg(4,2);
  assert.equal(await d.attr('collected'),2);await d.leg(2,4);assert.equal(await d.attr('phase'),1);assert.equal(await d.attr('collected'),3);
  const v=await state(page);assert.deepEqual(v.ends,[true]);assert.equal(v.found,1);assert.equal(v.scores.length,1);assert.equal(v.audio,0);assert.deepEqual(errors,[]);assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),null);
  await d.tick(10);assert.deepEqual((await state(page)).ends,[true]);await page.close();
 }
 for(const [kind,reason] of [['post',2],['self',1]]){
  const {page,root,d,errors}=await harness(844,390,'?short&host');await root.focus();assert.equal(await d.loss(kind),2);assert.equal(await d.attr('reason'),reason);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual((await state(page)).scores,[]);assert.equal((await state(page)).audio,0);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(390,844,'?short&host');
  await page.clock.runFor(46000);assert.ok(await d.attr('age')>1200);assert.equal(await d.attr('mode'),0);assert.equal(await d.attr('phase'),0);await root.focus();assert.equal(await d.win(),1);assert.deepEqual((await state(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(390,844,'?short');
  await page.clock.runFor(41500);assert.equal(await d.attr('phase'),2);assert.equal(await d.attr('reason'),4);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(844,390,'?short&host');
  await root.focus();await d.start();await d.leg(2,3);const step=await d.attr('steps');
  await page.locator('#pause').click();await d.tick(2);const age=await d.attr('age');
  await page.clock.runFor(4000);assert.equal(await d.attr('steps'),step);assert.equal(await d.attr('age'),age);assert.equal(await d.attr('phase'),0);
  await page.locator('#pause').click();await root.focus();await d.leg(4,2);await d.leg(2,4);assert.equal(await d.attr('phase'),1);assert.deepEqual((await state(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(844,390,'?short&host');await root.focus();await d.start();await d.leg(2,2);
  await page.locator('#cut').click();await d.tick(2);const n=await d.attr('steps');await page.clock.runFor(3000);assert.equal(await d.attr('cut'),1);assert.equal(await d.attr('phase'),3);assert.equal(await d.attr('steps'),n);assert.deepEqual((await state(page)).ends,[]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(1280,720);
  assert.equal(await d.scene(),'title');await root.focus();await d.push(16);assert.equal(await d.scene(),'levels');await d.push(16);assert.equal(await d.scene(),'field');
  for(let i=0;i<8;i++){
   assert.equal(await d.attr('stage'),i);assert.equal(await d.win(),1);assert.equal(await d.attr('mirror'),i<4?1:2);if(i>=2)assert.ok(await d.attr('normal')>0);
   const save=JSON.parse(await page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(save.open,Math.min(i+2,8));assert.ok(save.moves[i]>0&&save.scores[i]>0);assert.equal(save.moves.length,8);assert.equal(save.scores.length,8);
   await d.push(16);
  }
  assert.equal(await d.scene(),'complete');assert.equal((await state(page)).scores.length,8);assert.equal((await state(page)).audio,0);
  const save=await page.evaluate(k=>localStorage.getItem(k),saveKey);await page.reload();for(let i=0;i<60&&await d.scene()!=='title';i++)await d.tick();assert.equal(await d.scene(),'title');assert.equal(await d.attr('open'),8);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),save);await root.focus();await d.push(16);assert.equal(await d.scene(),'levels');assert.equal(await d.attr('stage'),7);assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Browser proof passed: 5 viewport sizes, actual touch/keys, real mirrored seam and normal wrap, trail growth, self/post loss, host untimed, native timeout, external pause/cutoff, full8/save/reload, languages/mono, silent, real nearest 2x RGBA thumbnail.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
