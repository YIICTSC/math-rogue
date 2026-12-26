import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {unpackCarryAttrs,planStairs,oracleCarry,assertCarryGeometry} from './fixtures/stair-carry-driver.mjs';
const engine=process.env.CARRY_ENGINE??'chromium',proof=process.env.CARRY_PROOF;
const work=await mkdtemp(join(tmpdir(),'carry-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/stair-carry-workshop/',SAVE='learning-rogue:stair-carry-workshop:v1';
const source=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {StairCarryWorkshop} from './src/mini-games/after-school-rush/pocket/stair-carry-workshop/StairCarryWorkshop';
const q=new URLSearchParams(location.search),short=q.has('short');
window.carryProof={found:0,ends:[],scores:[],audio:0};
const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.carryProof.audio++;return old.apply(this,a)};
if(window.AudioContext){const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.carryProof.audio++;return osc.apply(this,a)};const buf=AudioContext.prototype.createBufferSource;AudioContext.prototype.createBufferSource=function(...a){window.carryProof.audio++;return buf.apply(this,a)}}
function App(){
 const back=useRef(null),[language,L]=useState('HIRAGANA'),[mono,M]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{back.current?.focus();},[]);
 return <><div className="qa-tools"><button id="lang" onClick={()=>L(language==='HIRAGANA'?'ENGLISH':language==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id="palette" onClick={()=>M(!mono)}>MONO</button><button id="pause" onClick={()=>P(!pause)}>PAUSE</button><button id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button id="back" ref={back} data-asr-library-back>Back</button>}
 <StairCarryWorkshop embedded={short} languageMode={language} palette={mono?'pocket':'original'} hostOwnsDeadline={q.has('host')} untimedTrial={q.has('untimed')} hostTimedOut={cut} paused={pause} getSfxLevel={()=>0}
 onPlayable={()=>window.carryProof.found++} onTrialEnd={short?n=>window.carryProof.ends.push(n):undefined} onScore={n=>window.carryProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);`;
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/stair-carry-workshop/'+n,[n.endsWith('.wasm')&&process.env.CARRY_TEMP_WASM||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
  const root=page.locator('.stair-carry-workshop'),lcd=root.locator('canvas');
  await root.locator('[data-carry-control="16"]:enabled').waitFor({timeout:12000});
  const val=async k=>await root.getAttribute('data-carry-'+k.toLowerCase()),n=async k=>Number(await val(k));
  const state=async()=>unpackCarryAttrs(await root.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('carry')).map(([k,v])=>[k.slice(5).toLowerCase(),v]))));
  const want=async(k,x)=>{for(let i=0;i<70;i++){if(String(await val(k))===String(x))return;await page.clock.runFor(17);}assert.equal(await val(k),String(x),k);};
  const send=async key=>{
   if(!key)return;
   if(touch){const b=root.locator('[data-carry-control="'+key+'"]'),r=await b.boundingBox();assert.ok(r&&await b.isEnabled());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
   else{await root.evaluate(e=>e.focus());await page.keyboard.press(map[key]);}
  };
  const advanceTo=async goal=>{
   for(let guard=0;guard<1500;guard++){
    const t=await n('ticks');if(t===goal)return;
    assert(t<goal,'deterministic frame exceeded '+goal+'/'+t);assert.equal(await n('phase'),0,'not terminal before requested frame');
    await page.clock.runFor(Math.max(17,Math.min(1400,120*(goal-t-1))));
   }throw Error('No deterministic clock progress '+goal);
  };
  const advance=async count=>{if(count)await advanceTo(await n('ticks')+count);};
  const step=async(key=0)=>{const before=await n('ticks');await send(key);await advanceTo(before+1);};
  const stream=async cmd=>{for(const key of cmd){assert.equal(await n('phase'),0);await step(key);}};
  const streamChecked=async seq=>{for(const key of seq){const before=await state();assert.equal(before.phase,0);const expected=oracleCarry(before,key);await step(key);const after=await state();assert.deepEqual(after,expected,'real input '+key);assertCarryGeometry(after,assert);}};
  const solve=async()=>{const before=await state(),p=planStairs(before);assert(p.inputs);await streamChecked(p.inputs);return await state();};
  return {page,root,lcd,val,n,want,send,advance,step,stream,streamChecked,solve,state,errors};
 }
 const qa=p=>p.evaluate(()=>window.carryProof);

 function actualWin(s){assert.equal(s.phase,1);assert.equal(s.x,s.exit);assert(s.lifts>0&&s.places>0&&s.climbs>0&&s.carried>0);assert.equal(s.score,Math.max(100,1000-s.moves*10));assertCarryGeometry(s,assert);}
 async function capture(a,label){if(!proof)return;await a.page.screenshot({path:join(proof,label+'.png')});}
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const a=await harness(w,h,'?short&host'),{page,root,lcd,n,want,advance,state,solve,streamChecked,errors}=a;
  console.log(engine,w,h);
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-carry-lang'),'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-carry-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+k);assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible');}
  await want('ticks',0);await want('stage',8);await want('left',-1);await want('untimed',1);await want('moves',0);assert.equal((await qa(page)).found,0);
  await advance(8);await want('started',0);assert.equal((await qa(page)).found,0);
  // Trusted real keys/touches: pick x2, carry to x4, drop x5, climb onto
  // the placed box. This is not a synthetic visual or pre-set solved state.
  await streamChecked([16,2,2,2]);const carried=await state();assert.equal(carried.x,4);assert.equal(carried.held,1);assert.equal(carried.lifts,1);assert.equal(carried.carried,3);
  assert.equal((await qa(page)).found,1);assert.equal(carried.boxes[2],0);
  await streamChecked([32,4]);const mid=await state();assert.equal(mid.x,5);assert.equal(mid.height,2);assert.equal(mid.boxes[5],1);assert.equal(mid.placed[5],1);assert.equal(mid.held,0);assert.equal(mid.moves,6);assert.equal(mid.climbs,1);
  if(w===844&&engine==='chromium'&&proof){
   await page.locator('#palette').evaluate(x=>x.click());await page.clock.runFor(17);
   const png=Buffer.from(await lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
   const orig=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   const img=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const out=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([out.info.width,out.info.height,out.info.channels],[256,128,4]);
   for(let y=0;y<128;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,o=(Math.floor(y/2)*128+Math.floor(x/2))*4;assert(out.data.subarray(k,k+4).equals(orig.data.subarray(o,o+4)),'real nearest RGBA');}
   await writeFile(join(proof,'lab--pocket-stair-carry-workshop.webp'),img);await writeFile(join(proof,'carry-thumb-state.json'),JSON.stringify(mid,null,2));await capture(a,'carry-real-stair');
   const jp=await lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').evaluate(x=>x.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-carry-lang'),'1');const en=await lcd.evaluate(c=>c.toDataURL());assert.notEqual(en,jp);
   await page.locator('#lang').evaluate(x=>x.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-carry-lang'),'0');const kanji=await lcd.evaluate(c=>c.toDataURL());assert.notEqual(kanji,en);assert.notEqual(kanji,jp);
   await page.locator('#palette').evaluate(x=>x.click());await page.clock.runFor(17);assert.notEqual(await lcd.evaluate(c=>c.toDataURL()),kanji);
  }
  actualWin(await solve());assert.equal(await n('moves'),15);
  assert.deepEqual((await qa(page)).ends,[true]);assert.equal((await qa(page)).found,1);assert.deepEqual((await qa(page)).scores,[850]);assert.equal((await qa(page)).audio,0);
  const after=await lcd.boundingBox();assert.ok(after&&Math.abs(after.x-g.x)<1&&Math.abs(after.y-g.y)<1&&Math.abs(after.width-g.width)<1,'stable LCD');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE),null);
  const t=await n('ticks');await page.clock.runFor(4000);await want('ticks',t);assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);
  if(w===390||w===844)await capture(a,'carry-'+engine+'-'+w);await page.close();
 }
 // An actual two-height ledge cannot be climbed. Reposition and reclaim a box.
 {
  const a=await harness(1280,800,'?short&host'),{page,streamChecked,state,solve,errors}=a;
  await streamChecked([16,2,2,2,2]);const low=await state();assert.equal(low.x,5);assert.equal(low.held,1);
  await streamChecked([4]);const blocked=await state();assert.equal(blocked.x,5);assert.equal(blocked.height,1);assert.equal(blocked.event,7);
  await streamChecked([1,8,32,16]);const reused=await state();assert.equal(reused.x,4);assert.equal(reused.reclaims,1);assert.equal(reused.held,1);
  actualWin(await solve());assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 // Untimed Jikkuri waits beyond the host's timed window but real move
 // exhaustion still fails. The timed host cut is not a duplicate callback.
 {
  const a=await harness(844,390,'?short&host&untimed'),{page,n,want,streamChecked,solve,errors}=a;
  await page.clock.runFor(43000);assert(await n('ticks')>=300);await want('phase',0);await want('moves',0);assert.equal((await qa(page)).found,0);await want('left',-1);
  await page.locator('#cut').evaluate(x=>x.click());await want('cut',0);await streamChecked([16,2,2]);const tick=await n('ticks'),x=await n('x');
  await page.locator('#pause').evaluate(x=>x.click());await page.clock.runFor(6000);await want('ticks',tick);await want('x',x);
  await page.locator('#pause').evaluate(x=>x.click());actualWin(await solve());assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 for(const flag of ['?short&host','?short&host&untimed']){
  const a=await harness(1280,800,flag),{page,streamChecked,want,n,errors}=a;
  await streamChecked(Array(36).fill(8));await want('phase',2);await want('reason',1);await want('moves',36);await want('x',1);assert.deepEqual((await qa(page)).ends,[false]);
  assert.equal((await qa(page)).found,1);assert.equal((await qa(page)).audio,0);const t=await n('ticks');await page.clock.runFor(3000);await want('ticks',t);assert.deepEqual((await qa(page)).ends,[false]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(844,390,'?short&host'),{page,root,want,n}=a;await page.locator('#cut').evaluate(x=>x.click());await want('phase',3);await want('cut',1);const t=await n('ticks');await page.clock.runFor(3000);await want('ticks',t);assert.equal((await qa(page)).found,0);assert.deepEqual((await qa(page)).ends,[]);assert.ok(await root.locator('[data-carry-control="16"]').isDisabled());await page.close();
 }
 {
  const a=await harness(844,390,'?short'),{page,n,want}=a;await page.clock.runFor(39000);await want('phase',3);await want('reason',2);await want('moves',0);assert.deepEqual((await qa(page)).ends,[false]);assert.equal((await qa(page)).found,0);await page.close();
 }
 // Real full-game normal entry, each independently solved room and saved
 // per-room minimum moves; leave, reopen and preserve high-water mark.
 {
  const a=await harness(1280,800,'',false),{page,send,want,state,n,solve,errors}=a;await want('scene','title');assert.equal(await page.evaluate(()=>document.activeElement.id),'back');
  await send(32);await want('scene','guide');await send(16);await want('scene','levels');await send(16);await want('scene','field');
  const records=[];
  for(let level=0;level<8;level++){
   await want('level',level);await want('phase',0);await want('left',-1);const win=await solve();actualWin(win);records.push(win.moves);await want('open',Math.min(8,level+2));
   const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE);assert.equal(save.open,Math.min(8,level+2));assert.deepEqual(save.records.slice(0,records.length),records);console.log('full room '+(level+1),win.moves,win.lifts,win.places,win.climbs,win.reclaims);
   await send(16);await want('scene',level===7?'complete':'field');
  }
  await capture(a,'carry-'+engine+'-complete');assert.equal((await qa(page)).scores.length,8);assert.equal((await qa(page)).audio,0);assert.deepEqual(errors,[]);
  await page.reload();await a.root.locator('[data-carry-control="16"]:enabled').waitFor({timeout:12000});await want('scene','title');await want('open',8);await want('records',records.join(','));await send(16);await want('scene','levels');await want('stage',7);await send(16);await want('level',7);assert.equal(await n('moves'),0);await page.close();
 }
 console.log(engine+' actual five sizes, real stair climb/carry/place, reclaim, true loss, late Jikkuri, cut/timeout, full8, saved minimum moves, 3 LCD languages, two palettes and silence verified');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
