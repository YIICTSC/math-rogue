import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';

import {writeFile} from 'node:fs/promises';
import sharp from 'sharp';

const work=await mkdtemp(join(tmpdir(),'stamp-proof-')),proof=process.env.STAMP_PROOF;
const sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/beatstamp-workshop/';
const saveKey='learning-rogue:beatstamp-workshop:v1';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {BeatstampWorkshop} from './src/mini-games/after-school-rush/pocket/beatstamp-workshop/BeatstampWorkshop';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.stampProof={found:0,ends:[],scores:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.stampProof.level})),nodes=[];const original=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "window.stampSet=n=>{window.stampProof.level=n;scope.refresh();};",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return original.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.stampProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{scope.setAudible(!pause&&!cut);},[pause,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>I(!ink)}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><BeatstampWorkshop embedded={short} palette={ink?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')}",
 "onPlayable={()=>window.stampProof.found++} onTrialEnd={short?n=>window.stampProof.ends.push(n):undefined} onScore={n=>window.stampProof.scores.push(n)} getSfxLevel={()=>window.stampProof.level}/>",
 "</PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/beatstamp-workshop/'+n,[(n.endsWith('wasm')&&process.env.STAMP_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=process.env.STAMP_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(base+flags);
  const root=page.locator('.beatstamp-workshop');for(let i=0;i<50&&!await root.getAttribute('data-stamp-scene');i++)await page.clock.runFor(35);
  assert.ok(await root.getAttribute('data-stamp-scene'));
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const val=async k=>Number(await root.getAttribute('data-stamp-'+k));
  const age=()=>val('age'),step=async()=>{const a=await age();for(let i=0;i<8&&await age()===a;i++)await page.clock.runFor(17);};
  return {page,root,val,age,step,errors};
 }
 const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
 const play=async ctx=>{
  const {page,root,val,step}=ctx;
  async function go(n,touch=false){
   if(touch){
    const box=await root.locator('[data-stamp-control="'+n+'"]').boundingBox();
    assert.ok(box&&box.width>=43.9&&box.height>=43.9,'visible physical 44px button '+n+' '+JSON.stringify(box));
    const x=box.x+box.width/2,y=box.y+box.height/2;
    assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-stamp-control]')?.getAttribute('data-stamp-control'),{x,y}),String(n),'button center routes correctly '+JSON.stringify({x,y}));
    await page.touchscreen.tap(x,y);
   }else await page.keyboard.press(keys[n]);
   await step();
  }
  async function wait(k,v,limit=90){for(let i=0;i<limit;i++){if(await val(k)===v)return;await step();}assert.equal(await val(k),v,k);}
  async function queue(touch=false){
   const len=await val('length');for(let i=0;i<len;i++){await go(await val('note'+i),touch);assert.equal(await val('queued'),i+1);}
   assert.equal(await val('ready'),1);
  }
  return {queue,go,wait};
 };
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const ctx=await harness(w,h,'?short&host'),{page,root,val,step,errors}=ctx,{queue,go,wait}=await play(ctx);
  const touch=w<=930,lcd=root.locator('canvas');
  const size=await lcd.boundingBox();assert.ok(size&&Math.abs(size.width/size.height-2)<.04,JSON.stringify(size));
  await page.clock.runFor(43500);
  assert.equal(await val('left'),-1);assert.equal(await val('phase'),0);assert.equal(await val('marked'),0);assert.ok(await val('age')>=1250);
  await queue(touch);
  assert.equal(await val('marked'),0);
  await wait('glow',1);
  if(w===390){
   await page.locator('#pause').evaluate(b=>b.click());const a=await val('age');await page.clock.runFor(500);
   assert.equal(await val('age'),a);await page.locator('#pause').evaluate(b=>b.click());
  }
  const before=await Promise.all(['age','beat','glow','ink','queued'].map(val));
  await go(16,touch);console.log('Beatstamp '+w+'x'+h+' first stamp',before,await Promise.all(['age','beat','glow','ink','marked'].map(val)));
  await wait('marked',1,10);
  await queue(touch);await wait('glow',1);
  if(proof&&w===844){
   assert.equal(await val('phase'),0);assert.equal(await val('marked'),1);assert.equal(await val('glow'),1);
   const raw=await lcd.evaluate(c=>c.toDataURL().split(',')[1]);const asset=await sharp(Buffer.from(raw,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   await writeFile(join(proof,'yard--pocket-beatstamp-workshop.webp'),asset);await page.screenshot({path:join(proof,'beatstamp-short.png')});
  }
  await go(16,touch);await wait('phase',1,10);
  assert.equal(await val('phase'),1);assert.equal(await val('marked'),2);
  assert.deepEqual(await page.evaluate(()=>[window.stampProof.found,window.stampProof.ends]),[1,[true]]);
  assert.deepEqual(errors,[]);await page.close();
 }
 {
  const ctx=await harness(1280,800),{page,root,val,step}=ctx,{queue,go,wait}=await play(ctx);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await root.evaluate(el=>el.focus());await go(16);await go(16);
  for(let i=1;i<=3;i++){await queue();await wait('glow',1);await go(16);assert.equal(await val('marked'),i);}
  assert.equal(await val('phase'),1);
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).open,saveKey),2);
  const voices=()=>page.evaluate(()=>window.stampProof.voices.length);
  if(process.env.STAMP_ENGINE!=='webkit') assert.ok(await voices()>0,'native stamp audio starts when played');
  await page.reload();
  for(let i=0;i<14;i++)await page.clock.runFor(20);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await root.evaluate(el=>el.focus());await go(16);await go(16);assert.equal(await val('room'),1);
  if(process.env.STAMP_ENGINE!=='webkit'){
   await page.evaluate(()=>window.stampSet(0));const silent=await voices();await go(await val('note0'));assert.equal(await voices(),silent,'global mute');
   await page.evaluate(()=>window.stampSet(.6));await go(await val('note1'));assert.ok(await voices()>silent,'global sound restored');
   await page.locator('header button[aria-pressed]').evaluate(b=>b.click());const local=await voices();await go(await val('note2'));assert.equal(await voices(),local,'local mute');
  }
  await page.locator('#lang').evaluate(b=>b.click());await page.clock.runFor(80);
  assert.equal(await root.locator('canvas').getAttribute('aria-label'),'Beatstamp LCD');
  const before=await root.locator('canvas').evaluate(c=>c.toDataURL());
  await page.locator('#ink').evaluate(b=>b.click());await page.clock.runFor(80);
  const after=await root.locator('canvas').evaluate(c=>c.toDataURL());
  assert.notEqual(before,after,'color / monochrome canvas changes');
  if(proof)await page.screenshot({path:join(proof,'beatstamp-saved-stage.png')});
  await page.close();
 }
 {
  const ctx=await harness(568,320,'?short&host'),{page,val}=ctx,{queue,go,wait}=await play(ctx);
  await queue(true);await go(16,true);assert.equal(await val('ink'),2);
  await queue(true);await wait('ready',0);assert.equal(await val('ink'),1);
  await go(16,true);await wait('phase',2);
  assert.equal(await val('marked'),0);
  assert.deepEqual(await page.evaluate(()=>[window.stampProof.found,window.stampProof.ends]),[0,[false]]);
  await page.close();
 }
 {
  const {page,val}=await harness(844,390,'?short');
  await page.clock.runFor(13000);assert.equal(await val('phase'),3);
  assert.deepEqual(await page.evaluate(()=>[window.stampProof.found,window.stampProof.ends]),[0,[false]]);
  await page.close();
 }
 console.log('Beatstamp '+(process.env.STAMP_ENGINE||'chromium')+': 5 genuine short wins, phone d-pad and A inputs, 43s no-deadline survival, real early+late input failure, timed timeout, keyboard full clear and saved score2, focus, color, localized LCD and scoped audio.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
