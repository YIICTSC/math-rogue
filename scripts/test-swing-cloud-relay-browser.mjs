import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {swingDriver,swingSave,swingKeys} from './fixtures/swing-cloud-relay-driver.mjs';
const engine=process.env.SWING_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.SWING_PROOF||'swing-cloud-proof';
const tmp=await mkdtemp(join(tmpdir(),'swing-cloud-')),sub='/math-rogue/',folder='public/arcade/swing-cloud-relay/';
const src=[
 "import React,{useState,useLayoutEffect,useRef} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {SwingCloudRelay} from './src/mini-games/after-school-rush/pocket/swing-cloud-relay/SwingCloudRelay';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.swingProof={found:0,ends:[],scores:[],audio:0};",
 "for(const name of ['AudioContext','webkitAudioContext']){const C=window[name];if(C)window[name]=new Proxy(C,{construct(t,a){window.swingProof.audio++;return Reflect.construct(t,a);}});}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){window.swingProof.audio++;return play.apply(this,args);};",
 "function App(){const [lang,L]=useState(q.get('lang')||'JAPANESE'),[ink,I]=useState(q.get('palette')||'original'),[pause,P]=useState(false),[cut,C]=useState(false),back=useRef(null);useLayoutEffect(()=>{back.current?.focus();},[]);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':ink==='pocket'?'mono':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back>Back</button>}<SwingCloudRelay embedded={short} paused={pause} palette={ink} languageMode={lang} hostOwnsDeadline={short} hostTimedOut={cut} untimedTrial={q.has('untimed')} trialVariant={Number(q.get('seed')||0)} onPlayable={()=>window.swingProof.found++} onTrialEnd={short?n=>window.swingProof.ends.push(n):undefined} onScore={n=>window.swingProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:join(tmp,'runner.mjs'),platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[join(tmp,'runner.mjs'),'text/javascript']],[sub+'runner.css',[join(tmp,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt','ORIGINAL-LICENSE.txt'].map(n=>[sub+'arcade/swing-cloud-relay/'+n,[(n==='core.wasm'&&process.env.SWING_TEMP_WASM)||folder+n,n==='core.wasm'?'application/wasm':'text/plain']])]);
const srv=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#1b2230;color:white}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:2}#back{position:absolute;top:0;left:0;z-index:2}</style><div id=root></div><link rel=stylesheet href=runner.css><script type=module src=runner.mjs></script>');}try{const [f,m]=files.get(p);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('missing');}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});
let browser;
const state=p=>p.evaluate(()=>window.swingProof),record=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),swingSave);
async function harness(w,h,flags='',touch=false){
 const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date('2026-12-25T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-25T00:00:03Z'));
 await page.goto('http://127.0.0.1:'+srv.address().port+sub+flags,{waitUntil:'domcontentloaded'});
 const root=page.locator('.swing-cloud-relay'),advance=ms=>page.clock.runFor(ms);
 const reach=async(fn,label,limit=900)=>{for(let i=0;i<limit;i++){if(await fn())return;await advance(16);}throw Error('missing '+label);};
 const hold=async key=>{await page.keyboard.down(key);return ()=>page.keyboard.up(key);};
 const cdp=touch&&engine==='chromium'?await ctx.newCDPSession(page):null;
 const tapControl=touch?async k=>{
  const loc=root.locator('[data-swing-control="'+k+'"]'),r=await loc.boundingBox();assert(r&&r.width>=44&&r.height>=44,'physical accessible button '+k);
  assert(await loc.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
  if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:k}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else await loc.tap();
 }:undefined;
 const d=swingDriver({host:root,hold,advance,reach,tapControl});
 await root.waitFor();await reach(async()=>await root.locator('[data-swing-control="16"]').isEnabled(),'loaded native cabinet');await d.want('scene',flags.includes('short')?'field':'title');
 await page.evaluate(()=>document.fonts.ready);
 const check=()=>assert.deepEqual(errors,[]);return {ctx,page,root,d,advance,reach,hold,check,tapControl};
}
async function toggle(page,id){await page.locator('#'+id).evaluate(e=>e.click());await page.clock.runFor(17);}
function rgbaEqual(a,b){assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.equal(a[i],b[i],'actual LCD nearest-neighbor pixel '+i);}
try{
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const a=await harness(w,h,'?short&seed=0&lang=HIRAGANA&palette=pocket',w<1000),{root,page,d,advance,ctx,check}=a;
  const canvas=root.locator('canvas'),r=await canvas.boundingBox();assert(r&&Math.abs(r.width/r.height-2)<.035);if(w>h)assert(Math.abs(r.x+r.width/2-w/2)<2,'horizontal centered LCD');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-swing-control="'+k+'"]').boundingBox();assert(b&&b.width>=44&&b.height>=44);}
  assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[128,64]);await d.want('phase',0);await d.want('releases',0);await d.want('length',20);assert.equal((await state(page)).found,0);
  if(w===390){
   for(let i=0;i<160&&await d.n('ticks')<53;i++)await d.step();await d.want('ticks',53);await d.want('ready',1);await d.release();for(let i=0;i<4;i++)await d.step();
   await d.want('ticks',58);await d.want('phase',1);await d.want('releases',1);await d.want('flight',5);await d.want('transfers',0);await d.want('guide',1);
   const png=Buffer.from((await canvas.evaluate(c=>c.toDataURL())).split(',')[1],'base64'),name='roof--pocket-swing-cloud-relay.webp',output=join(proof,name);
   await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(output);const raw=await sharp(png).ensureAlpha().raw().toBuffer(),scaled=await sharp(output).ensureAlpha().raw().toBuffer(),expected=Buffer.alloc(256*128*4);
   for(let y=0;y<128;y++)for(let x=0;x<256;x++){const a=(Math.floor(y/2)*128+Math.floor(x/2))*4,b=(y*256+x)*4;raw.copy(expected,b,a,a+4);}rgbaEqual(scaled,expected);
   await writeFile(join(proof,'witness-'+engine+'.json'),JSON.stringify(Object.fromEntries(await Promise.all(['ticks','phase','flight','releases','transfers','anchor','guide','x','y','vx','vy','px','py','nx','ny','swing','camera'].map(async k=>[k,await d.n(k)]))),null,2));await page.screenshot({path:join(proof,'actual-flight-'+engine+'.png')});
   await d.want('phase',0);await d.want('transfers',1);await d.win();
  }else{await d.good();await d.release();await d.want('phase',0);await d.want('transfers',1);await d.win();}
  assert.deepEqual((await state(page)).ends,[true]);assert.equal((await state(page)).audio,0);assert.equal(await record(page),null);await page.screenshot({path:join(proof,`${engine}-${w}x${h}-short.png`)});check();await ctx.close();console.log('PASS',engine,w,h,'actual touch/keyboard, fixed-length ballistic transfers');
 }
 for(let seed=0;seed<8;seed++){
  const win=await harness(390,844,'?short&seed='+seed),{d,page,ctx}=win;await d.win();assert.equal((await state(page)).found,1);assert.deepEqual((await state(page)).ends,[true]);assert.equal(await record(page),null);await ctx.close();
  const fail=await harness(844,390,'?short&seed='+seed);await fail.d.lose();assert.deepEqual((await state(fail.page)).ends,[false]);assert.equal(await record(fail.page),null);await fail.ctx.close();
 }
 {const {d,page,ctx,advance}=await harness(390,844,'?short&untimed&seed=4');await advance(45_000);assert(await d.n('ticks')>700);await d.want('phase',0);await d.want('releases',0);assert.equal((await state(page)).found,0);await toggle(page,'cut');await d.want('cut',0);await d.win();assert.deepEqual((await state(page)).ends,[true]);await ctx.close();}
 {const {d,page,ctx,advance}=await harness(844,390,'?short&seed=5');await d.step(32);await d.want('guide',0);await d.want('releases',0);assert.equal((await state(page)).found,0);await toggle(page,'pause');const old=await d.n('ticks');await advance(4500);await d.want('ticks',old);await toggle(page,'pause');await d.step(2);await d.want('releases',0);await d.good();await d.release();const c=await d.n('releases');await d.step(16);await d.want('releases',c);await toggle(page,'cut');await d.want('phase',4);assert.deepEqual((await state(page)).ends,[]);assert.equal((await state(page)).found,1);await ctx.close();}
 {const {d,page,ctx}=await harness(568,320,'?short');await d.partial();await d.want('transfers',1);for(let i=0;i<180&&await d.n('vx')>=-200;i++)await d.step();assert(await d.n('vx')<-200);await d.release();await d.want('phase',3);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual((await state(page)).scores,[]);await ctx.close();}
 {const {d,page,root,ctx,advance,check}=await harness(844,390,'');await root.focus();await d.press(16);await d.want('scene','levels');await d.press(16);await d.want('scene','field');
  for(let i=0;i<8;i++){await d.want('stage',i);await d.win();const saved=await record(page);assert.equal(saved.open,Math.min(i+2,8));assert.equal(saved.scores[i],await d.n('score'));assert.equal(saved.distances[i],await d.n('distance'));assert(saved.stars[i]>=1);assert.equal(saved.best,Math.max(...saved.scores));await d.press(16);if(i<7)await d.want('stage',i+1);}
  await d.want('scene','complete');const saved=await record(page);assert.equal((await state(page)).audio,0);assert.equal((await state(page)).scores.length,8);await page.reload();await root.locator('[data-swing-control="16"]:enabled').waitFor();await d.want('scene','title');await d.want('open',8);assert.deepEqual(await record(page),saved);await root.focus();await d.press(16);await d.want('stage',7);
  for(const [i,name] of [[0,'HIRAGANA'],[1,'ENGLISH'],[2,'JAPANESE']]){await toggle(page,'lang');await aassertLang(root,name);}
  await toggle(page,'ink');await toggle(page,'ink');await toggle(page,'ink');await d.press(16);await d.want('scene','field');await d.press(64);await d.want('pause',1);const time=await d.n('ticks');await advance(2000);await d.want('ticks',time);await d.press(16);await d.want('pause',0);await d.lose();await d.press(16);await d.want('phase',0);await d.want('releases',0);assert.deepEqual(await record(page),saved);check();await ctx.close();}
 console.log('PASS five 2:1 viewports 44px controls, true 8 variants and 8 full courses, true losses including after one transfer, delayed unlimited clear, pause/cut, guide not physics, save/reload, 3 LCD languages, palette/silence, exact raw 2x thumbnail.');
}finally{await browser?.close();await new Promise(r=>srv.close(r));await rm(tmp,{recursive:true,force:true});}
async function aassertLang(root,name){assert.equal(await root.locator('canvas').getAttribute('data-swing-lang'),String(name==='HIRAGANA'?2:name==='ENGLISH'?1:0));}
