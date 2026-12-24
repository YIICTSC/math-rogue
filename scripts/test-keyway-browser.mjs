import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {keywayDriver,keywaySave,networks} from './fixtures/keyway-archive-driver.mjs';
const proof=process.env.KEYWAY_PROOF,engine=process.env.KEYWAY_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'keyway-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/keyway-archive/';
const src=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {KeywayArchive} from './src/mini-games/after-school-rush/pocket/keyway-archive/KeywayArchive';
const q=new URLSearchParams(location.search),short=q.has('short');
window.keywayProof={found:0,ends:[],scores:[],audio:0};
const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.keywayProof.audio++;return original.apply(this,a)};
if(window.AudioContext){const create=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.keywayProof.audio++;return create.apply(this,a)};}
function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{b.current?.focus();},[]);
 return <><div className="qa-tools"><button type="button" id="lang" onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button type="button" id="ink" onClick={()=>I(!ink)}>INK</button><button type="button" id="pause" onClick={()=>P(!pause)}>STOP</button><button type="button" id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button type="button" id="back" ref={b} data-asr-library-back>Back</button>}
 <KeywayArchive embedded={short} palette={ink?'pocket':'original'} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} getSfxLevel={()=>0}
 onPlayable={()=>window.keywayProof.found++} onTrialEnd={short?n=>window.keywayProof.ends.push(n):undefined} onScore={n=>window.keywayProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);
`;
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/keyway-archive/'+n,[(n.endsWith('wasm')&&process.env.KEYWAY_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
  const root=page.locator('.keyway-archive');
  await root.locator('[data-keyway-control="16"]:enabled').waitFor({timeout:12000});
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name)=>{for(let i=0;i<180;i++){if(await f())return;await advance(34);}throw Error(name+' missing');};
  const tapControl=touch?async mask=>{
   const button=root.locator('[data-keyway-control="'+mask+'"]'),box=await button.boundingBox();
   assert.ok(box&&await button.isVisible()&&await button.isEnabled(),'visible enabled real control '+mask);
   // Clock is deliberately paused for deterministic long waits. WebKit locator
   // actionability otherwise waits forever for its two animation frames.
   if(engine==='webkit')await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
   else await button.tap({timeout:3000});
  }:undefined;
  const d=keywayDriver({host:root,advance,hold,reach,tapControl});
  return {page,root,advance,hold,reach,d,errors};
 }
 const proofState=p=>p.evaluate(()=>window.keywayProof);
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  console.log(engine+' viewport '+w+'x'+h);
  const {page,root,advance,d,hold,reach,errors}=await harness(w,h,'?short&host');
  await advance(70);
  let lcd=root.locator('canvas'),g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-keyway-lang'),'2');
  for(const k of [1,2,4,8,16,32]){
   const b=await root.locator('[data-keyway-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+w+' '+k);assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible '+w+' '+k);
  }
  await d.want('left',-1);await d.want('untimed',1);await d.want('stage',8);await d.want('room',0);
  await root.evaluate(e=>e.focus());
  if(w===320){
   // Approach a real locked side door without picking up the starting key.
   const release=await hold('ArrowLeft');await reach(async()=>await d.n('x')===4&&await d.n('blocked')>0,'no-key actual door');await d.want('opened',0);await d.want('picked',0);await d.want('phase',0);await release();await advance(70);
  }else if(engine==='chromium'&&w===844){
   // Actual sustained touch contact on a displayed direction, not a mocked state.
   const cdp=await page.context().newCDPSession(page),b=await root.locator('[data-keyway-control="2"]').boundingBox(),x=await d.n('x');
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
   await advance(330);assert.ok(await d.n('x')>=x+12);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await advance(70);const stopped=await d.n('x');await advance(180);await d.want('x',stopped);await cdp.detach();
  }else{const x=await d.n('x');await d.press(2);assert.ok(await d.n('x')>x);}
  await d.press(32);await d.want('map',1);const xx=await d.n('x'),yy=await d.n('y');
  const release=await hold('ArrowRight');await advance(350);await release();await d.want('x',xx);await d.want('y',yy);await d.press(32);await d.want('map',0);
  await d.shortPrepare(w===390||w===1280);
  await d.want('inventory',2);await d.want('opened',1);await d.want('collected',3);
  if(w===390){
   await advance(46000);await d.want('phase',0);await d.want('inventory',2);await d.want('room',0);
   const age=await d.n('age');await page.locator('#pause').evaluate(b=>b.click());await advance(600);await d.want('age',age);
   await page.locator('#pause').evaluate(b=>b.click());await root.evaluate(e=>e.focus());
  }
  await d.shortFinish();await d.want('score',325);await d.want('collected',3);await d.want('spent',3);await d.want('inventory',0);await d.want('visited',27);assert.ok(await d.n('jumps')>=2);
  const after=await lcd.boundingBox();assert.ok(after&&Math.abs(after.y-g.y)<1&&Math.abs(after.x-g.x)<1&&Math.abs(after.width-g.width)<1,'stable LCD');
  const result=await proofState(page);assert.deepEqual(result.ends,[true]);assert.equal(result.found,1);assert.equal(result.audio,0);assert.equal(await page.evaluate(k=>localStorage.getItem(k),keywaySave),null);
  if(proof&&(w===390||w===844))await page.screenshot({path:join(proof,'keyway-'+engine+'-'+w+'.png')});assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,advance,errors}=await harness(1280,800);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await root.evaluate(e=>e.focus());await d.press(16);await d.want('scene','levels');await d.press(16);await d.want('stage',0);
  await d.lose();await d.press(16);await d.want('phase',0);await d.want('picked',0);await d.want('opened',0);
  for(let i=0;i<8;i++){
   console.log(engine+' full archive '+i);await d.want('stage',i);await d.collect();
   for(const next of networks[i].route){
    await d.pass(next);
    if(i===3&&next===2&&proof){
     await d.want('phase',0);await d.want('opened',3);await d.want('inventory',0);await d.walk(110);await d.want('x',110);await d.want('y',832);
     const raw=await root.locator('canvas').evaluate(c=>c.toDataURL().split(',')[1]);
     const img=await sharp(Buffer.from(raw,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
     await writeFile(join(proof,'lab--pocket-keyway-archive.webp'),img);await page.screenshot({path:join(proof,'keyway-gameplay-'+engine+'.png')});
     await d.press(32);await d.want('map',1);await page.screenshot({path:join(proof,'keyway-map-'+engine+'.png')});await d.press(32);await d.want('map',0);
    }
    await d.collect();
   }
   await d.finish();await d.want('phase',1);assert.ok(await d.n('jumps')>=1);await d.press(16);
  }
  await d.want('scene','complete');const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),keywaySave);assert.equal(save.open,8);assert.ok(save.best>=475);assert.equal((await proofState(page)).scores.length,8);
  await page.reload();await root.locator('[data-keyway-control="16"]:enabled').waitFor();await advance(70);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),keywaySave),save);
  await root.evaluate(e=>e.focus());await d.press(16);await d.press(16);await d.want('stage',7);
  const data=()=>root.locator('canvas').evaluate(c=>c.toDataURL());
  const kana=await data();await page.locator('#lang').evaluate(b=>b.click());await advance(70);assert.equal(await root.locator('canvas').getAttribute('data-keyway-lang'),'1');const en=await data();assert.notEqual(kana,en);
  await page.locator('#lang').evaluate(b=>b.click());await advance(70);assert.equal(await root.locator('canvas').getAttribute('data-keyway-lang'),'0');const ja=await data();assert.notEqual(en,ja);assert.notEqual(ja,kana);
  await page.locator('#ink').evaluate(b=>b.click());await advance(70);assert.notEqual(await data(),ja);await root.evaluate(e=>e.focus());await d.press(64);await d.want('pause',1);await d.press(16);await d.want('pause',0);
  assert.equal((await proofState(page)).audio,0);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,advance}=await harness(568,320,'?short&host');await advance(70);await root.evaluate(e=>e.focus());
  await advance(46000);await d.want('phase',0);await d.lose();await d.want('spent',1);await d.want('collected',1);assert.deepEqual((await proofState(page)).ends,[false]);await page.close();
 }
 {
  const {page,root,d,advance}=await harness(844,390,'?short');await advance(70);await d.want('untimed',0);await d.want('left',-1);
  await page.locator('#cut').evaluate(b=>b.click());await advance(70);await d.want('phase',3);await d.want('cut',1);const age=await d.n('age');await advance(5000);await d.want('age',age);assert.deepEqual((await proofState(page)).ends,[]);assert.ok(await root.locator('[data-keyway-control="16"]').isDisabled());await page.close();
 }
 console.log(engine+': 5 actual responsive keyway cabinets, 44px touch, sustained motion, actual jumps/vertical and side doors, permanent return and pickups, all 8 full circuits, natural key-resource failures/late Jikkuri, 3 LCD languages and mono/color, save/reopen, no audio.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
