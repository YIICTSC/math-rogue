import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {wheelDriver} from './fixtures/elastic-wheel-lab-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'wheel-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/elastic-wheel-lab/',proof=process.env.WHEEL_PROOF??'wheel-proof';
const saveKey='learning-rogue:elastic-wheel-lab:v1';
const src=[
 "import React,{useState,useEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {ElasticWheelLab} from './src/mini-games/after-school-rush/pocket/elastic-wheel-lab/ElasticWheelLab';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.wheelProof={found:0,ends:[],scores:[],audio:0};",
 "const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...a){window.wheelProof.audio++;return orig.apply(this,a);};",
 "function App(){const [lang,L]=useState('JAPANESE'),[ink,I]=useState('original'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player><ElasticWheelLab embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} onPlayable={()=>window.wheelProof.found++} onTrialEnd={short?(v)=>window.wheelProof.ends.push(v):undefined} onScore={n=>window.wheelProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/elastic-wheel-lab/'+n,[(n==='core.wasm'&&process.env.WHEEL_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:fixed;top:0;left:0;z-index:5;display:flex;gap:2px}.qa-tools button{font-size:9px;padding:1px;height:15px}a{color:inherit}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});let browser;
try{
 browser=process.env.WHEEL_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));
  await page.goto(base+flags);const root=page.locator('.elastic-wheel-lab');
  for(let i=0;i<60&&!await root.getAttribute('data-wheel-scene');i++)await page.clock.runFor(40);
  assert.ok(await root.getAttribute('data-wheel-scene'));await page.evaluate(()=>document.fonts.ready.then(()=>true));
  return {page,root,d:await wheelDriver(page,root),errors};
 }
 const state=p=>p.evaluate(()=>window.wheelProof);
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
  const {page,root,d,errors}=await harness(width,height,'?short&host');
  const c=await root.locator('canvas').boundingBox();assert.ok(c&&Math.abs(c.width/c.height-2)<.035,'LCD not 2:1');assert.ok(c.x>=0&&c.y>=0&&c.x+c.width<=width+1&&c.y+c.height<=height+1);
  for(const k of [1,2,4,8,16,32]){let b=await root.locator('[data-wheel-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'control '+k+' not visible/44px');}
  await page.screenshot({path:join(proof,width+'x'+height+'-short.png')});assert.equal(await d.attr('stage'),8);
  if(width===390){
   const before=await root.locator('canvas').evaluate(c=>c.toDataURL());for(const lang of [2,1,0]){await page.locator('#lang').click();await d.tick(2);assert.equal(await root.locator('canvas').getAttribute('data-wheel-lang'),String(lang));}await page.locator('#ink').click();await d.tick();assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),before);
   await root.focus();await d.configure(1,1,1);await d.fire(20);while(await d.attr('x')<60*256)await d.tick();assert.equal(await d.attr('mode'),2);assert.ok((await d.attr('hits'))&1);const data=await root.locator('canvas').evaluate(c=>c.toDataURL());const png=Buffer.from(data.split(',')[1],'base64');const thumbPath=join(proof,'yard--pocket-elastic-wheel-lab.webp');await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(thumbPath);
   const source=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true}),scaled=await sharp(thumbPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([source.info.width,source.info.height,source.info.channels],[128,64,4]);assert.deepEqual([scaled.info.width,scaled.info.height,scaled.info.channels],[256,128,4]);for(let y=0;y<128;y++)for(let x=0;x<256;x++){const si=(Math.floor(y/2)*128+Math.floor(x/2))*4,di=(y*256+x)*4;for(let c=0;c<4;c++)assert.equal(scaled.data[di+c],source.data[si+c],'nearest 2x pixel changed');}
  }
  if(width===320){await root.locator('[data-wheel-control="8"]').tap();await d.tick(2);assert.equal(await d.attr('row'),1);await root.locator('[data-wheel-control="16"]').tap();await d.tick(3);assert.equal(await d.attr('mode'),2);assert.equal(await d.attr('spent'),1);assert.ok(await d.attr('x')>0);}
  assert.deepEqual(errors,[]);assert.equal((await state(page)).audio,0);await page.close();
 }
 {const {page,root,d,errors}=await harness(390,844,'?short&host');await root.focus();assert.equal(await d.win(),1);let p=await state(page);assert.deepEqual(p.ends,[true]);assert.equal(p.scores.length,1);assert.equal(p.found,1);await d.tick(100);assert.deepEqual((await state(page)).ends,[true]);assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),null);assert.deepEqual(errors,[]);await page.close();}
 {const {page,root,d}=await harness(844,390,'?short&host');await root.focus();await d.tick(1080);assert.equal(await d.attr('phase'),0);assert.ok(await d.attr('age')>=1000);assert.equal(await d.win(),1);assert.deepEqual((await state(page)).ends,[true]);await page.close();}
 {const {page,root,d}=await harness(390,844,'?short&host');await root.focus();await d.configure(1,1,1);await d.fire(20);while(await d.attr('x')<60*256)await d.tick();const a=await d.attr('spent');await d.hold(16,true);await d.hold(32,true);await d.hold(2,true);assert.equal(await d.finish(),1);await d.hold(16,false);await d.hold(32,false);await d.hold(2,false);assert.equal(await d.attr('spent'),a);assert.equal(await d.attr('hits'),3);assert.deepEqual((await state(page)).ends,[true]);await page.close();}
 for(const loss of ['short','miss']){
  const {page,root,d}=await harness(568,320,'?short&host');await root.focus();assert.equal(await d.loss(loss),2);assert.equal(await d.attr('reason'),loss==='short'?1:2);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual((await state(page)).scores,[]);await page.close();
 }
 {const {page,root,d}=await harness(320,568,'?short&host');await root.focus();await d.hold(16,true);await d.tick(8);assert.equal(await d.attr('mode'),1);await page.locator('#pause').click();await d.hold(16,false);await d.tick(4);const age=await d.attr('age');await d.tick(100);assert.equal(await d.attr('age'),age);assert.equal(await d.attr('spent'),0);assert.equal(await d.attr('mode'),0);await page.locator('#pause').click();await page.locator('#cut').click();await d.tick(4);assert.equal(await d.attr('phase'),3);assert.equal(await d.attr('age'),age);assert.deepEqual((await state(page)).scores,[]);await page.close();}
 {const {page,root,d,errors}=await harness(844,390);await root.focus();for(let stage=0;stage<8;stage++){
  assert.equal(await d.win(),1,'full stage '+stage);assert.equal(await d.attr('stage'),stage);
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(saved.open,Math.min(8,stage+2));assert.ok(saved.distances[stage]>=await d.attr('target'));assert.ok(saved.best>0);assert.equal(saved.attempts[stage],1);await d.push(16);
 }
 assert.equal(await d.scene(),'complete');await page.reload();for(let i=0;i<70&&!await root.getAttribute('data-wheel-scene');i++)await d.tick(2);await root.focus();await d.push(16);assert.equal(await d.scene(),'levels');assert.equal(await d.attr('open'),8);assert.equal(await d.attr('stage'),7);
 assert.deepEqual(errors,[]);assert.equal((await state(page)).audio,0);await page.close();}
 console.log('Browser proof passed: 5 viewports, actual controls/touch, passive rolls/markers, 3 attempts/2 loss reasons, untimed, charge cancellation on pause, host cutoff, full8, save/reload, language, mono, silent, nearest 2x exact gameplay thumbnail'); 
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
