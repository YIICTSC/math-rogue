import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {driftDriver,driftSave,routes} from './fixtures/crystal-drift-driver.mjs';
const proof=process.env.DRIFT_PROOF,engine=process.env.DRIFT_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'drift-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/crystal-drift/';
const src=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {CrystalDriftSurvey} from './src/mini-games/after-school-rush/pocket/crystal-drift/CrystalDriftSurvey';
const q=new URLSearchParams(location.search),short=q.has('short');
window.driftProof={found:0,ends:[],scores:[],audio:0};
const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.driftProof.audio++;return original.apply(this,a)};
if(window.AudioContext){const create=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.driftProof.audio++;return create.apply(this,a)};}
function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{b.current?.focus();},[]);
 return <><div className="qa-tools"><button type="button" id="lang" onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button type="button" id="ink" onClick={()=>I(!ink)}>INK</button><button type="button" id="pause" onClick={()=>P(!pause)}>STOP</button><button type="button" id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button type="button" id="back" ref={b} data-asr-library-back>Back</button>}
 <CrystalDriftSurvey embedded={short} palette={ink?'pocket':'original'} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} getSfxLevel={()=>0}
 onPlayable={()=>window.driftProof.found++} onTrialEnd={short?n=>window.driftProof.ends.push(n):undefined} onScore={n=>window.driftProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);
`;
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/crystal-drift/'+n,[(n.endsWith('wasm')&&process.env.DRIFT_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+server.address().port+sub;
 async function harness(w,h,flags='',touch=w<=930){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  let errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(url+flags);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const root=page.locator('.crystal-drift');
  await root.locator('[data-drift-control="16"]:enabled').waitFor({timeout:12000});
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name)=>{for(let i=0;i<80;i++){if(await f())return;await advance(17);}throw Error(name+' missing');};
  const tapControl=touch?async mask=>{
   const button=root.locator('[data-drift-control="'+mask+'"]'),box=await button.boundingBox();
   assert.ok(box&&await button.isVisible()&&await button.isEnabled(),'visible enabled real control '+mask);
   // Clock is deliberately paused for deterministic long waits. WebKit locator
   // actionability otherwise waits forever for its two animation frames.
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  }:undefined;
  const d=driftDriver({host:root,advance,hold,reach,tapControl});
  return {page,root,advance,hold,d,errors};
 }
 const proofState=p=>p.evaluate(()=>window.driftProof);
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  console.log(engine+' viewport '+w+'x'+h);
  const {page,root,advance,d,hold,errors}=await harness(w,h,'?short&host');
  const lcd=root.locator('canvas'),g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06,'2:1 LCD '+w);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-drift-lang'),'2');
  for(const k of [1,2,4,8,16,32]){
   const b=await root.locator('[data-drift-control="'+k+'"]').boundingBox();
   assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+w+' '+k);
   assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible '+w+' '+k);
  }
  await d.want('left',-1);await d.want('untimed',1);await d.want('stage',8);await d.want('ticks',0);
  await root.evaluate(e=>e.focus());
  if(w===390){
   await d.waitTicks(216);await d.want('phase',0);await d.want('moves',0);await d.want('collected',0);
   await page.locator('#pause').evaluate(b=>b.click());await advance(34);
   const release=await hold('ArrowRight');await advance(1000);await release();await d.want('ticks',216);
   await page.locator('#pause').evaluate(b=>b.click());await root.evaluate(e=>e.focus());
  }
  if(w===844){
   // Actual sustained virtual/keyboard direction: queue first press, then a
   // held control continues for another beat. No test-only state mutation.
   const release=await hold('ArrowRight');await d.want('ticks',1);await d.want('ticks',2);await release();
   await d.want('moves',2);
   await d.route(routes[8].win.slice(2,11));
   await d.want('phase',0);assert.ok(await d.n('collected')>=2);assert.ok(await d.n('digs')>0);
   if(proof&&engine==='chromium'){
    await page.locator('#ink').evaluate(b=>b.click());await advance(17);
    const raw=await lcd.evaluate(c=>c.toDataURL().split(',')[1]);
    const img=await sharp(Buffer.from(raw,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
    await writeFile(join(proof,'lab--pocket-crystal-drift.webp'),img);
    await page.screenshot({path:join(proof,'drift-real-gameplay-'+engine+'.png')});
    await root.evaluate(e=>e.focus());
   }
   await d.route(routes[8].win.slice(11));await d.want('phase',1);
  }else await d.win(8);
  const after=await lcd.boundingBox();assert.ok(after&&Math.abs(after.y-g.y)<1&&Math.abs(after.x-g.x)<1&&Math.abs(after.width-g.width)<1,'LCD stable across feedback at '+w);
  assert.deepEqual((await proofState(page)).ends,[true]);assert.equal((await proofState(page)).found,1);assert.equal((await proofState(page)).audio,0);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),driftSave),null);
  if(proof&&(w===390||w===844))await page.screenshot({path:join(proof,'drift-'+engine+'-'+w+'.png')});
  assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,advance,errors}=await harness(1280,800);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back','Return focus retained');
  await root.evaluate(e=>e.focus());await d.press(32);await d.want('scene','info');await d.press(16);await d.want('scene','levels');await d.press(16);await d.want('stage',0);
  for(let i=0;i<8;i++){await d.want('stage',i);await d.want('ticks',0);await d.win(i);await d.press(16);}
  await d.want('scene','complete');const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),driftSave);
  assert.equal(save.open,8);assert.ok(save.best>=400);assert.equal((await proofState(page)).scores.length,8);
  await page.reload();await root.locator('[data-drift-control="16"]:enabled').waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),driftSave),save);
  await root.evaluate(e=>e.focus());await d.press(16);await d.press(16);await d.want('stage',7);
  const data=()=>root.locator('canvas').evaluate(c=>c.toDataURL());
  const kana=await data();await d.press(64);await d.want('pause',1);
  const pausedTicks=await d.n('ticks');await advance(1200);await d.want('ticks',pausedTicks);
  await d.press(16);await d.want('pause',0);
  await page.locator('#lang').evaluate(b=>b.click());await advance(17);assert.equal(await root.locator('canvas').getAttribute('data-drift-lang'),'1');const en=await data();assert.notEqual(kana,en);
  await page.locator('#lang').evaluate(b=>b.click());await advance(17);assert.equal(await root.locator('canvas').getAttribute('data-drift-lang'),'0');const ja=await data();assert.notEqual(en,ja);assert.notEqual(ja,kana);
  await page.locator('#ink').evaluate(b=>b.click());await advance(17);assert.notEqual(await data(),ja,'color pixels drawn');
  assert.equal((await proofState(page)).audio,0);assert.deepEqual(errors,[]);await page.close();
 }
 for(const [reason,path,object] of [[1,routes[8].rockLoss,3],[1,routes[8].gemLoss,4],[2,routes[8].crawler,null]]){
  const {page,root,d,advance,errors}=await harness(568,320,'?short&host');
  await root.evaluate(e=>e.focus());await d.route(path);await d.want('phase',2);await d.want('reason',reason);
  if(object!==null){const grid=(await d.read('grid')).split(',').map(Number);assert.equal(grid[await d.n('player')],object);}
  assert.deepEqual((await proofState(page)).ends,[false]);assert.equal((await proofState(page)).audio,0);
  const ticks=await d.n('ticks');await advance(5000);await d.want('ticks',ticks);assert.deepEqual((await proofState(page)).ends,[false]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,advance}=await harness(844,390,'?short');
  await d.want('untimed',0);await d.want('left',-1);
  await page.locator('#cut').evaluate(b=>b.click());await d.want('phase',3);await d.want('cut',1);
  const before=await d.n('ticks');await advance(5000);await d.want('ticks',before);assert.deepEqual((await proofState(page)).ends,[]);
  assert.ok(await root.locator('[data-drift-control="16"]').isDisabled());await page.close();
 }
 console.log(engine+': 5 real cabinets, 44px touch, hold movement, 8 full clears/record/reload, real rock/crystal/crawler loss, 216-idle-beat Jikkuri clear, host cutoff, 3 LCD languages, mono/color, silence.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
