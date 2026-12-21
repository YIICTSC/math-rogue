import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {moonshadeDriver} from './fixtures/moonshade-clearance-rush-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'moonshade-proof-')),proof=process.env.MOONSHADE_PROOF;
const sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/moonshade-clearance-hall/';
const saveKey='learning-rogue:moonshade-clearance-hall:v1';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {MoonshadeClearanceHall} from './src/mini-games/after-school-rush/pocket/moonshade-clearance-hall/MoonshadeClearanceHall';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.moonshadeProof={found:0,ends:[],scores:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.moonshadeProof.level})),nodes=[];const original=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "window.moonshadeSet=n=>{window.moonshadeProof.level=n;scope.refresh();};",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return original.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.moonshadeProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{scope.setAudible(!pause&&!cut);},[pause,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>I(!ink)}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><MoonshadeClearanceHall embedded={short} palette={ink?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')}",
 "onPlayable={()=>window.moonshadeProof.found++} onTrialEnd={short?n=>window.moonshadeProof.ends.push(n):undefined} onScore={n=>window.moonshadeProof.scores.push(n)} getSfxLevel={()=>window.moonshadeProof.level}/>",
 "</PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/moonshade-clearance-hall/'+n,[(n.endsWith('wasm')&&process.env.MOONSHADE_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
 for(const [width,height,touch,kind] of [[1280,800,false,'all-eight'],[844,390,true,'true-mute'],[568,320,true,'short-clear'],
  [390,844,true,'spent'],[320,568,true,'turn-back'],[414,896,true,'host-over-local'],[932,430,true,'one-seal'],[400,300,true,'crouched-stamp']]){
  const short=!['all-eight','true-mute'].includes(kind),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-03T10:00:00Z')});await page.clock.pauseAt(new Date('2026-12-03T10:00:03Z'));
  await page.goto(base+'?'+(short?'short':'full')+(kind==='host-over-local'?'&host':''),{waitUntil:'domcontentloaded'});
  const g=page.locator('.moonshade-clearance-hall'),canvas=g.locator('canvas'),clock=ms=>page.clock.runFor(ms);
  const at=k=>g.getAttribute('data-hall-'+k),n=async k=>+(await at(k)??-1);
  const data=()=>page.evaluate(()=>window.moonshadeProof),saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const shot=async name=>{if(proof)await g.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+name+'.png')});};
  async function want(k,v){for(let i=0;i<130;i++){if(await at(k)===String(v))return;await clock(16);}assert.equal(await at(k),String(v),kind+' '+k);}
  const binding={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  async function hit(k){
   const e=g.locator('[data-hall-control="'+k+'"]'),r=await e.boundingBox();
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

  const reach=async(fn,desc)=>{for(let i=0;i<155;i++){if(await fn())return;await clock(16);}throw Error(kind+' never reached '+desc);};
  const d=moonshadeDriver({host:g,hold,reach,advance:clock});
  await want('scene',short?'field':'title');
  const lcd=await canvas.boundingBox();assert(lcd&&lcd.width>=100&&Math.abs(lcd.width/lcd.height-2)<.02,kind+' 2:1 LCD '+JSON.stringify(lcd));
  assert(lcd.x>=0&&lcd.x+lcd.width<=width+1&&lcd.y>=0&&lcd.y+lcd.height<=height+1);
  if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5,kind+' centered');
  for(const k of [1,2,4,8,16,32])await hit(k);
  if(!short){
   assert(await page.locator('#back').evaluate(e=>e===document.activeElement),'Back holds focus');
   const jp=await canvas.evaluate(e=>e.toDataURL());await page.locator('#lang').click();await clock(66);
   assert.notEqual(await canvas.evaluate(e=>e.toDataURL()),jp,'LCD language changes');
   const en=await canvas.evaluate(e=>e.toDataURL());await page.locator('#ink').click();await clock(66);
   assert.notEqual(await canvas.evaluate(e=>e.toDataURL()),en,'LCD monochrome and color palette differ');
   await page.locator('#lang').click();await clock(66);
   for(const name of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const href=await g.locator('a[href$="'+name+'"]').getAttribute('href');const r=await page.request.get(new URL(href,page.url()).href);
    assert.equal(r.status(),200);assert.deepEqual(await r.body(),await readFile(folder+name));
   }
   await shot('kana-cover');await d.press(16);await want('scene','halls');await d.press(16);await want('scene','field');
   if(kind==='true-mute'){
    const toggle=g.getByRole('button',{name:'ゲームのおと'});await toggle.tap();assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    await d.route(0);assert.deepEqual((await data()).voices,[]);await shot('local-mute-clear');
    await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');assert.equal(await toggle.getAttribute('aria-pressed'),'false');
   }else{
    await sleep(250);await shot('first-hall-map');await d.route(0);assert.equal((await saved()).open,2);assert((await saved()).best>=260);
    assert((await data()).voices.some(v=>v.some(n=>Math.abs(n-.41)<1e-5)),'owned native bus emitted on real gameplay');
    await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');await d.press(16);await want('scene','halls');await want('stage',1);
    await page.evaluate(()=>window.moonshadeSet(0));await shot('stage-two-resumed');
    for(let i=1;i<8;i++){await d.press(16);await want('scene','field');await want('stage',i);await d.route(i);}
    assert.deepEqual((await data()).voices,[]);await d.press(16);await want('scene','complete');assert.equal((await saved()).open,8);assert((await saved()).best>=210);await shot('all-eight');
   }
  }else if(kind==='short-clear'){
   await shot('moonlit-practice');await d.standBlocked();await shot('low-ceiling-will-not-stand');
   await d.afterDenied();const r=await data();assert.equal(r.found,1);assert.deepEqual(r.ends,[true]);assert.equal(await saved(),null);assert.deepEqual(r.voices,[]);
   await shot('real-two-seal-clear');
  }else if(kind==='spent'){
   await d.play(Array.from({length:20},(_,i)=>i%2?2:1));await d.want('steps',20);await d.want('phase',2);await d.want('marks',0);
   assert.equal((await data()).found,0);assert.deepEqual((await data()).ends,[false]);assert.equal(await saved(),null);await shot('walked-budget-out');
  }else if(kind==='turn-back'){
   await d.play([32,2,1,32]);await d.want('pos',10);await d.want('low',0);await d.want('steps',2);await d.want('passes',0);
   assert.deepEqual((await data()).ends,[]);assert.equal((await data()).found,0);await shot('crawling-in-and-out-is-not-crossing');
   await clock(9000);await d.want('phase',3);assert.deepEqual((await data()).ends,[false]);
  }else if(kind==='one-seal'){
   await d.play([32,2,2,2,32,16]);await d.want('pos',13);await d.want('passes',1);await d.want('marks',1);await d.want('phase',0);
   assert.equal((await data()).found,0);assert.equal(await saved(),null);await shot('only-first-true-seal');
  }else if(kind==='crouched-stamp'){
   await d.play([32,2,2,2,16]);await d.want('marks',0);await d.want('passes',1);await d.want('wrong',1);await d.want('phase',0);
   assert.equal((await data()).found,0);await shot('real-stamp-refuses-crouch');
  }else{
   await clock(11_850);assert((await d.n('ticks'))>=348);await d.want('phase',0);await d.want('left',-1);
   await d.press(32);await d.held(2,480);await d.want('pos',13);await d.want('passes',1);await d.want('phase',0);assert.deepEqual((await data()).ends,[]);
   await page.locator('#cut').click();await clock(90);await d.want('phase',3);await d.want('cut',1);assert.equal((await data()).found,0);await shot('real-held-crawl-before-external-cut');
  }
  assert.deepEqual(errors,[]);console.log('PASS',kind,width,height,lcd.width,lcd.height);await page.close();
 }
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
