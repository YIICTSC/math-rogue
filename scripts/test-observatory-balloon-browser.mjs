import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {balloonDriver,balloonSave} from './fixtures/observatory-balloon-driver.mjs';
const proof=process.env.BALLOON_PROOF,engine=process.env.BALLOON_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'balloon-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/observatory-balloon/';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {ObservatoryBalloon} from './src/mini-games/after-school-rush/pocket/observatory-balloon/ObservatoryBalloon';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.balloonProof={found:0,ends:[],scores:[],audio:0};",
 "const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.balloonProof.audio++;return original.apply(this,a)};",
 "if(window.AudioContext){const create=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.balloonProof.audio++;return create.apply(this,a)};}",
 "function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState('pocket'),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button type='button' id='ink' onClick={()=>I(ink==='pocket'?'original':ink==='original'?'mono':'pocket')}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<ObservatoryBalloon embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={short} untimedTrial={q.has('untimed')} trialVariant={Number(q.get('seed')??0)} getSfxLevel={()=>1}",
 "onPlayable={()=>window.balloonProof.found++} onTrialEnd={short?n=>window.balloonProof.ends.push(n):undefined} onScore={n=>window.balloonProof.scores.push(n)}/></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/observatory-balloon/'+n,[(n.endsWith('wasm')&&process.env.BALLOON_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
  const now=new Date('2026-12-25T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(url+flags);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const root=page.locator('.observatory-balloon'),lcd=root.locator('canvas');
  await root.locator('[data-balloon-control="16"]:enabled').waitFor({timeout:12000});
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name,delta=48)=>{for(let i=0;i<220;i++){if(await f())return;await advance(delta);}throw Error(name+' missing');};
  const tapControl=touch?async mask=>{
   const button=root.locator('[data-balloon-control="'+mask+'"]'),box=await button.boundingBox();
   assert.ok(box&&await button.isVisible()&&await button.isEnabled(),'visible enabled control '+mask);
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  }:undefined;
  const d=balloonDriver({host:root,advance,hold,reach,tapControl});
  await root.evaluate(e=>e.focus());
  return {page,root,lcd,d,advance,hold,errors,reach};
 }
 const state=p=>p.evaluate(()=>window.balloonProof);
 const raw=async lcd=>Buffer.from(await lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
 async function setButton(page,id){await page.locator('#'+id).evaluate(b=>b.click());await page.clock.runFor(16);}
 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 for(const [w,h] of sizes){
  const {page,root,lcd,d,advance,hold,errors,reach}=await harness(w,h,'?short&seed=0'+(w===390?'&untimed':''));
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06,'2:1 LCD '+w);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-balloon-lang'),'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-balloon-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+w+' '+k);assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible '+w+' '+k);}
  await d.want('phase',0);await d.want('strokes',0);await d.want('limit',4);await d.want('goal',38);
  await d.press(2);await d.want('strokes',0);assert.equal((await state(page)).found,0);
  if(w===390){
   await advance(47500);await d.want('phase',0);await d.want('strokes',0);await d.want('air',0);
   await setButton(page,'cut');await d.want('cut',0);await d.want('phase',0);
  }
  await d.jump(32);assert.equal((await state(page)).found,1);
  // Holding another key while already airborne does not use an extra stroke.
  const keyup=await hold('x');await advance(70);await keyup();await d.want('strokes',1);
  await reach(async()=>await d.n('phase')===0,'first full compression',16);await d.want('landings',1);assert.ok(await d.n('air')>0);
  await d.jump(32);
  // A deterministic pose exactly four compression ticks into the second landing.
  await reach(async()=>await d.n('phase')===2&&await d.n('plate')===432,'gameplay capture state',16);
  assert.equal(await d.n('quality'),100);await d.want('strokes',2);assert.ok(await d.n('air')>2800);
  if(w===844&&proof){
   const original=await raw(lcd);
   const {data:pixels,info:nativeInfo}=await sharp(original).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.equal(nativeInfo.width,128);assert.equal(nativeInfo.height,64);assert.equal(nativeInfo.channels,4);
   const doubled=Buffer.alloc(256*128*4);
   for(let y=0;y<64;y++)for(let x=0;x<128;x++){
    const src=(y*128+x)*4;
    for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)pixels.copy(doubled,((2*y+dy)*256+2*x+dx)*4,src,src+4);
   }
   const img=await sharp(doubled,{raw:{width:256,height:128,channels:4}}).webp({lossless:true}).toBuffer();
   const {data:roundtrip,info:encodedInfo}=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.equal(encodedInfo.width,256);assert.equal(encodedInfo.height,128);assert.equal(encodedInfo.channels,4);
   assert.deepEqual(roundtrip,doubled,'every original LCD RGBA pixel repeats exactly 2x2 without interpolation or loss');
   await writeFile(join(proof,'balloon-original-lcd-'+engine+'.png'),original);
   console.log('Verified all 128x64 original LCD pixels exactly replicated into 256x128 lossless WebP');
   await writeFile(join(proof,'roof--pocket-observatory-balloon.webp'),img);
   await writeFile(join(proof,'witness-'+engine+'.json'),JSON.stringify({plate:await d.n('plate'),strokes:await d.n('strokes'),air:await d.n('air'),streak:await d.n('streak'),phase:await d.n('phase'),frame:await d.n('frame'),variant:await d.n('variant'),lang:2,palette:'pocket'},null,2));
   await page.screenshot({path:join(proof,'balloon-real-gameplay-'+engine+'.png')});
  }
  await setButton(page,'pause');const freeze=await d.n('frame'),before=await raw(lcd);const release=await hold('z');await advance(250);await release();await d.want('frame',freeze);await d.want('strokes',2);
  await setButton(page,'lang');assert.equal(await lcd.getAttribute('data-balloon-lang'),'1');assert.notDeepEqual(await raw(lcd),before);assert.match(await root.locator('figcaption').innerText(),/short hop/i);
  await setButton(page,'lang');assert.equal(await lcd.getAttribute('data-balloon-lang'),'0');await setButton(page,'lang');assert.equal(await lcd.getAttribute('data-balloon-lang'),'2');assert.doesNotMatch(await root.locator('figcaption').innerText(),/[\u3400-\u9fff]/);
  await setButton(page,'ink');assert.notDeepEqual(await raw(lcd),before);await setButton(page,'ink');assert.notDeepEqual(await raw(lcd),before);await setButton(page,'ink');
  await setButton(page,'pause');await root.evaluate(e=>e.focus());await d.win();await d.want('stars',3);assert.deepEqual(await state(page),{found:1,ends:[true],scores:[await d.n('score')],audio:0});
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),balloonSave),null);assert.deepEqual(errors,[]);
  if(proof&&(w===390||w===844))await page.screenshot({path:join(proof,'balloon-'+engine+'-'+w+'.png')});
  await page.close();console.log('PASS five-size cabinet/input/language/mono/true win/no audio '+w+'x'+h);
 }
 for(let seed=0;seed<8;seed++){
  const v=await harness(844,390,'?short&seed='+seed,false);await v.d.win();assert.deepEqual((await state(v.page)).ends,[true]);assert.ok(await v.d.n('peak')>=await v.d.n('goal'));await v.page.close();
  const n=await harness(390,844,'?short&seed='+seed,true);await n.d.lose();assert.deepEqual(await state(n.page),{found:1,ends:[false],scores:[],audio:0});await n.page.close();
 }
 console.log('PASS all eight distinct short spring/leak variants, real long-hop clear and low-hop loss');
 const cutoff=await harness(390,844,'?short',false);await cutoff.d.press(2);await setButton(cutoff.page,'cut');await cutoff.d.want('phase',6);assert.deepEqual(await state(cutoff.page),{found:0,ends:[],scores:[],audio:0});await cutoff.page.close();
 const cutoff2=await harness(844,390,'?short',false);await cutoff2.d.partial(1);await setButton(cutoff2.page,'cut');await cutoff2.d.want('phase',6);assert.deepEqual(await state(cutoff2.page),{found:1,ends:[],scores:[],audio:0});await cutoff2.page.close();
 const lateLose=await harness(390,844,'?short&untimed',false);await lateLose.advance(47500);await setButton(lateLose.page,'cut');await lateLose.d.lose();assert.deepEqual((await state(lateLose.page)).ends,[false]);await lateLose.page.close();
 console.log('PASS Rush cutoff does not double-notify, untimed delayed Jikkuri true win and loss');
 const full=await harness(1280,800,'',false),{page,root,d}=full;
 await d.want('scene','title');assert.match(await root.locator('footer').innerText(),/Jay Chugstein.*Balloon Babe/i);
 await d.press(16);await d.want('scene','levels');await d.press(16);await d.want('scene','field');
 // Full pause freezes real physics in flight or pump motion.
 await d.jump(32);await d.press(64);await d.want('pause',1);let frame=await d.n('frame');await full.advance(2000);await d.want('frame',frame);await d.press(16);await d.want('pause',0);
 // Finish this mixed run, then start a fresh stage from the list and test genuine loss.
 await d.win();await d.press(32);await d.want('scene','levels');await d.want('stage',0);await d.press(16);await d.lose();await d.press(16);await d.want('phase',0);await d.want('strokes',0);
 const scores=[],peaks=[];
 for(let i=0;i<8;i++){
  await d.want('stage',i);await d.win();await d.want('stars',3);scores.push(await d.n('score'));peaks.push(await d.n('peak'));
  await d.want('open',Math.min(i+2,8));const record=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),balloonSave);
  assert.equal(record.open,Math.min(i+2,8));assert.deepEqual(record.stars,Array.from({length:8},(_,j)=>j<=i?3:0));
  assert.deepEqual(record.scores,Array.from({length:8},(_,j)=>scores[j]??0));assert.deepEqual(record.peaks,Array.from({length:8},(_,j)=>peaks[j]??0));assert.equal(record.best,Math.max(...scores));
  await d.press(16);
 }
 await d.want('scene','complete');assert.equal((await state(page)).audio,0);assert.deepEqual(full.errors,[]);
 await page.reload();await root.locator('[data-balloon-control="16"]:enabled').waitFor({timeout:12000});await d.want('scene','title');await d.want('open',8);await d.want('best',Math.max(...scores));
 await root.evaluate(e=>e.focus());await d.press(16);await d.want('scene','levels');await d.want('stage',7);
 await page.close();console.log('PASS real eight full observatory courses, pause, true failure+retry, score/stars/altitude records restored by reload');
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
