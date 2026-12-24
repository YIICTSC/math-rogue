import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {prismDriver,prismSave,aimPrism} from './fixtures/prism-ball-driver.mjs';
const proof=process.env.PRISM_PROOF,engine=process.env.PRISM_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'prism-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/prism-ball-lab/';
const src=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PrismBallLab} from './src/mini-games/after-school-rush/pocket/prism-ball-lab/PrismBallLab';
const q=new URLSearchParams(location.search),short=q.has('short');
window.prismProof={found:0,ends:[],scores:[],audio:0,backs:0};
const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.prismProof.audio++;return original.apply(this,a)};
if(window.AudioContext){const create=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.prismProof.audio++;return create.apply(this,a)};}
function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{b.current?.focus();},[]);
 return <><div className="qa-tools"><button type="button" id="lang" onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button type="button" id="ink" onClick={()=>I(!ink)}>INK</button><button type="button" id="pause" onClick={()=>P(!pause)}>STOP</button><button type="button" id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button type="button" id="back" ref={b} data-asr-library-back onClick={()=>window.prismProof.backs++}>Back</button>}
 <PrismBallLab embedded={short} palette={ink?'pocket':'original'} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} getSfxLevel={()=>0}
 onPlayable={()=>window.prismProof.found++} onTrialEnd={short?n=>window.prismProof.ends.push(n):undefined} onScore={n=>window.prismProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);
`;
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/prism-ball-lab/'+n,[(n.endsWith('wasm')&&process.env.PRISM_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});let errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(url+flags);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const root=page.locator('.prism-ball-lab');await root.locator('[data-prism-control="16"]:enabled').waitFor({timeout:12000});
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name)=>{for(let i=0;i<80;i++){if(await f())return;await advance(16);}throw Error(name+' missing');};
  const tapControl=touch?async mask=>{const button=root.locator('[data-prism-control="'+mask+'"]'),box=await button.boundingBox();
   assert.ok(box&&await button.isVisible()&&await button.isEnabled(),'real enabled cabinet control '+mask);
   if(engine==='webkit')await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);else await button.tap({timeout:3000});
  }:undefined;
  const d=prismDriver({host:root,advance,hold,reach,tapControl});return{page,root,advance,hold,d,reach,tapControl,errors};
 }
 const proofState=page=>page.evaluate(()=>window.prismProof);
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  console.log(engine+' '+w+'x'+h);
  const {page,root,advance,d,tapControl,errors}=await harness(w,h,'?short&host');
  const lcd=root.locator('canvas'),g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06,'2:1 LCD');
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-prism-lang'),'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-prism-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+w+' '+k);
   assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'screen bounds '+w+' '+k);}
  await root.evaluate(e=>e.focus());await d.want('untimed',1);await d.want('left',-1);await d.want('stage',8);
  if(tapControl){const x=await d.n('x'),age=await d.n('age');await tapControl(2);await d.step(age);assert.ok(await d.n('x')>x,'real touch direction applied');}
  if(w===390){
   await d.partial();await d.want('phase',0);await d.waitTicks(1200);await d.want('phase',0);
   const state=await d.snap();await page.locator('#pause').evaluate(b=>b.click());await advance(500);
   assert.equal(await d.n('age'),state.age);await page.locator('#pause').evaluate(b=>b.click());await root.evaluate(e=>e.focus());
  }
  const won=await d.win();assert.equal(won.modes,2);assert.equal(won.remaining,0);assert.ok(won.switches>0);assert.ok(won.sealHits>0);
  if(w===390)assert.ok(won.age>=1200,'real late Jikkuri');
  const after=await lcd.boundingBox();assert.ok(after&&Math.abs(after.y-g.y)<1&&Math.abs(after.x-g.x)<1&&Math.abs(after.width-g.width)<1,'LCD stable across outcome');
  const p=await proofState(page);assert.deepEqual(p.ends,[true]);assert.equal(p.found,1);assert.equal(p.audio,0);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),prismSave),null);
  if(proof&&(w===390||w===844))await page.screenshot({path:join(proof,'prism-'+engine+'-'+w+'.png')});
  assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,advance,errors}=await harness(1280,800);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');await root.evaluate(e=>e.focus());
  await d.press(16);await d.want('scene','levels');await d.press(16);await d.want('stage',0);
  const lost=await d.lose();assert.equal(lost.damage,4);await d.press(16);await d.want('phase',0);
  assert.equal(await d.n('lives'),4);assert.equal(await d.n('remaining'),2);
  for(let level=0;level<8;level++){
   await d.want('stage',level);console.log(engine+' full stage '+level);
   if(level===5){
    await d.waitTicks(6);
    const age=await d.n('age');assert.equal(age,6);assert.equal(await d.n('phase'),0);assert.equal(await d.n('modes'),4);
    if(proof){
     const raw=await root.locator('canvas').evaluate(c=>c.toDataURL().split(',')[1]);
     await writeFile(join(proof,'lab--pocket-prism-ball-lab.webp'),await sharp(Buffer.from(raw,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer());
     await page.screenshot({path:join(proof,'prism-gameplay-'+engine+'.png')});
    }
   }
   await d.win();await d.press(16);
  }
  await d.want('scene','complete');const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),prismSave);
  assert.equal(save.open,8);assert.deepEqual(save.cleared,[0,1,2,3,4,5,6,7]);assert.ok(save.best>=210);assert.equal((await proofState(page)).scores.length,8);
  await page.reload();await root.locator('[data-prism-control="16"]:enabled').waitFor();assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),prismSave),save);
  await root.evaluate(e=>e.focus());await d.press(16);await d.press(16);await d.want('stage',7);
  await d.press(64);await d.want('pause',1);const frozen=await d.n('age');await advance(700);await d.want('age',frozen);
  const data=()=>root.locator('canvas').evaluate(c=>c.toDataURL());const jp=await data();await page.locator('#lang').evaluate(b=>b.click());await advance(17);assert.equal(await root.locator('canvas').getAttribute('data-prism-lang'),'1');const en=await data();assert.notEqual(jp,en);
  await page.locator('#lang').evaluate(b=>b.click());await advance(17);assert.equal(await root.locator('canvas').getAttribute('data-prism-lang'),'0');const ja=await data();assert.notEqual(ja,en);assert.notEqual(ja,jp);
  await page.locator('#ink').evaluate(b=>b.click());await advance(17);assert.notEqual(await data(),ja);
  await root.evaluate(e=>e.focus());await d.press(16);await d.want('pause',0);
  await page.locator('#back').evaluate(b=>b.click());assert.equal((await proofState(page)).backs,1);
  assert.equal((await proofState(page)).audio,0);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d}=await harness(568,320,'?short&host');await root.evaluate(e=>e.focus());
  const blocked=await d.drive(()=>2,s=>s.blocked>0,120);assert.equal(blocked.remaining,2);assert.equal(blocked.mode,0);
  const seal=await d.drive(s=>aimPrism(s,s.seal),s=>s.sealHits>0,300);assert.ok(seal.remaining>0&&seal.phase===0);
  await d.lose();assert.deepEqual((await proofState(page)).ends,[false]);await page.close();
 }
 {
  const {page,root,d}=await harness(390,844,'?short&host');await root.evaluate(e=>e.focus());await d.waitTicks(1200);
  await d.lose();assert.deepEqual((await proofState(page)).ends,[false]);assert.equal((await proofState(page)).audio,0);await page.close();
 }
 {
  const {page,root,d,advance}=await harness(844,390,'?short');await d.want('untimed',0);await d.want('left',-1);
  await page.locator('#cut').evaluate(b=>b.click());await d.want('phase',3);const before=await d.n('age');await advance(5000);await d.want('age',before);
  assert.deepEqual((await proofState(page)).ends,[]);assert.ok(await root.locator('[data-prism-control="16"]').isDisabled());await page.close();
 }
 console.log(engine+': 5 viewports 2:1 LCD 44px controls; actual touch, complete 9 boards and natural losses, wrong mode/locked seal, 48s Jikkuri win/loss, host cutoff, in-LCD 3 languages / mono, full save + Back, silent.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
