import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {campusCartId,campusCartSave,campusCartMute,campusCartEvidence,campusCartDriver} from './fixtures/campus-cart-survey-rush-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'campus-proof-')),proof=process.env.CART_PROOF;
const sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/campus-cart-survey/';
const saveKey=campusCartSave;
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {CampusCartSurvey} from './src/mini-games/after-school-rush/pocket/campus-cart-survey/CampusCartSurvey';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),short=q.has('short'), mode=q.get('mode');",
 "window.cartProof={found:0,ends:[],scores:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.cartProof.level})),nodes=[];const original=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "window.cartSet=n=>{window.cartProof.level=n;scope.refresh();};",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return original.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.cartProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{if(mode!=='timed')return;const id=setTimeout(()=>C(true),12000);return ()=>clearTimeout(id);},[]);useLayoutEffect(()=>{scope.setAudible(!pause&&!cut);},[pause,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>I(!ink)}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><CampusCartSurvey embedded={short} palette={ink?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'} paused={pause} hostTimedOut={cut} hostOwnsDeadline={mode==='timed'||mode==='jikkuri'} untimedTrial={mode==='jikkuri'}",
 "onPlayable={()=>window.cartProof.found++} onTrialEnd={short?n=>window.cartProof.ends.push(n):undefined} onScore={n=>window.cartProof.scores.push(n)} getSfxLevel={()=>window.cartProof.level}/>",
 "</PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/campus-cart-survey/'+n,[(n.endsWith('wasm')&&process.env.CART_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
 for(const [width,height,touch,kind] of [[1280,800,false,'all-eight'],[844,390,true,'true-mute'],[568,320,true,'blocked-exit'],[390,844,true,'touch-clear'],[320,568,true,'wrong-stamps'],[414,896,true,'jikkuri'],[932,430,true,'timed'],[400,300,true,'local'],[390,844,true,'reload']]){
  const short=!['all-eight','true-mute','reload'].includes(kind),context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-03T10:00:00Z')});await page.clock.pauseAt(new Date('2026-12-03T10:00:03Z'));
  await page.goto(base+'?'+(short?'short':'full')+'&mode='+kind,{waitUntil:'domcontentloaded'});
  const g=page.locator('.campus-cart-survey'),canvas=g.locator('canvas'),clock=ms=>page.clock.runFor(ms);
  const at=k=>g.getAttribute('data-cart-'+k),n=async k=>+(await at(k)??-1);
  const data=()=>page.evaluate(()=>window.cartProof),saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const shot=async name=>{if(proof)await g.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+name+'.png')});};
  async function want(k,v){for(let i=0;i<130;i++){if(await at(k)===String(v))return;await clock(16);}assert.equal(await at(k),String(v),kind+' '+k);}
  const binding={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  async function hit(k){
   const e=g.locator('[data-cart-control="'+k+'"]'),r=await e.boundingBox();
   assert(r&&r.width>=44&&r.height>=44&&r.x>=-1&&r.y>=-1&&r.x+r.width<=width+1&&r.y+r.height<=height+1,kind+' target 44px '+k);
   assert(await e.evaluate(b=>{const d=b.getBoundingClientRect();return b.contains(document.elementFromPoint(d.x+d.width/2,d.y+d.height/2));}),kind+' clickable '+k);
   return r;
  }
  async function hold(mask){
   await g.focus();const keys=Object.keys(binding).map(Number).filter(k=>(mask&k)!==0);
   if(!keys.length)return async()=>{};
   if(touch){
    const touchPoints=[];for(const k of keys){const r=await hit(k);touchPoints.push({x:r.x+r.width/2,y:r.y+r.height/2,id:k});}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
   for(const k of keys)await page.keyboard.down(binding[k]);return async()=>{for(const k of keys.reverse())await page.keyboard.up(binding[k]);};
  }


  const reach=async(fn,desc)=>{for(let i=0;i<155;i++){if(await fn())return;await clock(16);if(i%25===24)await sleep(12);}throw Error(kind+' never reached '+desc);};
  const d=campusCartDriver({host:g,hold,reach,advance:clock});
  await reach(async()=>!!(await at('scene')),'running actual WASM');await d.want('scene',short?'field':'title');
  const originalSize=await canvas.boundingBox();
  assert(originalSize&&Math.abs(originalSize.width/originalSize.height-2)<.02,kind+' exact 2:1 bezel');
  for(const k of [1,2,4,8,16,32])await hit(k);
  const tap=async el=>{const r=await el.boundingBox();assert(r,'touch target');await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);};
  if(proof)await shot('start');
  if(kind==='all-eight'){
   const license=g.getByRole('link',{name:'MIT'}),credit=g.getByRole('link',{name:'しゅってん'});
   assert((await g.locator('footer').textContent()).includes('Joël Coster'));
   assert((await (await page.request.get(new URL(await license.getAttribute('href'),base).href)).text()).includes('Copyright (c) 2026 Joël Coster'));
   assert((await (await page.request.get(new URL(await credit.getAttribute('href'),base).href)).text()).includes('9a54caa9'));
   assert.equal(await g.getAttribute('lang'),'ja');assert.match(await g.locator('h1').innerText(),/こうていカート/);
   const click=async el=>{const b=await el.boundingBox();assert(b);await page.mouse.click(b.x+b.width/2,b.y+b.height/2);};
   await click(page.locator('#lang'));await clock(80);assert.equal(await g.getAttribute('lang'),'en');assert.equal(await g.locator('h1').innerText(),'Campus Cart Survey Trail');
   await click(page.locator('#ink'));await clock(80);await shot('english-mono');
   await d.run([16,16]);await d.want('scene','field');
   for(let i=0;i<8;i++){
    await d.want('stage',i);await d.solve(i);assert.equal(await n('score'),370);
    const save=await saved();assert.deepEqual(save,{open:Math.min(8,i+2),best:370});
    if(i<7){await d.press(16);await d.want('stage',i+1);}
   }
   await d.press(16);await d.want('scene','complete');
  }else if(kind==='true-mute'){
   await d.run([16,16]);await d.want('scene','field');
   await d.run([2,2,2,1,32]);
   await reach(async()=>((await data()).voices).some(values=>values.some(v=>v>0)),'nonzero scoped SFX on actual stamp');
   const before=(await data()).voices.length;
   await page.evaluate(()=>window.cartSet(0));
   await d.run([16,8,32]);
   assert.equal((await data()).voices.length,before,'master mute suppresses real subsequent effects');
   await page.evaluate(()=>window.cartSet(.41));await d.run([4,16]);
   const mute=g.getByRole('button',{name:'ゲームのおと'});await tap(mute);
   assert.equal(await mute.getAttribute('aria-pressed'),'false');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),campusCartMute),'0');
   const after=(await data()).voices.length;await d.run([2,2,2,2,1,32]);assert.equal((await data()).voices.length,after);
  }else if(kind==='blocked-exit'){
   await d.boxed();await shot('boxed-cannot-exit');
   await d.run([2,2,8]);await d.want('bumps',1);await d.want('cart',24);
   await d.run([32,16]);await d.want('mounted',0);await d.want('side',1);await d.want('pos',34);
   await d.run([8,2,16]);await d.want('event',7);await d.want('cart',24);await d.want('mounted',0);
   await d.run([32,1,4,16]);await d.want('boards',1);await d.want('heading',1);await d.want('cart',24);
   await d.run([2,2,2,2]);await d.want('pos',28);await d.want('phase',0);assert.equal((await data()).found,0);
   await d.press(32);await d.want('phase',1);assert.deepEqual((await data()).ends,[true]);
  }else if(kind==='touch-clear'){
   await d.solve();assert.deepEqual((await data()).ends,[true]);assert.equal((await data()).found,1);
   assert.deepEqual((await data()).scores,[230]);assert.equal((await data()).voices.length,0);
  }else if(kind==='wrong-stamps'){
   await d.run([32,32,32]);await d.want('phase',2);await d.want('tickets',0);
   assert.deepEqual((await data()).ends,[false]);assert.equal((await data()).found,0);
  }else if(kind==='jikkuri'){
   await clock(43000);await d.want('phase',0);await d.want('left',-1);await d.want('untimed',1);await d.want('cut',0);
   await tap(page.locator('#cut'));await clock(80);await d.want('cut',0);
   await d.solve();assert.deepEqual((await data()).ends,[true]);assert.equal((await data()).found,1);
  }else if(kind==='timed'){
   await d.run([2,2,2,32]);await clock(11010);
   await d.want('phase',0);await d.want('stamped',1);await d.want('left',-1);
   await clock(1400);await d.want('phase',3);await d.want('cut',1);assert.equal((await data()).found,0);
   assert.deepEqual((await data()).ends,[]);
  }else if(kind==='local'){
   await clock(10400);await d.want('phase',0);await clock(2200);await d.want('phase',3);assert.deepEqual((await data()).ends,[false]);
  }else if(kind==='reload'){
   await d.run([16,16]);await d.want('scene','field');await d.solve(0);
   assert.deepEqual(await saved(),{open:2,best:370});
   await page.reload({waitUntil:'domcontentloaded'});await d.want('scene','title');
   await d.press(16);await d.want('scene','levels');await d.want('stage',1);
   await d.press(16);await d.want('scene','field');await d.solve(1);
   assert.deepEqual(await saved(),{open:3,best:370});
  }
  if(short)assert.equal(await saved(),null);
  if(proof)await shot('outcome');
  assert.deepEqual(errors,[]);await context.close();console.log('PASS '+kind, width,height);
 }
 if(proof){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+250));
  await page.goto(base+'?short&mode=still',{waitUntil:'domcontentloaded'});
  const host=page.locator('.campus-cart-survey'),clock=ms=>page.clock.runFor(ms);
  const hold=async k=>{const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};await host.focus();await page.keyboard.down(keys[k]);return ()=>page.keyboard.up(keys[k]);};
  const reach=async(fn,desc)=>{for(let i=0;i<200;i++){if(await fn())return;await clock(16);if(i%25===0)await sleep(12);}throw Error('capture: '+desc);};
  const d=campusCartDriver({host,hold,reach,advance:clock});await d.want('scene','field');await d.survey();await d.want('pos',45);await d.want('phase',0);
  const actual=await host.locator('canvas').evaluate(el=>el.toDataURL('image/png').split(',')[1]);
  const png=Buffer.from(actual,'base64'),file='yard--pocket-campus-cart-survey.webp';
  const webp=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true,effort:6}).toBuffer();
  const digest=createHash('sha256').update(webp).digest('hex');
  await writeFile(join(proof,file),webp);await writeFile(join(proof,'campus-cart-thumb.json'),JSON.stringify({id:campusCartId,file,bytes:webp.length,digest,evidence:campusCartEvidence})+'\n');
  await host.screenshot({path:join(proof,'actual-campus-cart-and-walker.png')});
  if(process.env.CART_EMIT_THUMB==='1')console.log('CART_THUMB_BASE64='+webp.toString('base64'));
  console.log('PASS real canvas 256x128 two-position evidence',file,webp.length,digest);
  await page.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
