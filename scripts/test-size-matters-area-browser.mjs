import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {areaActions,shortWin,shortLose,PERIOD,count} from './fixtures/size-matters-area-driver.mjs';
const engine=process.env.SIZE_ENGINE??'chromium',proof=process.env.SIZE_PROOF;
const work=await mkdtemp(join(tmpdir(),'area-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/size-matters-area-studio/',SAVE='learning-rogue:size-matters-area-studio:v1';
const source=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {SizeMattersArea} from './src/mini-games/after-school-rush/pocket/size-matters-area-studio/SizeMattersArea';
const q=new URLSearchParams(location.search),short=q.has('short');
window.areaProof={found:0,ends:[],scores:[],audio:0};
const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.areaProof.audio++;return old.apply(this,a)};
if(window.AudioContext){const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.areaProof.audio++;return osc.apply(this,a)};}
function App(){
 const back=useRef(null),[language,L]=useState('HIRAGANA'),[mono,M]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{back.current?.focus();},[]);
 return <><div className="qa-tools"><button id="lang" onClick={()=>L(language==='HIRAGANA'?'ENGLISH':language==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id="palette" onClick={()=>M(!mono)}>MONO</button><button id="pause" onClick={()=>P(!pause)}>PAUSE</button><button id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button id="back" ref={back} data-asr-library-back>Back</button>}
 <SizeMattersArea embedded={short} languageMode={language} palette={mono?'pocket':'original'} hostOwnsDeadline={q.has('host')} hostTimedOut={cut} paused={pause} getSfxLevel={()=>0}
 onPlayable={()=>window.areaProof.found++} onTrialEnd={short?n=>window.areaProof.ends.push(n):undefined} onScore={n=>window.areaProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);`;
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/size-matters-area-studio/'+n,[n.endsWith('.wasm')&&process.env.SIZE_TEMP_WASM||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
  const root=page.locator('.size-matters-area-studio'),lcd=root.locator('canvas');
  await root.locator('[data-area-control="16"]:enabled').waitFor({timeout:12000});
  const val=async k=>await root.getAttribute('data-area-'+k.toLowerCase()),n=async k=>Number(await val(k));
  const want=async(k,x)=>{for(let i=0;i<40;i++){if(String(await val(k))===String(x))return;await page.clock.runFor(17);}assert.equal(await val(k),String(x),k);};
  const send=async key=>{
   if(!key)return;
   if(touch){const b=root.locator('[data-area-control="'+key+'"]'),r=await b.boundingBox();assert.ok(r&&await b.isEnabled());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
   else{await root.evaluate(e=>e.focus());await page.keyboard.press(map[key]);}
  };
  const step=async(key=0)=>{
   assert.equal(await n('phase'),0,'before live tick');const before=await n('ticks');await send(key);await want('ticks',before+1);
  };
  const stream=async(actions)=>{for(const key of actions){if(await n('phase')!==0)break;await step(key);}};
  return {page,root,lcd,val,n,want,send,step,stream,errors};
 }
 const qa=p=>p.evaluate(()=>window.areaProof);
 const snapshot=async a=>{
  const cells=(await a.val('cells')).split('|').map(s=>s.split('').map(Number));const fields=['phase','feedback','kind','cursor','axis','cutAt','picked'];
  return {...Object.fromEntries(await Promise.all(fields.map(async k=>[k,await a.n(k)]))),cells};
 };
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const a=await harness(w,h,'?short&host'),{page,root,lcd,n,want,step,stream,errors}=a;
  console.log(engine,w,h);
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-area-lang'),'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-area-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+k);assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible');}
  await want('ticks',0);await want('stage',8);await want('left',-1);await want('untimed',1);await want('kind',0);await want('areas','8,9,0');assert.equal((await qa(page)).found,0);
  const before=await snapshot(a);assert.deepEqual(before.cells.map(count),[8,9,0]);
  await step(2);await want('cursor',1);await want('ticks',1);assert.equal((await qa(page)).found,1);
  if(w===844&&engine==='chromium'&&proof){
   await page.locator('#palette').evaluate(x=>x.click());await page.clock.runFor(17);
   await want('kind',0);await want('cursor',1);await want('done',0);await want('areas','8,9,0');
   const png=await lcd.evaluate(c=>c.toDataURL().split(',')[1]);
   const image=await sharp(Buffer.from(png,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   await writeFile(join(proof,'lab--pocket-size-matters-area-studio.webp'),image);
   await page.screenshot({path:join(proof,'area-real-comparison-chromium.png')});
  }
  await step(16);await want('feedback',1);await want('done',1);await want('subleft',9);await want('subright',8);
  await step(16);await want('kind',1);await want('areas','8,0,0');
  // Real equal-area cut, not merely equal bounding rectangles.
  await step(16);await want('feedback',1);await want('subleft',4);await want('subright',4);await want('done',2);
  if(w===844&&engine==='chromium'&&proof)await page.screenshot({path:join(proof,'area-real-cut-chromium.png')});
  await step(16);await want('kind',2);await want('areas','6,7,6');
  await step(16);await want('picked',0);await step(2);await step(2);await want('cursor',2);await step(16);await want('phase',1);await want('done',3);await want('life',3);await want('score',420);
  assert.deepEqual((await qa(page)).ends,[true]);assert.equal((await qa(page)).found,1);assert.equal((await qa(page)).audio,0);
  const after=await lcd.boundingBox();assert.ok(after&&Math.abs(after.x-g.x)<1&&Math.abs(after.y-g.y)<1&&Math.abs(after.width-g.width)<1,'stable LCD');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE),null);
  const ticks=await n('ticks');await page.clock.runFor(4000);await want('ticks',ticks);assert.deepEqual((await qa(page)).ends,[true]);
  if(proof&&(w===390||w===844))await page.screenshot({path:join(proof,'area-'+engine+'-'+w+'.png')});assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(390,844,'?short&host'),{page,want,n,stream,errors}=a;
  await page.locator('#pause').evaluate(x=>x.click());await page.clock.runFor(6000);await want('ticks',0);assert.equal((await qa(page)).found,0);await page.locator('#pause').evaluate(x=>x.click());
  await page.clock.runFor(43000);assert.ok(await n('ticks')>=300,'long untimed real native ticks');await want('phase',0);await want('life',3);await want('answers',0);await want('left',-1);
  const late=await n('ticks');await stream(shortWin);await want('phase',1);await want('ticks',late+shortWin.length);await want('score',420);assert.deepEqual((await qa(page)).ends,[true]);assert.equal((await qa(page)).found,1);assert.equal((await qa(page)).audio,0);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,want,n,stream,errors}=await harness(568,320,'?short&host');await stream(shortLose);
  await want('phase',2);await want('life',0);await want('wrong',3);await want('done',0);assert.deepEqual((await qa(page)).ends,[false]);assert.equal((await qa(page)).audio,0);
  const ticks=await n('ticks');await page.clock.runFor(5000);await want('ticks',ticks);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(844,390,'?short&host');const {page,want,step}=a;
  await step(2);await step(16);await step(16);await want('kind',1);await step(4);await want('axis',1);await step(16);await want('feedback',1);await want('subleft',4);await want('subright',4);await step(16);await want('kind',2);
  await step(16);await want('picked',0);await step(32);await want('picked',-1);await want('answers',2);await step(16);await step(2);await step(16);await want('feedback',2);await want('wrong',1);await want('life',2);await page.close();
 }
 {
  const {page,root,want,n}=await harness(844,390,'?short');await want('untimed',0);await want('left',-1);
  await page.locator('#cut').evaluate(x=>x.click());await want('phase',3);await want('cut',1);const ticks=await n('ticks');await page.clock.runFor(3000);await want('ticks',ticks);assert.equal((await qa(page)).found,0);assert.deepEqual((await qa(page)).ends,[]);assert.ok(await root.locator('[data-area-control="16"]').isDisabled());await page.close();
 }
 {
  const a=await harness(1280,800),{page,root,lcd,want,send,stream,n,errors}=a;
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');await send(32);await want('scene','guide');await send(16);await want('scene','levels');await send(16);await want('scene','field');
  for(let s=0;s<8;s++){
   await want('stage',s);let guard=0;
   while(await n('phase')===0&&guard++<40){
    const state=await snapshot(a),moves=areaActions(state);assert.ok(moves.length);await stream(moves);
   }
   await want('phase',1);await want('done',3+s);await want('life',3);await want('score',(3+s)*(100+s*10)+120);await send(16);if(s<7)await want('stage',s+1);
  }
  await want('scene','complete');const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE);assert.deepEqual(save,{open:8,best:1820});assert.equal((await qa(page)).scores.length,8);
  await page.reload();await root.locator('[data-area-control="16"]:enabled').waitFor();assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE),save);assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await send(16);await want('scene','levels');await send(16);await want('stage',7);await want('scene','field');await want('areas','12,13,0');await send(64);await want('pause',1);const ticks=await n('ticks');await page.clock.runFor(2000);await want('ticks',ticks);await send(16);await want('pause',0);
  const data=()=>lcd.evaluate(x=>x.toDataURL()),kana=await data();await page.locator('#lang').evaluate(b=>b.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-area-lang'),'1');const en=await data();assert.notEqual(kana,en);
  await page.locator('#lang').evaluate(b=>b.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-area-lang'),'0');const ja=await data();assert.notEqual(en,ja);await page.locator('#palette').evaluate(b=>b.click());await page.clock.runFor(17);assert.notEqual(ja,await data());
  assert.equal((await qa(page)).audio,0);assert.deepEqual(errors,[]);await page.close();
 }
 console.log(engine+' five 2:1 cabinets / 44px real touch; actual occupied-cell comparison, both equal cut axes, pair/cancel/wrong, 3-error true loss, long untimed real clear, 8 full wins and save/reload, host pause/cut, 3 languages/mono/silence verified');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
