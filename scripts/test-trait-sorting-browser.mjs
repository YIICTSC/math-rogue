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
import {traitId,traitSave,traitMute,traitEvidence,traitDriver} from './fixtures/trait-sorting-rush-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'trait-proof-')),proof=process.env.TRAIT_PROOF;
const sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/trait-sorting-desk/';
const saveKey=traitSave;
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {TraitSortingDesk} from './src/mini-games/after-school-rush/pocket/trait-sorting-desk/TraitSortingDesk';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),short=q.has('short'), mode=q.get('mode');",
 "window.traitProof={found:0,ends:[],scores:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.traitProof.level})),nodes=[];const original=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "window.traitSet=n=>{window.traitProof.level=n;scope.refresh();};",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return original.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.traitProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{if(mode!=='timed')return;const id=setTimeout(()=>C(true),12000);return ()=>clearTimeout(id);},[]);useLayoutEffect(()=>{scope.setAudible(!pause&&!cut);},[pause,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>I(!ink)}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><TraitSortingDesk embedded={short} palette={ink?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'} paused={pause} hostTimedOut={cut} hostOwnsDeadline={mode==='timed'||mode==='jikkuri'} untimedTrial={mode==='jikkuri'}",
 "onPlayable={()=>window.traitProof.found++} onTrialEnd={short?n=>window.traitProof.ends.push(n):undefined} onScore={n=>window.traitProof.scores.push(n)} getSfxLevel={()=>window.traitProof.level}/>",
 "</PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/trait-sorting-desk/'+n,[(n.endsWith('wasm')&&process.env.TRAIT_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
 for(const [width,height,touch,kind] of [[1280,800,false,'all-eight'],[844,390,true,'true-mute'],[568,320,true,'shared-not-unique'],[390,844,true,'touch-clear'],[320,568,true,'fault-budget'],[414,896,true,'jikkuri'],[932,430,true,'timed'],[400,300,true,'local'],[390,844,true,'reload']]){
  const short=!['all-eight','true-mute','reload'].includes(kind),context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-03T10:00:00Z')});await page.clock.pauseAt(new Date('2026-12-03T10:00:03Z'));
  await page.goto(base+'?'+(short?'short':'full')+'&mode='+kind,{waitUntil:'domcontentloaded'});
  const g=page.locator('.trait-sorting-desk'),canvas=g.locator('canvas'),clock=ms=>page.clock.runFor(ms);
  const at=k=>g.getAttribute('data-trait-'+k),n=async k=>+(await at(k)??-1);
  const data=()=>page.evaluate(()=>window.traitProof),saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const shot=async name=>{if(proof)await g.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+name+'.png')});};
  async function want(k,v){for(let i=0;i<130;i++){if(await at(k)===String(v))return;await clock(16);}assert.equal(await at(k),String(v),kind+' '+k);}
  const binding={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  async function hit(k){
   const e=g.locator('[data-trait-control="'+k+'"]'),r=await e.boundingBox();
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



  const reach=async(fn,desc)=>{for(let i=0;i<140;i++){if(await fn())return;await clock(16);if(i%25===24)await sleep(12);}throw Error(kind+' never reached '+desc);};
  const d=traitDriver({host:g,hold,reach,advance:clock});
  await reach(async()=>!!(await at('scene')),'actual WebAssembly field');await d.want('scene',short?'field':'title');
  const exact=await canvas.boundingBox();assert(exact&&Math.abs(exact.width/exact.height-2)<.022,kind+' actual 2:1 LCD');
  for(const k of [1,2,4,8,16,32])await hit(k);
  const tap=async el=>{const rect=await el.boundingBox();assert(rect,'actual touch hit area');await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);};
  if(proof)await shot('start');
  if(kind==='all-eight'){
   const link=g.getByRole('link',{name:'MIT'}),source=g.getByRole('link',{name:'しゅってん'});
   assert((await (await page.request.get(new URL(await link.getAttribute('href'),base).href)).text()).includes('Copyright (c) 2016-2026 OBONO'));
   assert((await (await page.request.get(new URL(await source.getAttribute('href'),base).href)).text()).includes('d4b1f041'));
   const toggle=async l=>{const q=await l.boundingBox();assert(q);await page.mouse.click(q.x+q.width/2,q.y+q.height/2);await clock(70);};
   assert.match(await g.locator('h1').innerText(),/しるしわけ/);
   await toggle(page.locator('#lang'));assert.equal(await g.getAttribute('lang'),'en');assert.equal(await g.locator('h1').innerText(),'Three-Trait Sorting Desk');
   await toggle(page.locator('#ink'));await shot('mono-english');
   await d.press(16);await d.press(16);await d.want('scene','field');
   for(let i=0;i<8;i++){
    await d.want('stage',i);await d.solve(i);await d.want('score',270);
    assert.deepEqual(await saved(),{open:Math.min(8,i+2),best:270});
    if(i!==7)await d.press(16);
   }
   await d.press(16);await d.want('scene','complete');
  }else if(kind==='true-mute'){
   await d.press(16);await d.press(16);await d.want('scene','field');await d.place(0,1,0);
   await reach(async()=>((await data()).voices).some(v=>v.some(x=>x>0)),'game cue actually reaches audio destination');
   await page.evaluate(()=>window.traitSet(0));let before=(await data()).voices.length;
   await d.press(32);await d.want('tag0',1);assert.equal((await data()).voices.length,before,'master mute');
   await page.evaluate(()=>window.traitSet(.41));await d.press(32);await d.want('tag0',2);
   await tap(g.getByRole('button',{name:'ゲームのおと'}));assert.equal(await page.evaluate(k=>localStorage.getItem(k),traitMute),'0');
   before=(await data()).voices.length;await d.press(32);await d.want('tag0',0);assert.equal((await data()).voices.length,before,'local mute');
  }else if(kind==='shared-not-unique'){
   await d.place(0,2,0);await d.row(1);await d.press(16);
   await d.want('event',5);await d.want('tray1',-1);await d.want('ink',3);
   await d.place(1,1,0);await d.want('valid',3);await d.want('phase',0);assert.equal((await data()).found,0);
   await d.inspect();await d.want('fault',3);await d.want('ink',2);await d.want('phase',0);assert.equal((await data()).found,0);
   await shot('two-local-matches-but-duplicate-label');
   await d.place(0,0,2);await d.inspect();await d.want('fault',2);await d.want('ink',1);assert.equal((await data()).found,0);
   await d.place(0,2,2);await d.row(1);await d.tag(1,1);await d.inspect();await d.want('phase',1);assert.deepEqual((await data()).ends,[true]);
  }else if(kind==='touch-clear'){
   await d.arrange();await d.want('valid',3);await d.want('phase',0);await d.want('checks',0);assert.equal((await data()).found,0);
   await shot('two-actual-trays-before-inspection');
   await d.press(16);await d.want('phase',1);assert.equal((await data()).found,1);
   assert.deepEqual((await data()).ends,[true]);assert.deepEqual((await data()).scores,[195]);assert.equal((await data()).voices.length,0);
  }else if(kind==='fault-budget'){
   await d.inspect();await d.want('fault',1);await d.want('ink',2);await d.press(16);await d.press(16);
   await d.want('phase',2);await d.want('ink',0);assert.deepEqual((await data()).ends,[false]);assert.equal((await data()).found,0);
  }else if(kind==='jikkuri'){
   await clock(43_000);await d.want('phase',0);await d.want('left',-1);await d.want('untimed',1);await d.want('cut',0);
   await tap(page.locator('#cut'));await clock(80);await d.want('cut',0);await d.solve();
   assert.deepEqual((await data()).ends,[true]);assert.equal((await data()).found,1);
  }else if(kind==='timed'){
   await d.place(0,2,2);await clock(10930);
   await d.want('phase',0);await d.want('assigned',1);await d.want('left',-1);
   await clock(1400);await d.want('phase',3);await d.want('cut',1);assert.equal((await data()).found,0);assert.deepEqual((await data()).ends,[]);
  }else if(kind==='local'){
   await clock(10400);await d.want('phase',0);await clock(2200);await d.want('phase',3);assert.deepEqual((await data()).ends,[false]);
  }else if(kind==='reload'){
   await d.press(16);await d.press(16);await d.want('scene','field');await d.solve(0);assert.deepEqual(await saved(),{open:2,best:270});
   await page.reload({waitUntil:'domcontentloaded'});await d.want('scene','title');
   await d.press(16);await d.want('scene','levels');await d.want('stage',1);
   await d.press(16);await d.want('scene','field');await d.solve(1);assert.deepEqual(await saved(),{open:3,best:270});
  }
  if(short)assert.equal(await saved(),null);
  if(proof)await shot('outcome');
  assert.deepEqual(errors,[]);await context.close();console.log('PASS '+kind,width,height);
 }
 if(proof){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+250));
  await page.goto(base+'?short&mode=still',{waitUntil:'domcontentloaded'});
  const host=page.locator('.trait-sorting-desk'),clock=ms=>page.clock.runFor(ms);
  const hold=async k=>{const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};await host.focus();await page.keyboard.down(keys[k]);return ()=>page.keyboard.up(keys[k]);};
  const reach=async(fn,desc)=>{for(let i=0;i<200;i++){if(await fn())return;await clock(16);if(i%25===0)await sleep(12);}throw Error('capture: '+desc);};
  const d=traitDriver({host,hold,reach,advance:clock});await d.want('scene','field');await d.arrange();await d.want('valid',3);await d.want('phase',0);await d.want('checks',0);
  const base64=await host.locator('canvas').evaluate(el=>el.toDataURL('image/png').split(',')[1]);
  const png=Buffer.from(base64,'base64'),file='lab--pocket-trait-sorting-desk.webp';
  const webp=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true,effort:6}).toBuffer();
  const digest=createHash('sha256').update(webp).digest('hex');
  await writeFile(join(proof,file),webp);await writeFile(join(proof,'trait-thumb.json'),JSON.stringify({id:traitId,file,bytes:webp.length,digest,evidence:traitEvidence})+'\n');
  await host.screenshot({path:join(proof,'actual-trait-sorting-lcd.png')});
  if(process.env.TRAIT_EMIT_THUMB==='1')console.log('TRAIT_THUMB_BASE64='+webp.toString('base64'));
  console.log('PASS real live canvas 256x128 distinct valid physical trays',file,webp.length,digest);
  await page.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
