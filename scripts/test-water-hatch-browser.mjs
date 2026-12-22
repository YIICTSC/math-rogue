import {hatchDriver,hatchSave} from './fixtures/water-stop-hatches-rush-driver.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

import {build} from 'esbuild';
import {chromium} from 'playwright';

import {writeFile} from 'node:fs/promises';
import sharp from 'sharp';

const work=await mkdtemp(join(tmpdir(),'water-hatch-proof-')),proof=process.env.HATCH_PROOF;
const sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/water-stop-hatches/';
const saveKey='learning-rogue:water-stop-hatches:v1';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {WaterStopHatches} from './src/mini-games/after-school-rush/pocket/water-stop-hatches/WaterStopHatches';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.hatchProof={found:0,ends:[],scores:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.hatchProof.level})),nodes=[];const original=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "window.hatchSet=n=>{window.hatchProof.level=n;scope.refresh();};",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return original.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.hatchProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{scope.setAudible(!pause&&!cut);},[pause,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>I(!ink)}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><WaterStopHatches embedded={short} palette={ink?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')}",
 "onPlayable={()=>window.hatchProof.found++} onTrialEnd={short?n=>window.hatchProof.ends.push(n):undefined} onScore={n=>window.hatchProof.scores.push(n)} getSfxLevel={()=>window.hatchProof.level}/>",
 "</PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/water-stop-hatches/'+n,[(n.endsWith('wasm')&&process.env.HATCH_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;

try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function harness(width,height,flags='',touch=width<=930){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');
  await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));
  await page.goto(base+flags);
  await page.evaluate(async()=>{await document.fonts.ready});
  const root=page.locator('.water-stop-hatches');
  for(let i=0;i<60&&!await root.getAttribute('data-hatch-scene');i++)await page.clock.runFor(35);
  assert.ok(await root.getAttribute('data-hatch-scene'));
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return ()=>page.keyboard.up(key);};
  const reach=async(fn,name)=>{for(let i=0;i<135;i++){if(await fn())return;await advance(35);}throw Error(name);};
  const tapControl=touch?mask=>root.locator('[data-hatch-control="'+mask+'"]').tap({timeout:2400}):undefined;
  const driver=hatchDriver({host:root,advance,hold,reach,tapControl});
  return {page,root,advance,hold,reach,driver,errors};
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const {page,root,advance,driver:d,errors}=await harness(w,h,'?short&host');
  const lcd=root.locator('canvas'), geom=await lcd.boundingBox();assert.ok(geom&&Math.abs(geom.width/geom.height-2)<.06);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');
  assert.match((await lcd.getAttribute('aria-label'))??'',/きゅうすいびん/);
  for(const k of [1,2,4,8,16,32]){
    const b=await root.locator('[data-hatch-control="'+k+'"]').boundingBox();
    assert.ok(b&&b.width>=43.9&&b.height>=43.9,'touch width '+k+' at '+w);
    assert.ok(b.x>=-1&&b.x+b.width<=w+1&&b.y>=-1&&b.y+b.height<=h+1,'visible controls '+k+' at '+w);
  }
  assert.equal(await d.n('left'),-1);
  if(w===390){
    await advance(19000);
    assert.equal(await d.n('phase'),0);assert.equal(await d.n('done'),0);
    const age=await d.n('age');
    await page.locator('#pause').evaluate(b=>b.click());await advance(600);assert.equal(await d.n('age'),age);
    await page.locator('#pause').evaluate(b=>b.click());
  }
  await d.solve(async()=>{
   if(w!==844||!proof)return;
   for(let i=0;i<55&&await d.n('flow')<12;i++)await advance(17);
   assert.equal(await d.n('flow'),12);
   assert.equal(await d.n('docked'),1);assert.equal(await d.n('filling'),1);
   assert.ok(await d.n('north')>0&&await d.n('south')>0&&await d.n('done')===0);
   // Capture at the first frame of the identical, deterministic two-tank state
   // by preserving all actual canvas pixels at the verified engine frame.
   const raw=await lcd.evaluate(c=>c.toDataURL().split(',')[1]);
   const data=await sharp(Buffer.from(raw,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   await writeFile(join(proof,'yard--pocket-water-stop-hatches.webp'),data);
   await page.screenshot({path:join(proof,'water-stop-hatches-landscape.png')});
  });
  assert.deepEqual(await page.evaluate(()=>[window.hatchProof.found,window.hatchProof.ends]),[1,[true]]);
  if(w===390&&proof)await page.screenshot({path:join(proof,'water-stop-hatches-portrait.png')});
  assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,advance,driver:d}=await harness(1280,800);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await root.evaluate(e=>e.focus());await d.press('z');await d.press('z');
  await d.solve();
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),hatchSave);
  const v=await save();assert.equal(v.open,2);assert.ok(v.best>=200);
  const voices=()=>page.evaluate(()=>window.hatchProof.voices.length);
  assert.ok(await voices()>0,'original sound played during a route');
  await page.reload();for(let i=0;i<50&&!await root.getAttribute('data-hatch-scene');i++)await advance(35);
  assert.deepEqual(await save(),v);assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await root.evaluate(e=>e.focus());await d.press('z');await d.press('z');await d.want('room',1);
  await d.park();await page.evaluate(()=>window.hatchSet(0));await advance(65);const silent=await voices();
  await d.load();await advance(100);assert.equal(await voices(),silent,'global volume zero');
  await page.evaluate(()=>window.hatchSet(.6));await advance(65);
  await d.press('x');await d.press('x');await advance(100);
  assert.ok(await voices()>silent,'global sound restored');
  await page.locator('header button[aria-pressed]').evaluate(b=>b.click());const quiet=await voices();
  await root.evaluate(e=>e.focus());await d.press('x');await advance(100);assert.equal(await voices(),quiet,'local mute');
  const lcd=root.locator('canvas'),before=await lcd.evaluate(c=>c.toDataURL());
  await page.locator('#lang').evaluate(b=>b.click());await advance(40);assert.match((await lcd.getAttribute('aria-label'))??'',/Water Stop/);
  const eng=await lcd.evaluate(c=>c.toDataURL());assert.notEqual(before,eng,'English exists inside LCD');
  await page.locator('#ink').evaluate(b=>b.click());await advance(40);assert.notEqual(eng,await lcd.evaluate(c=>c.toDataURL()));
  await page.close();
 }
 {
  const {page,advance,driver:d}=await harness(568,320,'?short&host');
  await advance(46000);assert.equal(await d.n('phase'),0);
  for(let i=1;i<=3;i++){await d.park();await d.spill();await d.want('spills',i);}
  await d.want('phase',2);
  assert.deepEqual(await page.evaluate(()=>[window.hatchProof.found,window.hatchProof.ends]),[0,[false]]);
  await page.close();
 }
 {
  const {page,advance,driver:d}=await harness(844,390,'?short');
  assert.ok(await d.n('left')>0);
  await advance(46000);await d.want('phase',3);
  assert.deepEqual(await page.evaluate(()=>[window.hatchProof.found,window.hatchProof.ends]),[0,[false]]);
  await page.close();
 }
 console.log('Water Stop Hatches: 7 genuine cabinet browser cases, touch both orientations, 5 viewport touch target/safe LCD checks, real phase wins/spills/no-clock/timeout, stage 2 resume, mixed master/local sound and JP/EN LCD.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
