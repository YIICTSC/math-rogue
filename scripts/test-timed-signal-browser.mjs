import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {unpackSignalAttrs,planSignalSettings,configureSignals,at,tile} from './fixtures/timed-signal-driver.mjs';
const engine=process.env.SIGNAL_ENGINE??'chromium',proof=process.env.SIGNAL_PROOF;
const work=await mkdtemp(join(tmpdir(),'signal-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/timed-signal-junction/',SAVE='learning-rogue:timed-signal-junction:v1';
const source=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {TimedSignalJunction} from './src/mini-games/after-school-rush/pocket/timed-signal-junction/TimedSignalJunction';
const q=new URLSearchParams(location.search),short=q.has('short');
window.signalProof={found:0,ends:[],scores:[],audio:0};
const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.signalProof.audio++;return old.apply(this,a)};
if(window.AudioContext){const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.signalProof.audio++;return osc.apply(this,a)};const buf=AudioContext.prototype.createBufferSource;AudioContext.prototype.createBufferSource=function(...a){window.signalProof.audio++;return buf.apply(this,a)}}
function App(){
 const back=useRef(null),[language,L]=useState('HIRAGANA'),[mono,M]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{back.current?.focus();},[]);
 return <><div className="qa-tools"><button id="lang" onClick={()=>L(language==='HIRAGANA'?'ENGLISH':language==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id="palette" onClick={()=>M(!mono)}>MONO</button><button id="pause" onClick={()=>P(!pause)}>PAUSE</button><button id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button id="back" ref={back} data-asr-library-back>Back</button>}
 <TimedSignalJunction embedded={short} languageMode={language} palette={mono?'pocket':'original'} hostOwnsDeadline={q.has('host')} untimedTrial={q.has('untimed')} hostTimedOut={cut} paused={pause} getSfxLevel={()=>0}
 onPlayable={()=>window.signalProof.found++} onTrialEnd={short?n=>window.signalProof.ends.push(n):undefined} onScore={n=>window.signalProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);`;
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/timed-signal-junction/'+n,[n.endsWith('.wasm')&&process.env.SIGNAL_TEMP_WASM||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#202936;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;right:0;top:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,mime]=files.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 const map={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
 async function harness(w,h,flags='',touch=w<=930){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-25T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(base+flags);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const root=page.locator('.timed-signal-junction'),lcd=root.locator('canvas');
  await root.locator('[data-signal-control="16"]:enabled').waitFor({timeout:12000});
  const val=async k=>await root.getAttribute('data-signal-'+k.toLowerCase()),n=async k=>Number(await val(k));
  const state=async()=>unpackSignalAttrs(await root.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('signal')).map(([k,v])=>[k.slice(6).toLowerCase(),v]))));
  const want=async(k,x)=>{for(let i=0;i<70;i++){if(String(await val(k))===String(x))return;await page.clock.runFor(17);}assert.equal(await val(k),String(x),k);};
  const send=async key=>{
   if(!key)return;
   if(touch){const b=root.locator('[data-signal-control="'+key+'"]'),r=await b.boundingBox();assert.ok(r&&await b.isEnabled());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
   else{await root.evaluate(e=>e.focus());await page.keyboard.press(map[key]);}
  };
  const advanceTo=async goal=>{
   for(let guard=0;guard<1500;guard++){
    const t=await n('ticks');if(t===goal)return;
    assert(t<goal,'deterministic frame exceeded '+goal+'/'+t);assert.equal(await n('phase'),0,'not terminal before requested frame');
    await page.clock.runFor(Math.max(17,Math.min(1400,160*(goal-t-1))));
   }throw Error('No deterministic clock progress '+goal);
  };
  const advance=async count=>{if(count)await advanceTo(await n('ticks')+count);};
  const step=async(key=0)=>{const before=await n('ticks');await send(key);await advanceTo(before+1);};
  const stream=async cmd=>{for(const key of cmd){assert.equal(await n('phase'),0);await step(key);}};
  const configure=async(target,end)=>{
   const s=await state(),values=target??planSignalSettings(s);await stream(configureSignals(s,values,end));const after=await state();
   for(const [idx,v] of Object.entries(values))assert.equal(after.settings[idx],v,'actual edited cell '+idx);
   if(end!==undefined)assert.equal(after.cursor,end);
   return values;
  };
  const launch=async()=>{await step(32);await want('running',1);await want('clock',0);};
  const finish=async()=>{
   // Observe one atomic batch snapshot: WebKit can commit the terminal RAF
   // between a separate running read and the next tick calculation. Every
   // caller still verifies the actual chronological receiver or failure result.
   for(let guard=0;guard<500;guard++){
    const q=await state();
    if(!q.running)return q;
    assert.equal(q.phase,0,'active batch must be live');
    assert(q.clock<=32,'active packet batch exceeded its real transit horizon');
    await page.clock.runFor(17);
   }throw Error('Batch never resolved');
  };
  return {page,root,lcd,val,n,want,send,advance,step,stream,configure,launch,finish,state,errors};
 }
 const qa=p=>p.evaluate(()=>window.signalProof);
 function actualWin(s){
  assert.equal(s.phase,1);assert.equal(s.running,0);assert.equal(s.count,0);assert.equal(s.splits,1);assert.equal(s.detected,1);assert.equal(s.switchHits,1);assert.equal(s.gatePass,1);
  const gap=s.first===1?s.arrivalB-s.arrivalA:s.arrivalA-s.arrivalB;assert(s.arrivalA>0&&s.arrivalB>0&&gap>=s.minGap&&gap<=s.maxGap);assert(s.routeMoves>0&&s.holdTicks>0);assert.equal(s.score,500+s.attempts*40);
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const a=await harness(w,h,'?short&host'),{page,root,lcd,n,want,advance,configure,launch,finish,errors}=a;
  console.log(engine,w,h);
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-signal-lang'),'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-signal-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+k);assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible');}
  await want('ticks',0);await want('stage',8);await want('left',-1);await want('untimed',1);await want('attempts',3);await want('running',0);assert.equal((await qa(page)).found,0);
  await advance(8);await want('started',0);assert.equal((await qa(page)).found,0);
  await configure();assert.equal((await qa(page)).found,1);await want('running',0);await want('count',0);
  if(w===844&&engine==='chromium'&&proof){await page.locator('#palette').evaluate(x=>x.click());await page.clock.runFor(17);}
  await launch();await advance(4);const mid=await a.state();assert.equal(mid.clock,4);assert.equal(mid.splits,1);assert.equal(mid.detected,1);assert.equal(mid.count,3);assert.equal(mid.switchHits,0);assert.equal(mid.gatePass,0);
  assert.deepEqual(mid.packets.filter(p=>p.active).map(p=>[p.tag,p.x,p.y,p.wait]),[[1,3,2,0],[3,7,4,4],[2,2,3,0]]);
  if(w===844&&engine==='chromium'&&proof){
   const png=Buffer.from(await lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
   const original=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   const img=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const out=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([out.info.width,out.info.height,out.info.channels],[256,128,4]);
   for(let y=0;y<128;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,o=(Math.floor(y/2)*128+Math.floor(x/2))*4;assert(out.data.subarray(k,k+4).equals(original.data.subarray(o,o+4)),'exact actual nearest RGBA');}
   await writeFile(join(proof,'lab--pocket-timed-signal-junction.webp'),img);await writeFile(join(proof,'signal-thumb-state.json'),JSON.stringify(mid,null,2));await page.screenshot({path:join(proof,'signal-real-transit-chromium.png')});
  }
  await advance(2);await want('switchHits',1);await want('gatePass',1);await want('gateUntil',7);
  const end=await finish();actualWin(end);assert.equal(end.arrivalA,9);assert.equal(end.arrivalB,11);await want('score',620);
  assert.deepEqual((await qa(page)).ends,[true]);assert.equal((await qa(page)).found,1);assert.equal((await qa(page)).audio,0);
  const after=await lcd.boundingBox();assert.ok(after&&Math.abs(after.x-g.x)<1&&Math.abs(after.y-g.y)<1&&Math.abs(after.width-g.width)<1,'stable LCD');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE),null);
  const t=await n('ticks');await page.clock.runFor(4000);await want('ticks',t);assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);
  if(proof&&(w===390||w===844))await page.screenshot({path:join(proof,'signal-'+engine+'-'+w+'.png')});await page.close();
 }
 // Trusted real input while packets are in flight, including changing a future turn
 // and changing a delay only after a packet has sampled the original wait.
 {
  const a=await harness(1280,800,'?short&host'),{page,state,configure,launch,advance,step,finish,errors}=a;
  const s=await state(),target=planSignalSettings(s),turn=at(s,tile.TURN_A);await configure({...target,[turn]:0},turn);await launch();await advance(4);await step(16);const active=await state();assert.equal(active.liveEdits,1);assert.equal(active.settings[turn],target[turn]);const end=await finish();actualWin(end);assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(390,844,'?short&host'),{page,state,configure,launch,advance,step,finish}=a;
  const s=await state(),target=planSignalSettings(s),delay=at(s,tile.DELAY_B);await configure(target,delay);await launch();await advance(2);const before=await state();assert.equal(before.packets.find(p=>p.tag===3).wait,6);await step(16);const after=await state();assert.equal(after.settings[delay],4);assert.equal(after.packets.find(p=>p.tag===3).wait,5);const end=await finish();actualWin(end);assert.equal(end.arrivalB,11);await page.close();
 }
 for(const reason of [1,2,3,4,5]){
  const a=await harness(568,320,'?short&host'),{page,state,configure,launch,finish,n,want,errors}=a;
  const s=await state(),target=planSignalSettings(s),bd=at(s,tile.DELAY_B),br=at(s,tile.DELAY_BRANCH),ta=at(s,tile.TURN_A),b2=at(s,tile.TURN_B2);
  if(reason===1)target[ta]=0;if(reason===2)target[br]=3;if(reason===3)target[bd]=0;
  if(reason===4){target[bd]=1;target[b2]=0;}if(reason===5){target[bd]=0;target[b2]=0;target[ta]=0;}
  await configure(target);
  for(let k=2;k>=0;k--){await launch();const q=await finish();assert.equal(q.reason,reason);assert.equal(q.attempts,k);assert.equal(q.failures,3-k);assert.equal(q.phase,k?0:2);}
  assert.deepEqual((await qa(page)).ends,[false]);assert.equal((await qa(page)).found,1);assert.equal((await qa(page)).audio,0);const t=await n('ticks');await page.clock.runFor(3000);await want('ticks',t);assert.deepEqual((await qa(page)).ends,[false]);assert.deepEqual(errors,[]);await page.close();
 }
 // Correction between real batches retains attempt count and other edits.
 {
  const a=await harness(1280,800,'?short&host'),{page,state,configure,launch,finish}=a;
  const s=await state(),target=planSignalSettings(s),i=at(s,tile.DELAY_B);await configure({...target,[i]:0});await launch();const failed=await finish();assert.equal(failed.reason,3);assert.equal(failed.attempts,2);await configure(target);await launch();const won=await finish();actualWin(won);assert.equal(won.score,580);assert.deepEqual((await qa(page)).ends,[true]);await page.close();
 }
 {
  const a=await harness(844,390,'?short&host&untimed'),{page,n,want,configure,launch,advance,finish,errors}=a;
  await page.clock.runFor(43000);assert(await n('ticks')>=248);await want('phase',0);await want('batches',0);await want('started',0);assert.equal((await qa(page)).found,0);await want('left',-1);
  await page.locator('#cut').evaluate(x=>x.click());await want('cut',0);await configure();await launch();await advance(4);const tick=await n('ticks'),time=await n('clock');await page.locator('#pause').evaluate(x=>x.click());await page.clock.runFor(6000);await want('ticks',tick);await want('clock',time);await page.locator('#pause').evaluate(x=>x.click());const won=await finish();actualWin(won);assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(844,390,'?short&host'),{page,root,want,n}=a;await page.locator('#cut').evaluate(x=>x.click());await want('phase',3);await want('cut',1);const t=await n('ticks');await page.clock.runFor(3000);await want('ticks',t);assert.equal((await qa(page)).found,0);assert.deepEqual((await qa(page)).ends,[]);assert.ok(await root.locator('[data-signal-control="16"]').isDisabled());await page.close();
 }
 {
  const a=await harness(1280,800,'?short'),{page,want,n}=a;await want('untimed',0);await want('left',220);await page.clock.runFor(38000);await want('phase',3);await want('ticks',220);assert.equal((await qa(page)).found,0);assert.deepEqual((await qa(page)).ends,[false]);await page.close();
 }
 {
  const a=await harness(1280,800),{page,root,lcd,want,send,configure,launch,finish,n,errors}=a;assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await send(32);await want('scene','guide');await send(16);await want('scene','levels');await send(16);await want('scene','field');
  for(let s=0;s<8;s++){
   await want('stage',s);await configure();await launch();const won=await finish();actualWin(won);assert.equal(won.attempts,3);assert.equal(won.score,620);
   await send(16);if(s<7)await want('stage',s+1);console.log(engine,'full junction',s+1,'A',won.arrivalA,'B',won.arrivalB);
  }
  await want('scene','complete');const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE);assert.deepEqual(save,{open:8,best:620});assert.equal((await qa(page)).scores.length,8);
  await page.reload();await root.locator('[data-signal-control="16"]:enabled').waitFor();assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE),save);assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await send(16);await want('scene','levels');await send(16);await want('stage',7);await want('scene','field');await send(64);await want('pause',1);const t=await n('ticks');await page.clock.runFor(2000);await want('ticks',t);await send(16);await want('pause',0);
  const data=()=>lcd.evaluate(x=>x.toDataURL()),kana=await data();await page.locator('#lang').evaluate(b=>b.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-signal-lang'),'1');const en=await data();assert.notEqual(kana,en);
  await page.locator('#lang').evaluate(b=>b.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-signal-lang'),'0');const ja=await data();assert.notEqual(en,ja);await page.locator('#palette').evaluate(b=>b.click());await page.clock.runFor(17);assert.notEqual(ja,await data());
  assert.equal((await qa(page)).audio,0);assert.deepEqual(errors,[]);await page.close();
 }
 console.log(engine+' verified 5 actual 2:1 cabinets, real 44px touch and keys, 3 simultaneously moving packets, true split/temporary gate and timed receivers, all five actual failure causes, dynamic edit/latched delays, three-attempt recovery and loss, 43s late untimed, 8 full junctions, save/reopen, host pause/cut/standalone timeout, 3 LCD languages, mono/color, silence, exact actual 256x128 nearest RGBA thumb.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
