import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {ringDriver,ringSave,ringKeys} from './fixtures/symmetry-ring-workshop-driver.mjs';
const engine=process.env.RING_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.RING_PROOF||'symmetry-ring-proof';
const tmp=await mkdtemp(join(tmpdir(),'symmetry-ring-')),sub='/math-rogue/',folder='public/arcade/symmetry-ring-workshop/';
const src=[
 "import React,{useState,useLayoutEffect,useRef} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {SymmetryRingWorkshop} from './src/mini-games/after-school-rush/pocket/symmetry-ring-workshop/SymmetryRingWorkshop';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.ringProof={found:0,ends:[],scores:[],audio:0};",
 "for(const name of ['AudioContext','webkitAudioContext']){const C=window[name];if(C)window[name]=new Proxy(C,{construct(t,a){window.ringProof.audio++;return Reflect.construct(t,a);}});}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){window.ringProof.audio++;return play.apply(this,args);};",
 "function App(){const [lang,L]=useState(q.get('lang')||'JAPANESE'),[ink,I]=useState(q.get('palette')||'original'),[pause,P]=useState(false),[cut,C]=useState(false),back=useRef(null);useLayoutEffect(()=>{back.current?.focus();},[]);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':ink==='pocket'?'mono':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back>Back</button>}<SymmetryRingWorkshop embedded={short} paused={pause} palette={ink} languageMode={lang} hostOwnsDeadline={short} hostTimedOut={cut} untimedTrial={q.has('untimed')} onPlayable={()=>window.ringProof.found++} onTrialEnd={short?n=>window.ringProof.ends.push(n):undefined} onScore={n=>window.ringProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:join(tmp,'runner.mjs'),platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[join(tmp,'runner.mjs'),'text/javascript']],[sub+'runner.css',[join(tmp,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/symmetry-ring-workshop/'+n,[(n==='core.wasm'&&process.env.RING_TEMP_WASM)||folder+n,n==='core.wasm'?'application/wasm':'text/plain']])]);
const srv=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#1b2230;color:white}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:2}#back{position:absolute;top:0;left:0;z-index:2}</style><div id=root></div><link rel=stylesheet href=runner.css><script type=module src=runner.mjs></script>');}try{const [f,m]=files.get(p);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('missing');}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});
let browser;
const state=p=>p.evaluate(()=>window.ringProof),record=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),ringSave);
async function harness(w,h,flags='',touch=false){
 const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date('2026-12-25T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-25T00:00:03Z'));
 await page.goto('http://127.0.0.1:'+srv.address().port+sub+flags,{waitUntil:'domcontentloaded'});
 const root=page.locator('.symmetry-ring-workshop'),advance=ms=>page.clock.runFor(ms);
 const reach=async(fn,label,limit=900)=>{for(let i=0;i<limit;i++){if(await fn())return;await advance(16);}throw Error('missing '+label);};
 const hold=async key=>{await page.keyboard.down(key);return ()=>page.keyboard.up(key);};
 const cdp=touch&&engine==='chromium'?await ctx.newCDPSession(page):null;
 const tapControl=touch?async k=>{
  const loc=root.locator('[data-ring-control="'+k+'"]'),r=await loc.boundingBox();assert(r&&r.width>=44&&r.height>=44,'physical accessible button '+k);
  assert(await loc.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
  if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:k}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else await loc.tap();
 }:undefined;
 const d=ringDriver({host:root,hold,advance,reach,tapControl});
 await root.waitFor();await reach(async()=>await root.locator('[data-ring-control="16"]').isEnabled(),'loaded native cabinet');await d.want('scene',flags.includes('short')?'field':'title');
 await page.evaluate(()=>document.fonts.ready);
 const check=()=>assert.deepEqual(errors,[]);return {ctx,page,root,d,advance,reach,hold,check,tapControl};
}
async function toggle(page,id){await page.locator('#'+id).evaluate(e=>e.click());await page.clock.runFor(17);}
function rgbaEqual(a,b){assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.equal(a[i],b[i],'actual LCD nearest-neighbor pixel '+i);}
try{
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const a=await harness(w,h,'?short&lang=HIRAGANA&palette=pocket',w<1000),{root,page,d,ctx,check}=a;
  const canvas=root.locator('canvas'),r=await canvas.boundingBox();assert(r&&Math.abs(r.width/r.height-2)<.035);if(w>h)assert(Math.abs(r.x+r.width/2-w/2)<2,'horizontal centered LCD');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-ring-control="'+k+'"]').boundingBox();assert(b&&b.width>=44&&b.height>=44);}
  assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[128,64]);await d.want('phase',0);await d.want('moves',0);await d.want('qualified',0);assert.equal((await state(page)).found,0);
  await d.partial();await d.want('phase',0);await d.want('moves',2);await d.want('cursor',3);await d.want('next',0);await d.want('park',5);await d.want('preview',3);await d.want('ring','3,2,1,1,2,3,6');
  await root.locator('[data-ring-goals]').waitFor();assert((await root.locator('[data-ring-goals]').textContent()).includes('0/3'));
  if(w===390){
   const png=Buffer.from((await canvas.evaluate(c=>c.toDataURL())).split(',')[1],'base64'),name='lab--pocket-symmetry-ring-workshop.webp',output=join(proof,name);
   await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(output);
   const raw=await sharp(png).ensureAlpha().raw().toBuffer(),scaled=await sharp(output).ensureAlpha().raw().toBuffer(),expected=Buffer.alloc(256*128*4);
   for(let y=0;y<128;y++)for(let x=0;x<256;x++){const a=(Math.floor(y/2)*128+Math.floor(x/2))*4,b=(y*256+x)*4;raw.copy(expected,b,a,a+4);}rgbaEqual(scaled,expected);
   const witness=Object.fromEntries(await Promise.all(['age','phase','moves','cursor','next','park','preview','previewrank','count','folds','source','score'].map(async k=>[k,await d.n(k)])));witness.ring=await d.read('ring');witness.lang=2;witness.palette='pocket';
   await writeFile(join(proof,'witness-'+engine+'.json'),JSON.stringify(witness,null,2));await page.screenshot({path:join(proof,'actual-symmetric-pair-'+engine+'.png')});
  }
  await d.press(16);await d.want('phase',0);await d.want('lastchain',3);await d.want('folds',3);await d.want('ring','4,6');await d.want('crafted',4);assert.deepEqual((await state(page)).ends,[],'real parked reinsertion still required');
  await d.press(4);await d.want('source',1);await d.press(16);await d.want('phase',1);await d.want('heldplaced',1);await d.want('score',595);assert.deepEqual((await state(page)).ends,[true]);assert.equal((await state(page)).audio,0);assert.equal(await record(page),null);
  await page.screenshot({path:join(proof,`${engine}-${w}x${h}-short.png`)});check();await ctx.close();console.log('PASS',engine,w,h,'true touch/keyboard, three-fold chain and real parked reinsertion');
 }
 {const {d,page,ctx}=await harness(390,844,'?short',true);await d.overflow();await d.want('count',9);await d.want('folds',0);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual((await state(page)).scores,[]);assert.equal(await record(page),null);await ctx.close();}
 {const {d,page,ctx}=await harness(844,390,'?short');await d.budget();await d.want('reason',2);await d.want('moves',8);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual((await state(page)).scores,[]);assert.equal(await record(page),null);await ctx.close();}
 {const {d,page,ctx,advance}=await harness(390,844,'?short&untimed');await advance(45000);await d.want('phase',0);await d.want('moves',0);assert.equal((await state(page)).found,0);await toggle(page,'cut');await d.want('cut',0);await d.win(8);assert.deepEqual((await state(page)).ends,[true]);assert.equal(await record(page),null);await ctx.close();}
 {const {d,page,ctx,advance,root}=await harness(844,390,'?short');await d.press(2);await d.press(4);await d.want('moves',0);await d.want('source',0);assert.equal((await state(page)).found,0);
  await toggle(page,'pause');const a=await d.n('age');await advance(3000);await d.want('age',a);await toggle(page,'pause');await d.command(3,32);await d.want('qualified',1);await d.want('park',5);await d.command(0,32);await d.want('swaps',1);await d.want('park',3);await d.want('ring','5,2,1,2,3,6');await toggle(page,'cut');await d.want('phase',3);await d.want('cut',1);assert.equal((await state(page)).found,1);assert.deepEqual((await state(page)).ends,[]);assert.equal(await record(page),null);assert(await root.locator('[data-ring-control="16"]').isDisabled());await ctx.close();}
 {const {d,page,root,ctx,advance,check}=await harness(844,390,'');await root.focus();await d.press(16);await d.want('scene','levels');await d.press(16);await d.want('scene','field');
  for(let i=0;i<8;i++){
   await d.want('stage',i);if(i===2||i===7)await page.screenshot({path:join(proof,engine+'-actual-full-stage-'+i+'.png')});await d.win(i);if(i===2)assert(await d.n('wraps')>=1);if([3,6,7].includes(i))assert(await d.n('swaps')>=1);if(i===7){await d.want('crafted',7);await d.want('maxchain',5);await d.want('folds',7);}
   const saved=await record(page);assert.equal(saved.open,Math.min(i+2,8));assert.equal(saved.scores[i],await d.n('score'));assert.equal(saved.chains[i],await d.n('maxchain'));assert(saved.stars[i]>=1);assert.equal(saved.best,Math.max(...saved.scores));await d.press(16);if(i<7)await d.want('stage',i+1);
  }
  await d.want('scene','complete');const saved=await record(page);assert.equal((await state(page)).audio,0);assert.equal((await state(page)).scores.length,8);await page.reload();await root.locator('[data-ring-control="16"]:enabled').waitFor();await d.want('scene','title');await d.want('open',8);assert.deepEqual(await record(page),saved);await root.focus();await d.press(16);await d.want('stage',7);
  for(const name of ['HIRAGANA','ENGLISH','JAPANESE']){await toggle(page,'lang');await aassertLang(root,name);}
  await toggle(page,'ink');await toggle(page,'ink');await toggle(page,'ink');await d.press(16);await d.want('scene','field');await d.press(64);await d.want('pause',1);const age=await d.n('age');await advance(2000);await d.want('age',age);await d.press(16);await d.want('pause',0);await d.budget();await d.press(16);await d.want('phase',0);await d.want('moves',0);assert.deepEqual(await record(page),saved);check();await ctx.close();
 }
 console.log('PASS five 2:1 viewports 44px controls, true symmetric multi-step folds, physical park/swap, overflow/budget loss, late untimed clear, pause/cut, all 8 full puzzles and save/reload, wrap/chain proof, 3 LCD languages, palette/silence, exact raw 2x thumbnail.');
}finally{await browser?.close();await new Promise(r=>srv.close(r));await rm(tmp,{recursive:true,force:true});}
async function aassertLang(root,name){assert.equal(await root.locator('canvas').getAttribute('data-ring-lang'),String(name==='HIRAGANA'?2:name==='ENGLISH'?1:0));}
