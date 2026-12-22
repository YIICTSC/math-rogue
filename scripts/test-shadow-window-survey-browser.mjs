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
import {shadowSurveyId,shadowSurveySave,shadowSurveyMute,shadowSurveyEvidence,shadowSurveyDriver} from './fixtures/shadow-window-survey-rush-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'shadow-proof-')),proof=process.env.SHADOW_PROOF;
const sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/shadow-window-survey/';
const saveKey=shadowSurveySave;
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {ShadowWindowSurvey} from './src/mini-games/after-school-rush/pocket/shadow-window-survey/ShadowWindowSurvey';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),short=q.has('short'), mode=q.get('mode'), jikkuri=mode==='jikkuri'||mode==='jikkuri-loss';",
 "window.shadowProof={found:0,ends:[],scores:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.shadowProof.level})),nodes=[];const original=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "window.shadowSet=n=>{window.shadowProof.level=n;scope.refresh();};",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return original.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.shadowProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{if(mode!=='timed')return;const id=setTimeout(()=>C(true),12000);return ()=>clearTimeout(id);},[]);useLayoutEffect(()=>{scope.setAudible(!pause&&!cut);},[pause,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>I(!ink)}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><ShadowWindowSurvey embedded={short} palette={ink?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'} paused={pause} hostTimedOut={cut} hostOwnsDeadline={mode==='timed'||jikkuri} untimedTrial={jikkuri}",
 "onPlayable={()=>window.shadowProof.found++} onTrialEnd={short?n=>window.shadowProof.ends.push(n):undefined} onScore={n=>window.shadowProof.scores.push(n)} getSfxLevel={()=>window.shadowProof.level}/>",
 "</PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/shadow-window-survey/'+n,[(n.endsWith('wasm')&&process.env.SHADOW_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
 for(const [width,height,touch,kind] of [[1280,800,false,'all-eight'],[844,390,true,'true-mute'],[568,320,true,'blocked-now'],[390,844,true,'touch-clear'],[320,568,true,'jikkuri-loss'],[414,896,true,'jikkuri'],[932,430,true,'timed'],[400,300,true,'local'],[390,844,true,'reload']]){
  const short=!['all-eight','true-mute','reload'].includes(kind),context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-03T10:00:00Z')});await page.clock.pauseAt(new Date('2026-12-03T10:00:03Z'));
  await page.goto(base+'?'+(short?'short':'full')+'&mode='+kind,{waitUntil:'domcontentloaded'});
  const g=page.locator('.shadow-window-survey'),canvas=g.locator('canvas'),clock=ms=>page.clock.runFor(ms);
  const at=k=>g.getAttribute('data-shadow-'+k),n=async k=>+(await at(k)??-1);
  const data=()=>page.evaluate(()=>window.shadowProof),saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const shot=async name=>{if(proof)await g.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+name+'.png')});};
  async function want(k,v){for(let i=0;i<130;i++){if(await at(k)===String(v))return;await clock(16);}assert.equal(await at(k),String(v),kind+' '+k);}
  const binding={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  async function hit(k){
   const e=g.locator('[data-shadow-control="'+k+'"]'),r=await e.boundingBox();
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
  const d=shadowSurveyDriver({host:g,hold,reach,advance:clock});
  await reach(async()=>!!(await at('scene')),'running actual WASM');await d.want('scene',short?'field':'title');
  const originalSize=await canvas.boundingBox();
  assert(originalSize&&Math.abs(originalSize.width/originalSize.height-2)<.02,kind+' exact 2:1 bezel');
  for(const k of [1,2,4,8,16,32])await hit(k);
  const tap=async el=>{const r=await el.boundingBox();assert(r,'touch target');await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);};
  if(proof)await shot('start');
  if(kind==='all-eight'){
   const license=g.getByRole('link',{name:/MPL-2.0/}),credit=g.getByRole('link',{name:'しゅってん'});
   assert((await g.locator('footer').textContent()).includes('tiberiusbrown'));
   assert((await (await page.request.get(new URL(await license.getAttribute('href'),base).href)).text()).includes('Mozilla Public License Version 2.0'));
   assert((await (await page.request.get(new URL(await credit.getAttribute('href'),base).href)).text()).includes('35b13869e'));
   assert.equal(await g.getAttribute('lang'),'ja');assert.match(await g.locator('h1').innerText(),/かげまど/);
   const initial=await canvas.evaluate(el=>el.toDataURL());
   await page.locator('#lang').click();await clock(80);assert.equal(await g.getAttribute('lang'),'en');
   assert.equal(await g.locator('h1').innerText(),'Shadow Window Survey');
   assert.notEqual(await canvas.evaluate(el=>el.toDataURL()),initial,'language visibly changes real LCD pixels');
   await page.locator('#ink').click();await clock(80);await shot('english-mono');
   await d.run([16,16]);await d.want('scene','field');
   for(let i=0;i<8;i++){
    await d.want('stage',i);await d.solve(i);assert.equal(await n('score'),300+10*i);
    assert.deepEqual(await saved(),{open:Math.min(8,i+2),best:300+10*i});
    if(i<7){await d.press(16);await d.want('stage',i+1);}
   }
   await d.press(16);await d.want('scene','complete');
  }else if(kind==='true-mute'){
   await d.run([16,16]);await d.want('scene','field');
   await d.run([1,4,16]);await d.want('marked',1);
   await reach(async()=>((await data()).voices).some(values=>values.some(v=>v>0)),'actual stamp nonzero on scoped bus');
   const before=(await data()).voices.length;
   await page.evaluate(()=>window.shadowSet(0));
   await d.press(16);await d.want('event',7);
   assert.equal((await data()).voices.length,before,'master mute suppresses real subsequent effect');
   await page.evaluate(()=>window.shadowSet(.41));await d.press(16);
   await reach(async()=>((await data()).voices).length>before,'master restoration emits real subsequent effect');
   const mute=g.getByRole('button',{name:'ゲームのおと'});await tap(mute);
   assert.equal(await mute.getAttribute('aria-pressed'),'false');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),shadowSurveyMute),'0');
   const after=(await data()).voices.length;await d.press(16);assert.equal((await data()).voices.length,after);
  }else if(kind==='blocked-now'||kind==='jikkuri-loss'){
   if(kind==='jikkuri-loss'){await clock(43000);await d.want('phase',0);await d.want('left',-1);}
   await d.blocked();assert.deepEqual((await data()).ends,[false]);assert.equal((await data()).found,0);
  }else if(kind==='touch-clear'){
   await d.survey();assert.equal((await data()).found,0);
   await d.press(16);await d.want('phase',1);assert.deepEqual((await data()).ends,[true]);assert.equal((await data()).found,1);
   assert.deepEqual((await data()).scores,[300]);
  }else if(kind==='jikkuri'){
   await clock(43000);await d.want('phase',0);await d.want('left',-1);await d.want('untimed',1);await d.want('cut',0);
   await tap(page.locator('#cut'));await clock(80);await d.want('cut',0);
   await d.solve();assert.deepEqual((await data()).ends,[true]);assert.equal((await data()).found,1);
  }else if(kind==='timed'){
   await d.run([2,4,16]);await clock(10900);
   await d.want('phase',0);await d.want('marked',1);await d.want('left',-1);
   await clock(1500);await d.want('phase',3);await d.want('cut',1);assert.equal((await data()).found,0);
   assert.deepEqual((await data()).ends,[]);
  }else if(kind==='local'){
   await clock(10300);await d.want('phase',0);await clock(2300);await d.want('phase',3);assert.deepEqual((await data()).ends,[false]);
  }else if(kind==='reload'){
   await d.run([16,16]);await d.want('scene','field');await d.solve(0);
   assert.deepEqual(await saved(),{open:2,best:300});
   await page.reload({waitUntil:'domcontentloaded'});await d.want('scene','title');
   await d.press(16);await d.want('scene','levels');await d.want('stage',1);
   await d.press(16);await d.want('scene','field');await d.solve(1);
   assert.deepEqual(await saved(),{open:3,best:310});
  }
  if(short)assert.equal(await saved(),null);
  if(proof)await shot('outcome');
  assert.deepEqual(errors,[]);await context.close();console.log('PASS '+kind, width,height);
 }
 if(proof){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+250));
  await page.goto(base+'?short&mode=still',{waitUntil:'domcontentloaded'});
  const host=page.locator('.shadow-window-survey'),clock=ms=>page.clock.runFor(ms);
  const hold=async k=>{const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};await host.focus();await page.keyboard.down(keys[k]);return ()=>page.keyboard.up(keys[k]);};
  const reach=async(fn,desc)=>{for(let i=0;i<200;i++){if(await fn())return;await clock(16);if(i%25===0)await sleep(12);}throw Error('capture: '+desc);};
  const d=shadowSurveyDriver({host,hold,reach,advance:clock});await d.want('scene','field');await d.survey();await d.want('pos',53);await d.want('phase',0);
  const actual=await host.locator('canvas').evaluate(el=>el.toDataURL('image/png').split(',')[1]);
  const png=Buffer.from(actual,'base64'),file='lab--pocket-shadow-window-survey.webp';
  const webp=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true,effort:6}).toBuffer();
  const digest=createHash('sha256').update(webp).digest('hex');
  await writeFile(join(proof,file),webp);await writeFile(join(proof,'shadow-window-thumb.json'),JSON.stringify({id:shadowSurveyId,file,bytes:webp.length,digest,evidence:shadowSurveyEvidence})+'\n');
  await host.screenshot({path:join(proof,'actual-window-and-clear-ray.png')});
  if(process.env.SHADOW_EMIT_THUMB==='1')console.log('SHADOW_THUMB_BASE64='+webp.toString('base64'));
  console.log('PASS real canvas 256x128 second clear rail',file,webp.length,digest);
  await page.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
