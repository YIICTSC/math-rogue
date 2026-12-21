import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {scaleDriver,scaleTrial,scaleRooms} from './fixtures/specimen-scale-rush-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'scale-proof-')),proof=process.env.SCALE_PROOF;
const base='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/specimen-scale-bench/';
const saveKey='learning-rogue:specimen-scale-bench:v1';
const jsx=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {SpecimenScaleBench} from './src/mini-games/after-school-rush/pocket/specimen-scale-bench/SpecimenScaleBench';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),trial=q.has('trial');",
 "window.scaleProof={found:0,ends:[],points:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.scaleProof.level})),nodes=[];",
 "const connect=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return connect.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.scaleProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[pocket,P]=useState(true),[paused,F]=useState(false),[cut,C]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{scope.setAudible(!paused&&!cut);},[paused,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>P(!pocket)}>INK</button><button type='button' id='freeze' onClick={()=>F(!paused)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!trial&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><SpecimenScaleBench embedded={trial} paused={paused} hostOwnsDeadline={q.has('external')} hostTimedOut={cut}",
 "palette={pocket?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'}",
 "onPlayable={()=>window.scaleProof.found++} onTrialEnd={trial?x=>window.scaleProof.ends.push(x):undefined} onScore={n=>window.scaleProof.points.push(n)} getSfxLevel={()=>window.scaleProof.level}/></PocketNativeAudioContext.Provider>",
 "</div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:jsx,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const map=new Map([[base+'runner.mjs',[out,'text/javascript']],[base+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[base+'arcade/specimen-scale-bench/'+n,[n==='core.wasm'&&process.env.SCALE_TEMP_WASM||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===base){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1c2130;color:white}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=map.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=user-gesture-required']});
 const url='http://127.0.0.1:'+server.address().port+base;
 const scenarios=[[1280,800,false,'all-routes'],[844,390,true,'owned-mute'],[568,320,true,'short-clear'],
  [390,844,true,'equal-mass'],[320,568,true,'real-timer'],[414,896,true,'host-clock'],[932,430,true,'three-tilts']];
 for(const [width,height,touch,kind] of scenarios){
  const trial=!['all-routes','owned-mute'].includes(kind),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-03T12:00:00Z')});await page.clock.pauseAt(new Date('2026-12-03T12:00:04Z'));
  const urlForTest=url+(trial?'?trial':'?full')+(kind==='host-clock'?'&external':'');
  await page.goto(urlForTest,{waitUntil:'domcontentloaded'});
  const g=page.locator('.specimen-scale-bench'),canvas=g.locator('canvas');
  const data=()=>page.evaluate(()=>window.scaleProof);
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const attr=k=>g.getAttribute('data-scale-'+k),n=async k=>+(await attr(k)??-1);
  const clock=ms=>page.clock.runFor(ms);
  async function want(k,v){for(let i=0;i<240;i++){if(await attr(k)===String(v))return;await clock(17);}assert.equal(await attr(k),String(v),kind+' '+k);}
  async function shot(label){if(proof)await g.screenshot({animations:'disabled',path:join(proof,kind+'-'+width+'x'+height+'-'+label+'.png')});}
  const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  async function hit(k){
   const a=g.locator('[data-scale-control="'+k+'"]'),b=await a.boundingBox();
   assert(b&&b.width>=44&&b.height>=44&&b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,kind+' reachable 44px '+k);
   assert(await a.evaluate(e=>{const d=e.getBoundingClientRect();return e.contains(document.elementFromPoint(d.x+d.width/2,d.y+d.height/2));}),kind+' hit '+k);
   return b;
  }
  async function hold(mask){
   await g.focus();const buttons=Object.keys(key).map(Number).filter(k=>(mask&k)!==0);
   if(!buttons.length)return async()=>{};
   if(touch){
    const points=[];for(const k of buttons){const b=await hit(k);points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:k});}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
   for(const k of buttons)await page.keyboard.down(key[k]);
   return async()=>{for(const k of buttons.reverse())await page.keyboard.up(key[k]);};
  }
  async function press(mask){const scale=await hold(mask);try{await clock(51);}finally{await scale();}await clock(18);}
  const k=scaleDriver({host:g,hold,advance:clock,async reach(fn,label){for(let i=0;i<175;i++){if(await fn())return;await clock(17);}assert(await fn(),label);}});
  await want('scene',trial?'field':'title');
  const lcd=await canvas.boundingBox();assert(lcd&&lcd.width>=100&&Math.abs(lcd.width/lcd.height-2)<.02,kind+' true 2:1 LCD');
  assert(lcd.x>=0&&lcd.x+lcd.width<=width+1&&lcd.y>=0&&lcd.y+lcd.height<=height+1);
  if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5,kind+' horizontal center');
  for(const z of [1,2,4,8,16,32])await hit(z);
  if(!trial){
   assert(await page.locator('#back').evaluate(e=>e===document.activeElement));
   const jp=await canvas.evaluate(c=>c.toDataURL());await page.locator('#lang').click();await clock(66);
   assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),jp,'kana and English on the true LCD');
   const en=await canvas.evaluate(c=>c.toDataURL());await page.locator('#ink').click();await clock(66);
   assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),en,'true monochrome mode');
   await page.locator('#lang').click();await clock(66);await shot('title');
   for(const file of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
    const href=await g.locator('a[href$="'+file+'"]').getAttribute('href');
    const r=await page.request.get(new URL(href,page.url()).href);assert.equal(r.status(),200);assert.deepEqual(await r.body(),await readFile(folder+file));
   }
   if(kind==='owned-mute')await page.getByRole('button',{name:'ゲームのおと'}).tap();
   await k.press(16);await want('scene','routes');await k.press(16);await want('scene','field');await want('stage',0);
   if(kind==='all-routes')await sleep(200);
   await shot('room1');await k.stage(scaleRooms[0]);await want('phase',1);
   const save=await saved();assert.equal(save.open,2);assert.equal(save.best,405);
   const d=await data();
   if(kind==='owned-mute'){
    assert.equal(d.voices.length,0,'manual mute during real environmental care');
    await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');
    assert.equal(await page.getByRole('button',{name:'ゲームのおと'}).getAttribute('aria-pressed'),'false');
   }else{
    assert(d.voices.length>0&&d.voices.every(a=>a.length&&a.every(gain=>Math.abs(gain-.41)<.0001)),'game-only audible output at application level');
    await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');await want('open',2);
    await k.press(16);await want('scene','routes');await want('stage',1);await k.press(16);await want('scene','field');
    for(let i=1;i<8;i++){
     await k.stage(scaleRooms[i]);await want('phase',1);assert.equal((await saved()).open,Math.min(8,i+2));
     if(i<7){await k.press(16);await want('stage',i+1);}
    }
    await shot('room8');await k.press(16);await want('scene','complete');
   }
  }else if(kind==='short-clear'){
   await shot('before-weights');
   await k.place(2,5);await want('moment',0);assert.equal(await n('cargo'),0,'unmeasured balance not enough');
   const early=await hold(32);try{await clock(140);assert((await n('age'))>=2);assert.equal(await n('cargo'),0);}
   finally{await early();}
   await clock(68);await want('age',0);await want('canceled',1);assert.equal((await data()).found,0);
   await k.measure(1);assert.equal((await data()).found,0,'one physical measurement remains locked');
   await shot('after-first-specimen');
   await k.specimen(scaleTrial[1],1);await want('phase',1);
   const d=await data();assert.equal(d.found,1);assert.deepEqual(d.ends,[true]);assert.equal(d.points[0],270);
  }else if(kind==='equal-mass'){
   await page.locator('#ink').click();await clock(66);await k.place(2,3);
   assert.equal(await n('mass'),2);await want('slot1',3);await want('moment',-4);
   const held=await hold(32);try{await clock(359);assert((await n('angle'))<0);assert.equal(await n('cargo'),0);await shot('equal-mass-wrong-arm');}
   finally{await held();}
   await clock(68);await want('canceled',1);
   await k.misweigh();assert.equal(await n('bad'),1);assert.equal(await n('tries'),2);assert.equal(await n('cargo'),0);
   await k.place(2,5);await k.measure(1);assert.equal((await data()).found,0);
  }else if(kind==='real-timer'){
   await clock(9950);await want('phase',3);assert.deepEqual((await data()).ends,[false]);assert.equal(await n('cargo'),0);
  }else if(kind==='three-tilts'){
   for(let i=1;i<=3;i++){await k.misweigh();await want('bad',i);assert.equal(await n('cargo'),0);}
   await want('phase',2);assert.deepEqual((await data()).ends,[false]);assert.equal(await n('tries'),0);
   await shot('no-attempts');
  }else{
   await clock(11900);assert.equal(await n('phase'),0);assert.equal(await n('cargo'),0);
   const up=await hold(32);try{await clock(55);assert((await n('age'))>=1);await page.locator('#cut').click();await clock(60);}finally{await up();}
   await want('cut',1);assert.equal(await n('phase'),3);
  }
  if(trial){assert.equal((await data()).voices.length,0,'short never emits shared audio');assert.equal(await saved(),null);
   if(height>width){const after=await canvas.boundingBox();assert(after&&Math.abs(after.y-lcd.y)<1&&Math.abs(after.x-lcd.x)<1,'caption cannot move the portrait playfield');}
  }
  assert.deepEqual(errors,[]);await page.close();console.log('Verified specimen-scale '+kind+' '+width+'x'+height+' with '+(touch?'real touch':'real keyboard'));
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
