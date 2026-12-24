import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {pulseDriver,pulseKeys,pulseSave,pulseFullPaths,pulseFullAges,pulseFullScores} from './fixtures/obs-pulse-reversal-rush-driver.mjs';
const prefix='/math-rogue/',asset='public/arcade/obs-pulse-reversal/',thumb='public/sprites/after-school-rush/gameplay-thumbs/yard--pocket-obs-pulse-reversal.webp';
const source=[
 "import React,{useState} from 'react';import {createRoot} from 'react-dom/client';",
 "import {ObsPulseReversal} from './src/mini-games/after-school-rush/pocket/obs-pulse-reversal/ObsPulseReversal';",
 "import {pulseLcdWords,hasPulseKana} from './src/mini-games/after-school-rush/pocket/obs-pulse-reversal/pulseDraw';",
 "const q=new URLSearchParams(location.search),v={seen:[],ends:[],scores:[],audio:0,missing:pulseLcdWords.filter(x=>!hasPulseKana(x))};window.pulseProof=v;",
 "const A=window.AudioContext||window.webkitAudioContext;if(A?.prototype.createOscillator){const orig=A.prototype.createOscillator;A.prototype.createOscillator=function(...a){v.audio++;return orig.apply(this,a);};}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){v.audio++;return play.apply(this,a);};",
 "function App(){",
 "const [open,O]=useState(true),[dead,D]=useState(false),[paused,P]=useState(false),[language,L]=useState(q.has('en')?'ENGLISH':q.has('ja')?'JAPANESE':'HIRAGANA'),[palette,C]=useState(q.has('mono')?'original':'pocket');",
 "window.pulseDead=()=>D(true);window.pulsePaused=P;window.pulseLanguage=L;window.pulsePalette=C;",
 "const short=q.has('trial');",
 "return <section data-asr-full-player>{open?<ObsPulseReversal embedded={short} hostOwnsDeadline={short} untimedTrial={q.has('untimed')} trialSeed={q.has('mirror')?1:0}",
 "hostTimedOut={dead} paused={paused} palette={palette} languageMode={language} onBack={()=>O(false)}",
 "onPlayable={()=>v.seen.push(document.querySelector('canvas')?.getContext('2d')?.getImageData(3,3,1,1).data[3])}",
 "onTrialEnd={short?n=>v.ends.push(n):undefined} onScore={n=>v.scores.push(n)}/>:<button id='reopen' onClick={()=>O(true)}>Library / reopen</button>}</section>;",
 "}createRoot(document.getElementById('app')).render(<App/>);"
].join('\n');
const bundle=await build({write:false,bundle:true,format:'esm',platform:'browser',outfile:'pulse-proof.js',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)},stdin:{loader:'tsx',resolveDir:process.cwd(),contents:source}});
const all=new Map(bundle.outputFiles.map(o=>[prefix+o.path.split('/').at(-1),[o.contents,o.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])all.set(prefix+'arcade/obs-pulse-reversal/'+f,[await readFile(f==='core.wasm'&&process.env.PULSE_TEMP_WASM?process.env.PULSE_TEMP_WASM:asset+f),f.endsWith('wasm')?'application/wasm':'text/plain; charset=utf-8']);
all.set(prefix,['<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="pulse-proof.css"><style>body{margin:0;background:#243958;color:white}#app{min-height:100dvh;display:grid;align-content:center}button{color:inherit}</style><div id="app"></div><script type="module" src="pulse-proof.js"></script></html>','text/html; charset=utf-8']);
const server=createServer((req,res)=>{const value=all.get(new URL(req.url,'http://localhost').pathname);if(!value){res.statusCode=404;return res.end();}res.setHeader('content-type',value[1]);res.end(value[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+prefix;
const engine=process.env.PULSE_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.PULSE_PROOF,hash=x=>createHash('sha256').update(x).digest('hex');
let browser;
try{
 browser=await (engine==='webkit'?webkit.launch({executablePath:process.env.PULSE_WEBKIT_PATH}):chromium.launch({executablePath:process.env.CHROMIUM_PATH}));
 if(proof)await mkdir(proof,{recursive:true});
 async function open(w,h,params,touch=false){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[],audioRequests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(/\.(?:mp3|ogg|wav)(?:$|\?)/i.test(q.url()))audioRequests.push(q.url());});
  const clock=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:clock});await page.clock.pauseAt(new Date(clock.getTime()+1000));
  const root=page.locator('.obs-pulse-reversal'),a=ms=>page.clock.runFor(ms),read=k=>root.getAttribute('data-pulse-'+k);
  async function reach(check,label){for(let i=0;i<850;i++){if(await check())return;await a(8);}assert(await check(),engine+' '+w+'×'+h+' '+label);}
  const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
  await page.goto(base+params,{waitUntil:'domcontentloaded'});await root.waitFor();await want('scene',params.includes('trial')?'field':'title');
  async function tap(k){if(touch)await root.locator('[data-pulse-control="'+k+'"]').tap();else{await root.focus();await page.keyboard.press(pulseKeys[k]);}}
  const driver=pulseDriver({host:root,reach,advance:a,tap});
  return {page,root,a,tap,reach,want,...driver,close:async()=>{assert.deepEqual(errors,[]);assert.deepEqual(audioRequests,[]);assert.equal(await page.evaluate(()=>window.pulseProof.audio),0);await page.close();}};
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1363,936]]){
  const x=await open(w,h,'?trial&untimed'+(w===390?'&mirror':''),w<1000),canvas=x.root.locator('canvas'),bounds=await canvas.boundingBox();
  assert(bounds&&Math.abs(bounds.width/bounds.height-2)<.04&&bounds.x>=0&&bounds.x+bounds.width<=w+.1&&bounds.y>=0&&bounds.y+bounds.height<=h+.1,JSON.stringify(bounds));
  assert.deepEqual(await x.page.evaluate(()=>window.pulseProof.missing),[]);assert.deepEqual(await x.page.evaluate(()=>window.pulseProof.seen),[255]);assert.deepEqual(await x.page.evaluate(()=>window.pulseProof.ends),[]);
  for(const el of await x.root.locator('[data-pulse-control]').all())assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return b.width>=44&&b.height>=44&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'44px+ accessible control');
  await x.want('left',-1);await x.want('untimed',1);
  if(w===320){
   await x.page.evaluate(()=>window.pulsePaused(true));await x.a(100);const age=await x.n('age');await x.tap(16);await x.a(44000);assert.equal(await x.n('age'),age);await x.want('phase',0);assert.deepEqual(await x.page.evaluate(()=>window.pulseProof.ends),[]);
   await x.page.evaluate(()=>window.pulsePaused(false));
  }
  if(w===844){
   await x.thumb();
   const pixels=await canvas.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
   const webp=await sharp(Buffer.from(pixels),{raw:{width:128,height:64,channels:4}}).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const m=await sharp(webp).metadata();assert.equal(m.width,256);assert.equal(m.height,128);
   if(process.env.PULSE_VERIFY_THUMB==='1')assert.deepEqual(webp,await readFile(thumb));
   if(proof){await writeFile(join(proof,'yard--pocket-obs-pulse-reversal.webp'),webp);await x.page.screenshot({path:join(proof,'pulse-844x390.png')});}
   console.log(engine+' actual moving optics LCD '+webp.length+'B '+hash(webp));
   // Freeze the true active state so language/palette changes cannot alter it.
   await x.page.evaluate(()=>window.pulsePaused(true));await x.a(8);
   const image=await canvas.evaluate(c=>c.toDataURL()),age=await x.n('age'),delivered=await x.n('delivered');
   await x.page.evaluate(()=>{window.pulseLanguage('ENGLISH');window.pulsePalette('original');});await x.a(80);
   assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),image);assert.equal(await x.n('age'),age);assert.equal(await x.n('delivered'),delivered);
   await x.page.evaluate(()=>{window.pulseLanguage('JAPANESE');window.pulsePalette('pocket');});await x.a(80);
   assert.equal(await x.n('age'),age);await x.page.evaluate(()=>window.pulsePaused(false));await x.seek(143);
  }else await x.win();
  await x.want('phase',1);await x.want('delivered',2);await x.want('score',290);assert.deepEqual(await x.page.evaluate(()=>window.pulseProof.ends),[true]);assert.deepEqual(await x.page.evaluate(()=>window.pulseProof.scores),[290]);
  await x.a(1800);assert.deepEqual(await x.page.evaluate(()=>window.pulseProof.ends),[true]);assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),pulseSave),null);await x.close();
 }
 const loss=await open(390,844,'?trial&untimed&mono',true);await loss.lose();await loss.want('phase',2);assert.deepEqual(await loss.page.evaluate(()=>window.pulseProof.ends),[false]);await loss.close();
 const busy=await open(568,320,'?trial',true);const t=await busy.n('age')+3;await busy.edgeAt(t);await busy.edgeAt(t+1);await busy.want('slots',2);const direction=await busy.n('direction');await busy.edgeAt(t+2);await busy.want('rejected',1);assert.equal(await busy.n('direction'),direction);assert.equal(await busy.n('accepted'),2);
 await busy.page.evaluate(()=>window.pulseDead());await busy.a(120);await busy.want('phase',3);await busy.want('cut',1);assert.deepEqual(await busy.page.evaluate(()=>window.pulseProof.ends),[]);await busy.close();
 const full=await open(1363,936,'?en');await full.tap(16);await full.want('scene','select');await full.tap(16);await full.want('scene','field');await full.want('age',0);
 for(let i=0;i<8;i++){
  await full.want('stage',i);await full.want('phase',0);await full.want('age',0);
  if(i===0){
   await full.tap(32);await full.want('pause',1);const pausedAt=await full.n('age');await full.a(1500);assert.equal(await full.n('age'),pausedAt);await full.tap(64);await full.want('pause',0);
  }
  await full.path(pulseFullPaths[i],pulseFullAges[i]);await full.want('phase',1);await full.want('score',pulseFullScores[i]);await full.want('open',Math.min(8,i+2));
  const saved=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),pulseSave);assert.equal(saved.cleared[i],true);assert.equal(saved.best[i],pulseFullScores[i]);
  if(i<7){await full.tap(16);await full.want('stage',i+1);await full.want('age',0);}
 }
 const stored=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),pulseSave);assert.deepEqual(stored,{v:1,open:8,cleared:Array(8).fill(true),best:pulseFullScores});
 assert.deepEqual(await full.page.evaluate(()=>window.pulseProof.scores),pulseFullScores);
 await full.root.getByRole('button',{name:'Back',exact:true}).click();await full.page.locator('#reopen').click();await full.want('scene','title');assert.deepEqual(await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),pulseSave),stored);
 await full.tap(16);await full.want('scene','select');await full.want('stage',7);await full.close();
 console.log('PASS '+engine+' five viewport sizes/physical inputs, actual 2:1 LCD, three-language and palette without reset, untimed 44s active host pause/resume, mirror short wins, damage loss, optical slot refusal, host cutoff, eight true full course clears/reopen, no audio requests.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}

