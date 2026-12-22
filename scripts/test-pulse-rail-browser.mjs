import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

import {build} from 'esbuild';
import {chromium} from 'playwright';

import {writeFile} from 'node:fs/promises';
import sharp from 'sharp';

const work=await mkdtemp(join(tmpdir(),'pulse-proof-')),proof=process.env.PULSE_PROOF;
const sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/pulse-rail-observatory/';
const saveKey='learning-rogue:pulse-rail-observatory:v1';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {PulseRailObservatory} from './src/mini-games/after-school-rush/pocket/pulse-rail-observatory/PulseRailObservatory';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.pulseProof={found:0,ends:[],scores:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.pulseProof.level})),nodes=[];const original=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "window.pulseSet=n=>{window.pulseProof.level=n;scope.refresh();};",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return original.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.pulseProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{scope.setAudible(!pause&&!cut);},[pause,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>I(!ink)}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><PulseRailObservatory embedded={short} palette={ink?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')}",
 "onPlayable={()=>window.pulseProof.found++} onTrialEnd={short?n=>window.pulseProof.ends.push(n):undefined} onScore={n=>window.pulseProof.scores.push(n)} getSfxLevel={()=>window.pulseProof.level}/>",
 "</PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/pulse-rail-observatory/'+n,[(n.endsWith('wasm')&&process.env.PULSE_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(base+flags);
  const root=page.locator('.pulse-rail-observatory');for(let i=0;i<50&&!await root.getAttribute('data-pulse-scene');i++)await page.clock.runFor(35);
  assert.ok(await root.getAttribute('data-pulse-scene'));
  const val=async k=>Number(await root.getAttribute('data-pulse-'+k));
  const age=()=>val('age'),step=async()=>{const a=await age();for(let i=0;i<3&&await age()===a;i++)await page.clock.runFor(17);};
  return {page,root,val,age,step,errors};
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const {page,root,val,step,run,errors}=await harness(w,h,'?short&host');
  const lcd=root.locator('canvas');assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');
  assert.equal(await val('left'),-1);
  if(w===390){await page.locator('#pause').evaluate(b=>b.click());const a=await val('age');await page.clock.runFor(500);assert.equal(await val('age'),a);await page.locator('#pause').evaluate(b=>b.click());}
  const initialAge=await val('age');
  assert.ok(initialAge<=4,'play clocks remain controllable');
  // Initial QA harness rendering can cover the first no-op frames. The short route never needs
  // reversals: stay upper for the first gate then move to the lower lane before the second gate.
  for(let i=0;i<30&&await val('marked')===0;i++)await step();assert.equal(await val('marked'),1);
  if(proof&&w===844){
   assert.ok(await val('charge')>0&&await val('marked')===1);
   const raw=await lcd.evaluate(c=>c.toDataURL().split(',')[1]);const asset=await sharp(Buffer.from(raw,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   await writeFile(join(proof,'yard--pocket-pulse-rail-observatory.webp'),asset);await page.screenshot({path:join(proof,'pulse-rail-short.png')});
  }
  await page.keyboard.press('x');for(let i=0;i<100&&!await val('phase');i++)await step();
  assert.equal(await val('phase'),1);
  assert.equal(await val('marked'),2);
  assert.deepEqual(await page.evaluate(()=>[window.pulseProof.found,window.pulseProof.ends]),[1,[true]]);
  assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,val,step}=await harness(1280,800);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await root.evaluate(el=>el.focus());
  const click=async k=>{await page.keyboard.press(k);await page.clock.runFor(50);};
  await click('z');await click('z');
  for(let i=0;i<40&&!(await val('marked'));i++)await step();assert.equal(await val('marked'),1);
  await page.keyboard.press('x');for(let i=0;i<40&&await val('marked')<2;i++)await step();assert.equal(await val('marked'),2);
  await page.keyboard.press('x');for(let i=0;i<100&&!await val('phase');i++)await step();
  assert.equal(await val('phase'),1);
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).open,saveKey),2);
  assert.ok((await page.evaluate(()=>window.pulseProof.voices)).length>0,'native audio started');
  await page.reload();
  for(let i=0;i<10;i++)await page.clock.runFor(20);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await root.evaluate(el=>el.focus());
  await click('z');await click('z');assert.equal(await val('room'),1);
  const voices=()=>page.evaluate(()=>window.pulseProof.voices.length);
  await page.evaluate(()=>window.pulseSet(0));const silent=await voices();await click('z');assert.equal(await voices(),silent,'global mute');
  await page.evaluate(()=>window.pulseSet(.6));await click('z');assert.ok(await voices()>silent,'global sound restored');
  await page.locator('header button[aria-pressed]').evaluate(b=>b.click());const local=await voices();await click('z');assert.equal(await voices(),local,'local mute');
  await page.close();
 }
 {
  const {page,val,step}=await harness(568,320,'?short&host');
  for(let i=0;i<700&&!await val('phase');i++)await step();
  assert.equal(await val('phase'),2);
  assert.deepEqual(await page.evaluate(()=>[window.pulseProof.found,window.pulseProof.ends]),[0,[false]]);
  await page.close();
 }
 console.log('Pulse Rail: real cabinet at 5 viewports; honest short win/loss; untimed; full route 1, saved route 2, and scoped SFX.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
