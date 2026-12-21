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
import {compassId,compassWrong,compassCourses,compassEvidence,compassDriver} from './fixtures/compass-turn-observatory-rush-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'saltwind-proof-')),proof=process.env.COMPASS_PROOF;
const sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/compass-turn-observatory/';
const saveKey='learning-rogue:compass-turn-observatory:v1';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {CompassTurnObservatory} from './src/mini-games/after-school-rush/pocket/compass-turn-observatory/CompassTurnObservatory';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.compassProof={found:0,ends:[],scores:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.compassProof.level})),nodes=[];const original=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "window.compassSet=n=>{window.compassProof.level=n;scope.refresh();};",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return original.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.compassProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{scope.setAudible(!pause&&!cut);},[pause,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>I(!ink)}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><CompassTurnObservatory embedded={short} palette={ink?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')}",
 "onPlayable={()=>window.compassProof.found++} onTrialEnd={short?n=>window.compassProof.ends.push(n):undefined} onScore={n=>window.compassProof.scores.push(n)} getSfxLevel={()=>window.compassProof.level}/>",
 "</PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/compass-turn-observatory/'+n,[(n.endsWith('wasm')&&process.env.COMPASS_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
 for(const [width,height,touch,kind] of [[1280,800,false,'all-eight'],[844,390,true,'true-mute'],[568,320,true,'short-reentry'],
  [390,844,true,'wrong-bearing'],[320,568,true,'stand-and-preview'],[414,896,true,'no-clock'],[932,430,true,'host-clock'],[400,300,true,'local-clock']]){
  const short=!['all-eight','true-mute'].includes(kind),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-03T10:00:00Z')});await page.clock.pauseAt(new Date('2026-12-03T10:00:03Z'));
  await page.goto(base+'?'+(short?'short':'full')+(['no-clock','host-clock','short-reentry'].includes(kind)?'&host':''),{waitUntil:'domcontentloaded'});
  const g=page.locator('.compass-turn-observatory'),canvas=g.locator('canvas'),clock=ms=>page.clock.runFor(ms);
  const at=k=>g.getAttribute('data-compass-'+k),n=async k=>+(await at(k)??-1);
  const data=()=>page.evaluate(()=>window.compassProof),saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const shot=async name=>{if(proof)await g.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+name+'.png')});};
  async function want(k,v){for(let i=0;i<130;i++){if(await at(k)===String(v))return;await clock(16);}assert.equal(await at(k),String(v),kind+' '+k);}
  const binding={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  async function hit(k){
   const e=g.locator('[data-compass-control="'+k+'"]'),r=await e.boundingBox();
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
  const d=compassDriver({host:g,hold,reach,advance:clock});
  await want('scene',short?'field':'title');
  const lcd=await canvas.boundingBox();assert(lcd&&lcd.width>=100&&Math.abs(lcd.width/lcd.height-2)<.02,kind+' 2:1 LCD '+JSON.stringify(lcd));
  assert(lcd.x>=0&&lcd.x+lcd.width<=width+1&&lcd.y>=0&&lcd.y+lcd.height<=height+1);
  if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5,kind+' centered');
  for(const k of [1,2,4,8,16,32])await hit(k);
  if(!short){
   assert(await page.locator('#back').evaluate(e=>e===document.activeElement),'Back has initial focus');
   const jp=await canvas.evaluate(e=>e.toDataURL());await page.locator('#lang').click();await clock(70);
   const en=await canvas.evaluate(e=>e.toDataURL());assert.notEqual(en,jp,'native LCD kana, not merely outer buttons');
   await page.locator('#ink').click();await clock(70);assert.notEqual(await canvas.evaluate(e=>e.toDataURL()),en,'distinct monochrome LCD remains visible');
   await page.locator('#lang').click();await clock(70);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const href=await g.locator('a[href$="'+f+'"]').getAttribute('href');const r=await page.request.get(new URL(href,page.url()).href);
    assert.equal(r.status(),200);assert.deepEqual(await r.body(),await readFile(folder+f));
   }
   await shot('kana-title');await d.press(16);await d.want('scene','levels');await d.press(16);await d.want('scene','field');
   if(kind==='true-mute'){
    const toggle=g.getByRole('button',{name:'ゲームのおと'});await toggle.tap();assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    await d.solve(0);await d.want('phase',1);assert.deepEqual((await data()).voices,[]);await shot('full-game-muted');
    await page.reload({waitUntil:'domcontentloaded'});await d.want('scene','title');assert.equal(await toggle.getAttribute('aria-pressed'),'false');
   }else{
    await d.solve(0);await d.want('phase',1);assert.deepEqual(await saved(),{open:2,best:345});
    assert((await data()).voices.some(v=>v.some(n=>Math.abs(n-.41)<1e-5)),'true survey sound in cabinet scope');
    await page.reload({waitUntil:'domcontentloaded'});await d.want('scene','title');await d.press(16);await d.want('scene','levels');await d.want('stage',1);
    await page.evaluate(()=>window.compassSet(0));
    for(let r=1;r<8;r++){await d.press(16);await d.want('scene','field');await d.want('stage',r);await d.solve(r);await d.want('phase',1);}
    assert.deepEqual((await data()).voices,[]);await d.press(16);await d.want('scene','complete');assert.deepEqual(await saved(),{open:8,best:345});await shot('all-eight-physical-surveys');
   }
  }else if(kind==='short-reentry'){
   await d.solve(8,5);await d.want('marked',1);await d.want('turns',1);await d.want('bearing',1);assert.deepEqual((await data()).ends,[]);
   await d.drive([8,8,8]);await d.want('pos',11);await d.want('from',12);await d.want('turns',2);await d.want('old',1);await d.want('new',2);
   assert.equal((await data()).found,0);await shot('same-stone-after-actual-reentry');
   if(proof){
    const raw=await canvas.screenshot({animations:'disabled',caret:'hide'});
    const b=await sharp(raw).resize(256,128,{fit:'fill',kernel:'nearest'}).webp({quality:83}).toBuffer();
    assert(b.length>240&&b.length<=11000);
    const f='yard--pocket-compass-turn-observatory.webp',sha=createHash('sha256').update(b).digest('hex');
    await writeFile(join(proof,f),b);
    console.log('COMPASS_THUMB_META='+JSON.stringify({id:compassId,file:f,digest:sha,bytes:b.length,evidence:compassEvidence}));
    if(process.env.COMPASS_EMIT_THUMB==='1')console.log('COMPASS_THUMB_BASE64='+b.toString('base64'));
   }
   await d.drive([1,1,1,1,4,16]);await d.want('phase',1);await d.want('marked',2);await d.want('score',245);
   const r=await data();assert.equal(r.found,1);assert.deepEqual(r.ends,[true]);assert.deepEqual(r.scores,[245]);assert.deepEqual(r.voices,[]);assert.equal(await saved(),null);
   await shot('clear-after-two-actual-bearings');
  }else if(kind==='wrong-bearing'){
   await d.drive(compassWrong);await d.want('pos',14);await d.want('bearing',0);await d.press(16);
   await d.want('ink',2);await d.want('denied',1);await d.want('marked',0);assert.deepEqual((await data()).ends,[]);
   await shot('physical-wrong-bearing');await d.drive([16,16]);await d.want('phase',2);await d.want('ink',0);assert.deepEqual((await data()).ends,[false]);
   assert.equal((await data()).found,0);
  }else if(kind==='stand-and-preview'){
   await d.press(2,460);await d.want('pos',11);await d.want('turns',1);await d.want('steps',1);
   await d.press(2);await d.want('pos',11);await d.want('turns',1);await d.want('event',5);
   await d.press(32);await d.want('preview',1);await clock(900);
   await d.want('bearing',1);await d.want('turns',1);await d.want('marked',0);
   assert.equal((await data()).found,0);assert.deepEqual((await data()).ends,[]);await shot('held-and-blocked-are-not-new-entries');
  }else if(kind==='no-clock'){
   await d.solve(8,5);await d.want('marked',1);
   const start=await page.evaluate(()=>performance.now()),before=await d.n('age');
   await clock(17_000);await d.want('left',-1);await d.want('phase',0);
   assert((await page.evaluate(()=>performance.now()))-start>=17_000);assert.equal((await data()).found,0);
   // Idle drawing samples are intentionally not published. One real move
   // flushes the native age and demonstrates the same live route kept ticking.
   await d.press(8);await d.want('pos',13);assert((await d.n('age'))-before>490);
   await d.drive(compassCourses[8].slice(6));await d.want('phase',1);assert.deepEqual((await data()).ends,[true]);await shot('same-real-game-over-17-seconds');
  }else if(kind==='host-clock'){
   await clock(11_700);await d.want('left',-1);await d.want('phase',0);await d.press(2);await d.want('turns',1);
   assert.deepEqual((await data()).ends,[]);await page.locator('#cut').tap();await clock(100);await d.want('cut',1);await d.want('phase',3);assert.equal((await data()).found,0);await shot('authentic-late-input-before-host-cut');
  }else{
   await clock(9800);await d.want('phase',3);await d.want('left',0);assert.deepEqual((await data()).ends,[false]);assert.equal((await data()).found,0);await shot('independent-short-deadline');
  }
  if(short)assert.equal(await saved(),null,'short never changes complete-save storage');
  assert.deepEqual(errors,[]);console.log('PASS',kind,width,height,lcd.width,lcd.height);await page.close();
 }
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
