import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {trolleyDriver,trolleySave} from './fixtures/trolley-brake-trial-driver.mjs';
import {replay} from './fixtures/trolley-brake-trial-reference.mjs';
const proof=process.env.TROLLEY_PROOF,engine=process.env.TROLLEY_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'trolley-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/trolley-brake-trial/';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {TrolleyBrakeTrial} from './src/mini-games/after-school-rush/pocket/trolley-brake-trial/TrolleyBrakeTrial';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.trolleyProof={found:0,ends:[],scores:[],audio:0};",
 "const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.trolleyProof.audio++;return original.apply(this,a)};",
 "if(window.AudioContext){const create=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.trolleyProof.audio++;return create.apply(this,a)};}",
 "function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState('pocket'),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button type='button' id='ink' onClick={()=>I(ink==='pocket'?'original':ink==='original'?'mono':'pocket')}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<TrolleyBrakeTrial embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={short} untimedTrial={q.has('untimed')} trialVariant={Number(q.get('seed')??0)} getSfxLevel={()=>1}",
 "onPlayable={()=>window.trolleyProof.found++} onTrialEnd={short?n=>window.trolleyProof.ends.push(n):undefined} onScore={n=>window.trolleyProof.scores.push(n)}/></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/trolley-brake-trial/'+n,[(n.endsWith('wasm')&&process.env.TROLLEY_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+server.address().port+sub;
 async function harness(w,h,flags='',touch=w<=930){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-26T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(url+flags);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const root=page.locator('.trolley-brake-trial'),lcd=root.locator('canvas');
  await root.locator('[data-trolley-control="16"]:enabled').waitFor({timeout:12000});
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name,delta=48)=>{for(let i=0;i<220;i++){if(await f())return;await advance(delta);}throw Error(name+' missing');};
  const tapControl=touch?async mask=>{
   const button=root.locator('[data-trolley-control="'+mask+'"]'),box=await button.boundingBox();
   assert.ok(box&&await button.isVisible()&&await button.isEnabled(),'visible enabled control '+mask);
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  }:undefined;
  const d=trolleyDriver({host:root,advance,hold,reach,tapControl});
  await root.evaluate(e=>e.focus());
  return {page,root,lcd,d,advance,hold,errors,reach,tapControl};
 }
 const state=p=>p.evaluate(()=>window.trolleyProof);
 const raw=async lcd=>Buffer.from(await lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
 async function setButton(page,id){await page.locator('#'+id).evaluate(b=>b.click());await page.clock.runFor(16);}

 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 async function initialTap(v){
  await v.d.want('phase',0);await v.d.want('age',0);
  if(v.tapControl)await v.tapControl(16);else{const up=await v.hold('z');await up();}
  await v.reach(async()=>await v.d.n('age')===1,'true first launch edge',8);
  await v.d.want('launchpress',1);await v.d.want('qualified',1);
  assert.equal((await state(v.page)).found,1);
 }
 async function verifyStop(v,got){
  await v.d.want('phase',3);assert.equal(got.v,0);assert.equal(got.token,3);assert.equal(got.passed,(1<<got.gaps)-1);
  assert.ok(got.x>=16*(got.finish+got.brmin)&&got.x<=16*(got.finish+got.brmax));assert.ok(got.launchpress>1&&got.jumps&&got.heldticks>0&&got.brakes>1&&got.apex>0);
  assert.deepEqual(await state(v.page),{found:1,ends:[true],scores:[got.score],audio:0});
  assert.equal(await v.page.evaluate(k=>localStorage.getItem(k),trolleySave),null);assert.deepEqual(v.errors,[]);
 }
 for(const [w,h] of sizes){
  const v=await harness(w,h,'?short&seed=0'+(w===390?'&untimed':'')),{page,root,lcd,d,advance}=v;
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06,'2:1 LCD '+w);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-trolley-lang'),'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-trolley-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+w+' '+k);assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible '+w+' '+k);}
  await d.press(2);await d.want('age',0);assert.equal((await state(page)).found,0);
  if(w===390){await advance(46000);await d.want('age',0);await setButton(page,'cut');await d.want('cut',0);}
  await initialTap(v);
  const from=await d.read(),planned=await d.plan(),events=planned.events;
  let done=0;
  for(const mask of events){await d.act(mask);done++;const s=await d.read();if(s.phase===1&&s.y>=80&&s.x>=s.rails[0]*16){break;}}
  const mid=await d.read();assert.deepEqual(d.vector(mid),d.vector(replay({...from,rails:[...from.rails]},events.slice(0,done))),'actual canonical prefix exact');assert.equal(mid.phase,1);assert.ok(mid.y>=80&&mid.jumps>0&&mid.launchv>0&&mid.heldticks>0);
  // The same exact canonical LCD state generated by real input, not a sketched mockup.
  if(w===844&&proof){
   const original=await raw(lcd),{data:pixels,info:ni}=await sharp(original).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.equal(ni.width,128);assert.equal(ni.height,64);assert.equal(ni.channels,4);
   const doubled=Buffer.alloc(256*128*4);
   for(let y=0;y<64;y++)for(let x=0;x<128;x++){const src=(y*128+x)*4;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)pixels.copy(doubled,((2*y+dy)*256+2*x+dx)*4,src,src+4);}
   const img=await sharp(doubled,{raw:{width:256,height:128,channels:4}}).webp({lossless:true}).toBuffer();
   const {data:roundtrip,info:ei}=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.equal(ei.width,256);assert.equal(ei.height,128);assert.equal(ei.channels,4);assert.deepEqual(roundtrip,doubled);
   await writeFile(join(proof,'trolley-original-lcd-'+engine+'.png'),original);
   await writeFile(join(proof,'yard--pocket-trolley-brake-trial.webp'),img);
   await writeFile(join(proof,'witness-'+engine+'.json'),JSON.stringify({...mid,lang:2,palette:'pocket'},null,2));
   await page.screenshot({path:join(proof,'trolley-real-gameplay-'+engine+'.png')});
  }
  // Only while paused: all locales and palette changes produce actual different LCD pixels, no movement.
  await d.release();await page.locator('#pause').evaluate(b=>b.click());await advance(16);
  const before=await raw(lcd),freeze=await d.n('age');await advance(200);await d.want('age',freeze);
  await setButton(page,'lang');assert.equal(await lcd.getAttribute('data-trolley-lang'),'1');assert.notDeepEqual(await raw(lcd),before);
  await setButton(page,'lang');assert.equal(await lcd.getAttribute('data-trolley-lang'),'0');await setButton(page,'lang');assert.equal(await lcd.getAttribute('data-trolley-lang'),'2');assert.doesNotMatch(await root.locator('figcaption').innerText(),/[\u3400-\u9fff]/);
  await setButton(page,'ink');assert.notDeepEqual(await raw(lcd),before);await setButton(page,'ink');assert.notDeepEqual(await raw(lcd),before);await setButton(page,'ink');
  // Restore actual held buttons before time advances (pause cleared previous input). Resume without an extra tick.
  await page.locator('#pause').evaluate(b=>b.click());await root.evaluate(e=>e.focus());
  // A pause releases the player's held physical buttons. Prove that release as its own genuine tick, then plan the remaining trajectory from what the game actually displays.
  await d.act(0);const resumed=await d.read(),expected=resumed.age===mid.age+1?replay({...mid,rails:[...mid.rails]},[0]):null;assert.deepEqual(d.vector(resumed),d.vector(expected),'pause resumes with real released sample');
  const tail=await d.plan();await d.execute(tail.events);await d.release();const got=await d.read();
  assert.deepEqual(d.vector(got),d.vector(tail.state),'exact real browser replay after release');await verifyStop(v,got);
  await page.close();console.log('PASS five-size normal pointer-qualified cabinet, three actual LCD locales, true stop '+w+'x'+h);
 }
 // Isolated actual browser replay for every variant, negative timing and 46s late untimed challenge.
 for(let seed=0;seed<8;seed++){
  const v=await harness(844,390,'?short&seed='+seed,false);const start=await v.page.evaluate(()=>performance.now());const got=await v.d.win();const elapsed=await v.page.evaluate(()=>performance.now())-start;assert.ok(Math.abs(elapsed-got.age*1000/12)<170&&elapsed>=4000&&elapsed<=10500,'human-paced 12Hz exact duration '+seed+' '+elapsed);console.log('Actual real-browser simulated play duration '+seed+': '+elapsed+'ms / '+got.age+' ticks');await verifyStop(v,got);await v.page.close();
  const l=await harness(390,844,'?short&seed='+seed,true);const loss=await l.d.lose({noBrake:true});assert.equal(loss.reason,2);assert.deepEqual(await state(l.page),{found:1,ends:[false],scores:[],audio:0});await l.page.close();console.log('PASS exact short win + actual no-brake loss seed '+seed);
 }
 for(const [option,reason] of [[{noJump:true},1],[{weak:true},2],[{early:true},3]]){
  const v=await harness(390,844,'?short&untimed',false);await v.advance(46000);await setButton(v.page,'cut');await v.d.want('cut',0);
  const got=await v.d.lose(option);assert.equal(got.reason,reason);assert.deepEqual(await state(v.page),{found:1,ends:[false],scores:[],audio:0});await v.page.close();
 }
 const cutoff=await harness(390,844,'?short',false);await cutoff.d.press(2);await setButton(cutoff.page,'cut');await cutoff.d.want('phase',5);assert.deepEqual(await state(cutoff.page),{found:0,ends:[],scores:[],audio:0});await cutoff.page.close();
 const cutoff2=await harness(844,390,'?short',false);await initialTap(cutoff2);await setButton(cutoff2.page,'cut');await cutoff2.d.want('phase',5);assert.deepEqual(await state(cutoff2.page),{found:1,ends:[],scores:[],audio:0});await cutoff2.page.close();
 // Actual held pointer verifies duration changes the physics, beyond tapping launch on touch.
 const queued=await harness(390,844,'?short',true);const t0=await queued.page.evaluate(()=>performance.now());await initialTap(queued);const latency=await queued.page.evaluate(()=>performance.now())-t0;assert.ok(latency<=110,'first tap response latency '+latency);await queued.tapControl(16);await queued.tapControl(16);await queued.reach(async()=>await queued.d.n('launchpress')===3,'separate genuine rapid taps',16);assert.equal((await state(queued.page)).found,1);await queued.page.close();console.log('PASS real mobile tap latency '+latency+'ms and distinct queued tap edges');
 const hops=[];
 for(const long of [false,true]){
  const v=await harness(390,844,'?short',true);await initialTap(v);
  await v.reach(async()=>await v.d.n('phase')===1,'coast into ride',8);const startX=await v.d.n('x');
  const b=await v.root.locator('[data-trolley-control="32"]').boundingBox();assert.ok(b);
  await v.page.mouse.move(b.x+b.width/2,b.y+b.height/2);await v.page.mouse.down();
  const age=await v.d.n('age');await v.reach(async()=>await v.d.n('age')>=age+(long?9:1),'true pointer B duration',8);await v.page.mouse.up();
  await v.reach(async()=>await v.d.n('grounded')===1,'true landing',8);
  hops.push({apex:await v.d.n('apex'),range:(await v.d.n('x'))-startX});await v.d.want('jumps',1);await v.page.close();
 }
 assert.ok(hops[1].apex>hops[0].apex&&hops[1].range>hops[0].range);console.log('PASS actual held pointer short/long B '+JSON.stringify(hops));
 // Full mode: real selection, all eight course records, one loss/retry, reopen honest saved progression.
 const full=await harness(1280,800,'',false),{page,root,d}=full;
 await d.want('scene','title');assert.match(await root.locator('footer').innerText(),/Jay Chugstein.*Minecart Mayhem/i);
 await d.press(16);await d.want('scene','levels');await d.press(16);await d.want('scene','field');
 await d.lose({noBrake:true});await d.want('phase',4);await d.press(16);await d.want('phase',0);
 const scores=[],times=[];
 for(let i=0;i<8;i++){await d.want('stage',i);const s=await d.win();scores.push(s.score);times.push(s.age);assert.equal(s.v,0);console.log('PASS full physical course '+(i+1));if(i<7){await d.press(16);await d.want('phase',0);}}
 await d.press(16);await d.want('scene','complete');
 const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),trolleySave);
 assert.equal(saved.open,8);assert.deepEqual(saved.scores,scores);assert.deepEqual(saved.times,times);assert.equal(saved.best,Math.max(...scores));assert.ok(saved.stars.every(x=>x>=1));assert.equal((await state(page)).audio,0);
 await page.reload();await root.locator('[data-trolley-control="16"]:enabled').waitFor({timeout:12000});await d.want('scene','title');await d.want('open',8);assert.equal(await page.evaluate(()=>document.activeElement?.id),'back','host Return focus is preserved');await root.locator('[data-trolley-control="16"]').click();await d.want('stage',7);await root.evaluate(e=>e.focus());await d.press(16);await d.want('phase',0);assert.deepEqual(full.errors,[]);
 await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({open:8,best:-4})),trolleySave);await page.reload();await root.locator('[data-trolley-control="16"]:enabled').waitFor({timeout:12000});await d.want('open',1);await page.close();
 console.log('TROLLEY_BROWSER '+JSON.stringify({engine,sizes:5,variants:8,actualLosses:['gap','overshoot','weak brake','early stop'],hops,fullCourses:8,save:true,cut:true,audio:0,rgbaPixels:131072}));
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
