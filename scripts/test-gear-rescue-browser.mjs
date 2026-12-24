import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {snapshot,decideGear} from './fixtures/gear-rescue-driver.mjs';

const wasmFile=process.env.GEAR_TEMP_WASM||'public/arcade/gear-rescue/core.wasm';
const wasm=await readFile(wasmFile);
const reference=(await WebAssembly.instantiate(wasm)).instance.exports;
const proof=process.env.GEAR_PROOF_DIR,engineName=process.env.GEAR_ENGINE||'chromium';
const key='learning-rogue:gear-rescue:v1';
const dir=await mkdtemp(join(tmpdir(),'gear-qa-'));
const app=String.raw`
import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {GearRescue} from './src/mini-games/after-school-rush/pocket/gear-rescue/GearRescue';
import {gearCopyCovered} from './src/mini-games/after-school-rush/pocket/gear-rescue/gearDraw';
import {PocketDeviceFrame} from './src/mini-games/arduboy/PocketDeviceFrame';
import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
const params=new URLSearchParams(location.search),short=params.has('short'),host=params.has('host');
window.qa={wins:[],scores:[],ready:0,kana:gearCopyCovered(),notes:[],level:.37};
const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.qa.level}));
window.qaVolume=n=>{window.qa.level=n;scope.refresh();};
const sysStart=OscillatorNode.prototype.start;
OscillatorNode.prototype.start=function(...x){window.qa.notes.push(this.frequency.value);return sysStart.apply(this,x);};
function App(){
 const [stopped,S]=useState(false),[cut,C]=useState(false),[en,E]=useState(false),[palette,P]=useState(true),[closed,X]=useState(false);
 const back=useRef(null);
 useEffect(()=>{scope.setAudible(!stopped&&!cut&&!closed);return ()=>scope.setAudible(false);},[stopped,cut,closed]);
 useEffect(()=>{back.current?.focus();},[closed]);
 return <><div className="qa-buttons"><button id="stop" onClick={()=>S(!stopped)}>STOP</button><button id="cut" onClick={()=>C(true)}>CUT</button>
 <button id="lang" onClick={()=>E(!en)}>LANG</button><button id="palette" onClick={()=>P(!palette)}>INK</button>
 {closed&&<button id="reopen" ref={back} onClick={()=>X(false)}>REOPEN</button>}</div>
 {!closed&&<PocketNativeAudioContext.Provider value={scope}><GearRescue embedded={short} paused={stopped} hostOwnsDeadline={host} hostTimedOut={cut}
 palette={palette?'pocket':'original'} languageMode={en?'ENGLISH':'HIRAGANA'}
 onBack={()=>X(true)} onPlayable={()=>window.qa.ready++} onScore={n=>window.qa.scores.push(n)}
 getSfxLevel={()=>window.qa.level} onTrialEnd={short?won=>window.qa.wins.push(won):undefined}
 renderDevice={params.has('slots')?x=><PocketDeviceFrame {...x}/>:undefined}/>
 </PocketNativeAudioContext.Provider>}</>;
}
createRoot(document.querySelector('#root')).render(<App/>);
`;
const output=join(dir,'dist');
let server,browser;
try{
 await mkdir(output);
 await build({stdin:{contents:app,loader:'tsx',resolveDir:process.cwd()},outdir:output,entryNames:'fixture',
  bundle:true,jsx:'automatic',platform:'browser',format:'esm',define:{'import.meta.env.BASE_URL':JSON.stringify('/math-rogue/')},logLevel:'warning'});
 server=createServer(async(req,res)=>{
  const route=new URL(req.url,'http://localhost').pathname;
  try{
   if(route==='/math-rogue/'){
    res.setHeader('content-type','text/html; charset=utf-8');
    return res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#121a2c;color:white}#root{min-height:100dvh;display:grid;place-items:center}.qa-buttons{position:absolute;top:0;right:0;z-index:2;display:flex;gap:2px}.qa-buttons button{font-size:8px;padding:1px 2px}</style><link rel="stylesheet" href="fixture.css"><main id="root"></main><script type="module" src="fixture.js"></script></html>');
   }
   if(route.endsWith('/core.wasm')){res.setHeader('content-type','application/wasm');return res.end(wasm);}
   if(route.endsWith('/fixture.js')||route.endsWith('/fixture.css')){
    const css=route.endsWith('css');res.setHeader('content-type',css?'text/css':'text/javascript');return res.end(await readFile(join(output,'fixture.'+(css?'css':'js'))));}
   res.statusCode=404;res.end();
  }catch{res.statusCode=500;res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/math-rogue/';
 browser=await (engineName==='webkit'?webkit.launch({executablePath:process.env.WEBKIT_EXECUTABLE||undefined}):
   chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']}));
 if(proof)await mkdir(proof,{recursive:true});
 async function open(width,height,query='',mobile=width<=930){
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});page.setDefaultTimeout(10000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let id=0,time=0,callbacks=new Map();
   window.requestAnimationFrame=fn=>{callbacks.set(++id,fn);return id;};
   window.cancelAnimationFrame=i=>callbacks.delete(i);
   window.qaStep=(n)=>{
    for(let i=0;i<n;i++){
     time+=1000/60+1e-5;const now=callbacks;callbacks=new Map();for(const f of now.values())f(time);
    }
   };
   window.qaInput=(prev,next)=>{
    const card=document.querySelector('.gear-rescue'),devices=[[1,'ArrowLeft'],[2,'ArrowRight'],[16,'KeyZ','z'],[32,'KeyX','x']];
    for(const [bit,code,key] of devices){
     if((prev&bit)===(next&bit))continue;
     card.dispatchEvent(new KeyboardEvent(next&bit?'keydown':'keyup',{key:key||code,code,bubbles:true,cancelable:true}));
    }
   };
  });
  await page.goto(base+query,{waitUntil:'domcontentloaded'});
  const root=page.locator('.gear-rescue');await root.waitFor();await page.waitForFunction(()=>!!window.qa&&!!document.querySelector('.gear-rescue')?.dataset.gearScene,null,{polling:25});
  assert.equal(await page.evaluate(()=>window.qa.kana),true,'all displayed kana have native glyph coverage');
  const frame=async(n=1)=>page.evaluate(n=>window.qaStep(n),n);
  await frame(3);
  const val=async n=>Number(await root.getAttribute('data-gear-'+n));
  const scene=async()=>root.getAttribute('data-gear-scene');
  const tap=async key=>{await page.keyboard.down(key);await frame(1);await page.keyboard.up(key);await frame(1);};
  const body=async()=>page.locator('body').innerText();
  const story=async()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),key);
  return {page,root,frame,val,scene,tap,body,story,errors};
 }
 async function geometry(v){
  const r=await v.root.locator('canvas').boundingBox(),p=await v.root.locator('.arduboy-console').boundingBox();
  assert(r&&p);const size=v.page.viewportSize();
  assert.equal(await v.root.locator('canvas').getAttribute('width'),'128');
  assert.equal(await v.root.locator('canvas').getAttribute('height'),'64');
  assert(Math.abs(r.width/r.height-2)<.015,'LCD '+JSON.stringify(r));
  assert(p.x>=-1&&p.x+p.width<=size.width+1,'case fits on screen');
  const keys=await v.root.locator('[data-gear-control]').evaluateAll(ds=>ds.map(d=>{const r=d.getBoundingClientRect();return [r.width,r.height,r.left,r.right,r.top,r.bottom];}));
  assert(keys.length>=6&&keys.every(([w,h,l,r,t,b])=>w>=44&&h>=44&&l>=-1&&r<=size.width+1&&t>=-1&&b<=size.height+1),'controls fit viewport: '+JSON.stringify(keys));
 }
 function plan(stage,short,host,already,mode='win'){
  reference.gear_begin(stage,+short,+host);for(let i=0;i<already;i++)reference.gear_tick(0);
  const masks=[];let previous=0;
  for(let t=0;t<Math.min(5000,mode==='wait'?1100:5000)&&!reference.gear_get(0);t++){
   const f=snapshot(reference);
   const mask=mode==='idle'?0:mode==='wait'?decideGear(f,previous,false)&~16:decideGear(f,previous);
   masks.push(mask);previous=mask;reference.gear_tick(mask);
  }
  return {masks,outcome:reference.gear_get(0),fixed:reference.gear_get(10),score:reference.gear_get(12)};
 }
 async function drive(v,stage,short,host,mode='win',thumb=false){
  const tick=await v.val('ticks');
  assert(tick>=0&&tick<8,'started via real cabinet control '+tick);
  const p=plan(stage,short,host,tick,mode);
  let offset=0,previous=0,frameTaken=false;
  while(offset<p.masks.length){
   const chunk=p.masks.slice(offset,offset+120);
   const seen=await v.page.evaluate(({chunk,previous,thumb})=>{
    let used=0,last=previous;
    for(const n of chunk){
     window.qaInput(last,n);window.qaStep(1);last=n;++used;
     const d=document.querySelector('.gear-rescue').dataset;
     if(thumb&&d.gearPhase==='2'&&+d.gearAge===4&&d.gearLatched==='0')return {used,last,frame:true};
    }
    return {used,last,frame:false};
   },{chunk,previous,thumb:thumb&&!frameTaken&&!!proof});
   offset+=seen.used;previous=seen.last;
   if(seen.frame){
    frameTaken=true;const observed=await v.root.locator('canvas').evaluate(c=>c.toDataURL('image/png'));
    const image=Buffer.from(observed.split(',')[1],'base64');
    await sharp(image).resize(384,192,{kernel:'nearest'}).webp({lossless:true}).toFile(join(proof,'yard--pocket-gear-rescue.webp'));
   }
  }
  await v.page.evaluate(p=>window.qaInput(p,0),previous);
  await v.frame(1);
  assert.equal(await v.val('outcome'),p.outcome,'browser outcome matches real same-core input sequence');
  assert.equal(await v.val('fixed'),p.fixed);
  assert.equal(await v.val('score'),p.score);
  return p.outcome;
 }
 for(const [w,h] of [[320,568],[390,844],[568,320],[844,390],[1366,768]]){
  const v=await open(w,h,'?short&host&slots');await geometry(v);assert.equal(await v.val('left'),-1);
  const at=await v.root.locator('canvas').boundingBox();
  await v.frame(125);
  await v.root.locator('figcaption').filter({hasText:/ひかる くちが あいた/}).waitFor();
  const opened=await v.root.locator('canvas').boundingBox();
  assert(at&&opened&&Math.abs(at.y-opened.y)<.1,'LCD must not shift between guide and open window: '+[w,h,at?.y,opened?.y].join('/'));

  if(proof&&w===844)await v.page.screenshot({path:join(proof,engineName+'-844x390.png')});
  assert.deepEqual(v.errors,[]);await v.page.close();
 }
 const full=await open(844,390);
 await full.tap('z');assert.equal(await full.scene(),'map');
 await full.tap('ArrowLeft');assert.equal(await full.val('stage'),4,'sixth locked until first five complete');
 for(const target of [4,0,2,1,3,5]){
  while(await full.val('stage')!==target)await full.tap('ArrowRight');
  await full.tap('x');assert.equal(await full.scene(),'field');assert.equal(await full.val('stage'),target);
  assert.equal(await drive(full,target,false,false,'win',target===0&&engineName==='chromium'),1);
  const save=await full.story();assert(save.clearMask&(1<<target));
  await full.tap('x');assert.equal(await full.scene(),'map');
 }
 assert.equal((await full.story()).clearMask,63);assert((await full.story()).best>=600);
 if(engineName==='chromium')assert((await full.page.evaluate(()=>window.qa.notes)).length>0,'real cabinet Web Audio attempted under user gestures');
 await full.page.locator('#lang').click();await full.frame(3);
 assert.match(await full.body(),/Gear Rescue Workshop/);
 await full.page.locator('#palette').click();await full.frame(3);
 await full.page.reload();await full.page.waitForFunction(()=>!!document.querySelector('.gear-rescue')?.dataset.gearScene,null,{polling:25});
 await full.frame(4);await full.tap('z');await full.tap('ArrowLeft');
 assert.equal(await full.val('stage'),5,'restored unlocked finale after reload');
 assert.equal((await full.story()).clearMask,63);
 await full.page.getByRole('button',{name:'もどる',exact:true}).click();await full.page.locator('#reopen').waitFor();
 assert(await full.page.locator('#reopen').evaluate(x=>x===document.activeElement));
 assert.deepEqual(full.errors,[]);await full.page.close();
 const short=await open(390,844,'?short');
 await short.page.locator('[data-gear-control="32"]').tap();await short.frame(3);
 assert(await short.val('feet')<55,'touch B initiates a physical jump');
 await short.page.close();
 const real=await open(568,320,'?short');
 assert.equal(await drive(real,0,true,false),1);
 assert.deepEqual(await real.page.evaluate(()=>window.qa.wins),[true]);assert.equal(await real.story(),null);
 assert.deepEqual(real.errors,[]);await real.page.close();
 const lose=await open(568,320,'?short&host');
 assert.equal(await drive(lose,0,true,true,'idle'),2);
 assert.deepEqual(await lose.page.evaluate(()=>window.qa.wins),[false]);await lose.page.close();
 const timed=await open(568,320,'?short');
 assert.equal(await drive(timed,0,true,false,'wait'),3);assert.deepEqual(await timed.page.evaluate(()=>window.qa.wins),[false]);await timed.page.close();
 const openTime=await open(568,320,'?short&host');
 assert.equal(await drive(openTime,0,true,true,'wait'),0);assert(await openTime.val('ticks')>960);
 assert.deepEqual(await openTime.page.evaluate(()=>window.qa.wins),[]);
 const before=await openTime.val('ticks');await openTime.page.locator('#stop').click();await openTime.frame(22);assert.equal(await openTime.val('ticks'),before);
 await openTime.page.locator('#stop').click();await openTime.page.locator('#cut').click();await openTime.frame(12);
 assert.equal(await openTime.val('outcome'),3);assert.equal(await openTime.val('cut'),1);assert.deepEqual(await openTime.page.evaluate(()=>window.qa.wins),[]);
 assert.deepEqual(openTime.errors,[]);await openTime.page.close();
 console.log('PASS',engineName,'128×64, five sizes, touch/keyboard, six real repairs in chosen order and gated finale, translated LCD, save/reload, full/short win/loss, timed/untimed, host cut, audio');
}finally{
 await browser?.close();if(server)await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});
}
process.exit(0);
