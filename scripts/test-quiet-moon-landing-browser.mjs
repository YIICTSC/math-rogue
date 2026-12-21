import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {rooms,simulate,planLander} from './fixtures/quiet-moon-landing.mjs';
const work=await mkdtemp(join(tmpdir(),'quiet-moon-proof-')),proof=process.env.MOON_PROOF;
const sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/quiet-moon-landing/';
const saveKey='learning-rogue:quiet-moon-landing:v1';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {QuietMoonLanding} from './src/mini-games/after-school-rush/pocket/quiet-moon-landing/QuietMoonLanding';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.moonProof={found:0,ends:[],scores:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.moonProof.level})),nodes=[];const original=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return original.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.moonProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{scope.setAudible(!pause&&!cut);},[pause,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>I(!ink)}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><QuietMoonLanding embedded={short} palette={ink?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')}",
 "onPlayable={()=>window.moonProof.found++} onTrialEnd={short?n=>window.moonProof.ends.push(n):undefined} onScore={n=>window.moonProof.scores.push(n)} getSfxLevel={()=>window.moonProof.level}/>",
 "</PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/quiet-moon-landing/'+n,[folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
 for(const [width,height,touch,kind] of [[1280,800,false,'all-eight'],[844,390,true,'true-mute'],[568,320,true,'short-soft-pad'],
  [390,844,true,'tilted-contact'],[320,568,true,'overspeed'],[414,896,true,'host-over-local'],[932,430,true,'missed-pad']]){
  const short=!['all-eight','true-mute','missed-pad'].includes(kind),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-03T10:00:00Z')});await page.clock.pauseAt(new Date('2026-12-03T10:00:03Z'));
  await page.goto(base+'?'+(short?'short':'full')+(kind==='host-over-local'?'&host':''),{waitUntil:'domcontentloaded'});
  const g=page.locator('.quiet-moon-landing'),canvas=g.locator('canvas'),clock=ms=>page.clock.runFor(ms);
  const at=k=>g.getAttribute('data-moon-'+k),n=async k=>+(await at(k)??-1);
  const data=()=>page.evaluate(()=>window.moonProof),saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const shot=async name=>{if(proof)await g.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+name+'.png')});};
  async function want(k,v){for(let i=0;i<130;i++){if(await at(k)===String(v))return;await clock(16);}assert.equal(await at(k),String(v),kind+' '+k);}
  const binding={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  async function hit(k){
   const e=g.locator('[data-moon-control="'+k+'"]'),r=await e.boundingBox();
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
  async function press(mask){const lift=await hold(mask);try{await clock(50);}finally{await lift();}await clock(18);}
  async function frames(mask,count){
   const end=await n('ticks')+count,drop=await hold(mask);
   try{if(count>1)await clock((count-1)*1000/30);
    for(let i=0;i<7&&await n('ticks')<end&&await n('phase')===0;i++)await clock(16);
    assert.equal(await n('ticks'),end,kind+' exact engine steps');
   }finally{await drop();}
  }
  async function drive(seq){
   for(let i=0;i<seq.length;){let j=i+1;while(j<seq.length&&seq[j]===seq[i])j++;await frames(seq[i],j-i);i=j;}
  }
  const initial=()=>g.evaluate(e=>{const d=e.dataset;return {x:+d.moonX,h:+d.moonH,sx:+d.moonSx,sy:+d.moonSy,a:+d.moonA,f:+d.moonF,t:+d.moonTicks,p:+d.moonPhase,r:+d.moonReason};});
  async function land(site){const s=await initial();await drive(planLander(rooms[site],s).seq);await want('phase',1);await want('within',1);await want('reason',0);}
  await want('scene',short?'field':'title');
  const lcd=await canvas.boundingBox();assert(lcd&&lcd.width>=100&&Math.abs(lcd.width/lcd.height-2)<.02,kind+' true 2:1 canvas');
  assert(lcd.x>=0&&lcd.x+lcd.width<=width+1&&lcd.y>=0&&lcd.y+lcd.height<=height+1);
  if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5,kind+' centered');
  for(const k of [1,2,4,8,16,32])await hit(k);
  if(!short){
   assert(await page.locator('#back').evaluate(e=>e===document.activeElement),'common Back still owns its focus');
   const jp=await canvas.evaluate(e=>e.toDataURL());await page.locator('#lang').click();await clock(66);
   assert.notEqual(await canvas.evaluate(e=>e.toDataURL()),jp,'the LCD itself changes language');
   const en=await canvas.evaluate(e=>e.toDataURL());await page.locator('#ink').click();await clock(66);
   assert.notEqual(await canvas.evaluate(e=>e.toDataURL()),en,'the LCD itself changes palette');
   await page.locator('#lang').click();await clock(66);
   for(const name of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const href=await g.locator('a[href$="'+name+'"]').getAttribute('href');const r=await page.request.get(new URL(href,page.url()).href);
    assert.equal(r.status(),200);assert.deepEqual(await r.body(),await readFile(folder+name));
   }
   await shot('kana-cover');await press(16);await want('scene','sites');await press(16);await want('scene','field');
   if(kind==='true-mute')await page.getByRole('button',{name:'ゲームのおと'}).tap();
   else await sleep(260);
   await shot('fly');await land(0);assert.equal((await saved()).open,2);assert((await saved()).best>220);
   if(kind==='true-mute')assert.deepEqual((await data()).voices,[]);
   else if(kind==='missed-pad'){
    await press(16);await want('stage',1);await clock(1400);await want('phase',2);await want('reason',1);await want('within',0);
    assert.equal((await saved()).open,2,'false touchdown cannot skip second pad');await shot('terrain');
   }else{
    assert((await data()).voices.some(v=>v.some(n=>Math.abs(n-.41)<1e-5)),'only the owned cabinet output plays achievement');
    await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');await press(16);await want('scene','sites');await want('stage',1);
    for(let i=1;i<8;i++){await press(16);await want('scene','field');await want('stage',i);await land(i);}
    await press(16);await want('scene','complete');assert.equal((await saved()).open,8);await shot('all-eight');
   }
  }else if(kind==='short-soft-pad'){
   assert.equal((await data()).found,0);await shot('kana-in-play');await land(8);
   const d=await data();assert.equal(d.found,1);assert.deepEqual(d.ends,[true]);assert.deepEqual(d.voices,[]);assert.equal(await saved(),null);await shot('real-soft-touchdown');
  }else if(kind==='overspeed'){
   await clock(1600);await want('phase',2);await want('reason',2);await want('within',1);
   const d=await data();assert.deepEqual(d.ends,[false]);assert.equal(d.found,0);await shot('overspeed-at-pad');
  }else if(kind==='tilted-contact'){
   const r=rooms[8],s=await initial(),good=planLander(r,s).seq;let tilted;
   for(let n=2;n<5&&!tilted;n++)for(const bit of [1,2]){
    const changed=good.map((k,i)=>i>=good.length-n?(k&16)|bit:k);
    if(changed.reduce((a,k)=>simulate(r,a,k),s).r===3){tilted=changed;break;}
   }
   assert(tilted,'authored tilt-only near landing');await drive(tilted);await want('phase',2);await want('reason',3);await want('within',1);
   const d=await data();assert.deepEqual(d.ends,[false]);assert.equal(d.found,0);await shot('tilted-at-pad');
  }else{
   const r=rooms[8],seq=[];let v=await initial();
   while(v.t<382){const aim=Math.round((v.h-25*12)/16),k=v.sy>aim?16:0;seq.push(k);v=simulate(r,v,k);assert.equal(v.p,0);}
   await drive(seq);await want('phase',0);await want('ticks',382);
   const d=await data();assert.deepEqual(d.ends,[]);assert.equal(d.found,0);
   await shot('real-hover-beyond-local-clock');
   await page.locator('#cut').click();await clock(90);await want('phase',3);await want('cut',1);assert.equal((await data()).found,0);
  }
  assert.deepEqual(errors,[]);console.log('PASS',kind,width,height,lcd.width,lcd.height);await page.close();
 }
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
