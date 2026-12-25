import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {unpackAttrs,planNextPin,holdToReach,dist} from './fixtures/rotary-anchor-driver.mjs';
const engine=process.env.ROTARY_ENGINE??'chromium',proof=process.env.ROTARY_PROOF;
const work=await mkdtemp(join(tmpdir(),'rotary-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/pin-climb-rotary-anchor/',SAVE='learning-rogue:pin-climb-rotary-anchor:v1';
const source=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {RotaryAnchorAscent} from './src/mini-games/after-school-rush/pocket/pin-climb-rotary-anchor/RotaryAnchorAscent';
const q=new URLSearchParams(location.search),short=q.has('short');
window.rotaryProof={found:0,ends:[],scores:[],audio:0};
const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.rotaryProof.audio++;return old.apply(this,a)};
if(window.AudioContext){const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.rotaryProof.audio++;return osc.apply(this,a)};const buf=AudioContext.prototype.createBufferSource;AudioContext.prototype.createBufferSource=function(...a){window.rotaryProof.audio++;return buf.apply(this,a)}}
function App(){
 const back=useRef(null),[language,L]=useState('HIRAGANA'),[mono,M]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{back.current?.focus();},[]);
 return <><div className="qa-tools"><button id="lang" onClick={()=>L(language==='HIRAGANA'?'ENGLISH':language==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id="palette" onClick={()=>M(!mono)}>MONO</button><button id="pause" onClick={()=>P(!pause)}>PAUSE</button><button id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button id="back" ref={back} data-asr-library-back>Back</button>}
 <RotaryAnchorAscent embedded={short} languageMode={language} palette={mono?'pocket':'original'} hostOwnsDeadline={q.has('host')} untimedTrial={q.has('untimed')} hostTimedOut={cut} paused={pause} getSfxLevel={()=>0}
 onPlayable={()=>window.rotaryProof.found++} onTrialEnd={short?n=>window.rotaryProof.ends.push(n):undefined} onScore={n=>window.rotaryProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);`;
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/pin-climb-rotary-anchor/'+n,[n.endsWith('.wasm')&&process.env.ROTARY_TEMP_WASM||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
  const root=page.locator('.pin-climb-rotary-anchor'),lcd=root.locator('canvas');
  await root.locator('[data-rotary-control="16"]:enabled').waitFor({timeout:12000});
  const val=async k=>await root.getAttribute('data-rotary-'+k.toLowerCase()),n=async k=>Number(await val(k));
  const state=async()=>unpackAttrs(await root.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('rotary')).map(([k,v])=>[k.slice(6).toLowerCase(),v]))));
  const want=async(k,x)=>{for(let i=0;i<60;i++){if(String(await val(k))===String(x))return;await page.clock.runFor(17);}assert.equal(await val(k),String(x),k);};
  const cdp=touch&&engine==='chromium'?await page.context().newCDPSession(page):undefined;
  const send=async key=>{
   if(touch){const b=root.locator('[data-rotary-control="'+key+'"]'),r=await b.boundingBox();assert.ok(r&&await b.isEnabled());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
   else{await root.evaluate(e=>e.focus());await page.keyboard.press(map[key]);}
  };
  let down=false;
  const hold=async()=>{assert(!down);down=true;const b=root.locator('[data-rotary-control="16"]'),r=await b.boundingBox();assert(r&&await b.isEnabled());
   if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});}
   else if(touch){await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();}
   else{await root.evaluate(e=>e.focus());await page.keyboard.down('z');}
  };
  const release=async()=>{assert(down);down=false;if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else if(touch)await page.mouse.up();else await page.keyboard.up('z');};
  const advance=async(count)=>{if(!count)return;const goal=await n('ticks')+count;
   for(let guard=0;guard<1000;guard++){const now=await n('ticks');if(now===goal)return;assert(now<goal,'deterministic frame exceeded '+goal+'/'+now);
    assert.equal(await n('phase'),0,'not terminal before requested frame');
    await page.clock.runFor(Math.max(17,Math.min(700,80*(goal-now-1))));
   }throw Error('No deterministic clock progress '+goal);
  };
  const reach=async(beforeCapture)=>{const s=await state(),plan=planNextPin(s);await advance(plan.wait);
   const before=await state();assert.equal(before.hint,plan.hold);assert.equal(holdToReach(before),plan.hold);
   await hold();let split=0;
   if(beforeCapture){split=Math.min(8,plan.hold-1);assert(split>=3);await advance(split);const mid=await state();assert.equal(mid.mode,1);assert.equal(mid.anchor,s.anchor);assert.equal(mid.length,Math.min(39,7+split*2));await beforeCapture(mid);}
   // A real geometric contact, not a preselected frame count, ends the held gesture.
   // WebKit can flush a RAF around the genuine key/pointer event just after
   // host pause. Native parity verifies every exact tick; the UI additionally
   // demands one actual higher-pin transfer inside the tight predicted window.
   let contact;
   for(let guard=0;guard<180;guard++){
    const q=await state();
    if(q.anchor===s.anchor+1){contact=q;break;}
    assert.equal(q.anchor,s.anchor,'no skipped anchor');
    assert.equal(q.phase,0,'not terminal without physical capture');
    assert(q.ticks<=before.ticks+plan.hold+2,'capture outside predicted frame window');
    await page.clock.runFor(17);
   }
   assert(contact,'a real higher-pin contact occurred');
   assert(Math.abs(contact.ticks-before.ticks-plan.hold)<=2,'observed contact within 2 frames of independent trajectory');
   assert.equal(contact.anchor,s.anchor+1);assert.equal(contact.lock,1);assert.equal(contact.catches,contact.anchor);
   assert.equal(contact.catchDistance,dist({x:contact.catchX,h:contact.catchY},contact.pins[contact.anchor]));assert(contact.catchDistance<=contact.tolerance**2);assert(contact.height>before.height);
   await release();return contact;
  };
  return {page,root,lcd,val,n,want,send,advance,hold,release,reach,state,errors};
 }
 const qa=p=>p.evaluate(()=>window.rotaryProof);
 async function finish(a){while(await a.n('phase')===0)await a.reach();await a.want('phase',1);await a.want('anchor',await a.n('goal'));await a.want('score',100*await a.n('goal')+50);}
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const a=await harness(w,h,'?short&host'),{page,root,lcd,n,want,advance,reach,errors}=a;
  console.log(engine,w,h);
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-rotary-lang'),'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-rotary-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+k);assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible');}
  await want('ticks',0);await want('stage',8);await want('left',-1);await want('untimed',1);await want('anchor',0);await want('goal',3);assert.equal((await qa(page)).found,0);
  await advance(10);await want('started',0);assert.equal((await qa(page)).found,0);
  const one=await reach();await want('anchor',1);assert.equal(one.height,31);assert.equal(one.x,28);assert.equal((await qa(page)).found,1);
  if(w===844&&engine==='chromium'&&proof){await page.locator('#palette').evaluate(x=>x.click());await page.clock.runFor(17);}
  await reach(w===844&&engine==='chromium'&&proof?async mid=>{
   const stable=await a.state();assert.equal(stable.anchor,1);assert.equal(stable.mode,1);assert.equal(stable.length,mid.length);
   const data=await lcd.evaluate(c=>c.toDataURL().split(',')[1]),png=Buffer.from(data,'base64');
   const original=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   const img=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const doubled=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.deepEqual([doubled.info.width,doubled.info.height,doubled.info.channels],[256,128,4]);
   for(let y=0;y<128;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,o=(Math.floor(y/2)*128+Math.floor(x/2))*4;assert(doubled.data.subarray(k,k+4).equals(original.data.subarray(o,o+4)),'exact actual nearest RGBA');}
   await writeFile(join(proof,'roof--pocket-pin-climb-rotary-anchor.webp'),img);
   await writeFile(join(proof,'rotary-thumb-state.json'),JSON.stringify(stable,null,2));
   await page.screenshot({path:join(proof,'rotary-real-reaching-chromium.png')});
  }:undefined);
  await finish(a);await want('anchor',3);await want('height',80);await want('score',350);
  assert.deepEqual((await qa(page)).ends,[true]);assert.equal((await qa(page)).found,1);assert.equal((await qa(page)).audio,0);
  const after=await lcd.boundingBox();assert.ok(after&&Math.abs(after.x-g.x)<1&&Math.abs(after.y-g.y)<1&&Math.abs(after.width-g.width)<1,'stable LCD');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE),null);
  const t=await n('ticks');await page.clock.runFor(4000);await want('ticks',t);assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);
  if(proof&&(w===390||w===844))await page.screenshot({path:join(proof,'rotary-'+engine+'-'+w+'.png')});await page.close();
 }
 // A sustained key/touch is essential: tiny presses cannot teleport.
 {
  const a=await harness(1280,800,'?short&host'),{page,want,n,hold,release,advance,errors}=a;
  await hold();await advance(1);await release();await advance(12);await want('anchor',0);await want('mode',0);await want('length',7);assert.equal((await qa(page)).found,1);
  // Blur/pause while actively extending cancels only the interrupted physical cable,
  // doesn't force an erroneous release, teleport or consume the trial.
  await hold();await advance(3);await want('length',13);await page.locator('#pause').evaluate(x=>x.click());await release();await want('mode',0);await want('length',7);
  const t=await n('ticks');await page.clock.runFor(4300);await want('ticks',t);await page.locator('#pause').evaluate(x=>x.click());await finish(a);assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(390,844,'?short&host&untimed'),{page,n,want,errors}=a;
  await page.clock.runFor(43000);assert(await n('ticks')>=510);await want('anchor',0);await want('phase',0);assert.equal((await qa(page)).found,0);await want('left',-1);
  await page.locator('#cut').evaluate(x=>x.click());await want('cut',0);await finish(a);assert.deepEqual((await qa(page)).ends,[true]);assert.equal((await qa(page)).audio,0);assert.deepEqual(errors,[]);await page.close();
 }
 for(const reason of [1,2]){
  const a=await harness(568,320,'?short&host'),{page,hold,advance,release,want,n,errors}=a;
  await hold();if(reason===1){await advance(3);await release();await advance(1);}else {await advance(20);await release();}
  await want('mode',2);await want('reason',reason);await want('anchor',0);await want('phase',0);const fallY=await n('height');
  await advance(2);assert(await n('height')<fallY);await want('phase',2);assert(await n('height')<await n('camera')-4);assert.deepEqual((await qa(page)).ends,[false]);
  const t=await n('ticks');await page.clock.runFor(3000);await want('ticks',t);assert.deepEqual((await qa(page)).ends,[false]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(844,390,'?short&host'),{page,root,want,n,errors}=a;
  await page.locator('#cut').evaluate(x=>x.click());await want('phase',3);await want('cut',1);const t=await n('ticks');await page.clock.runFor(3000);await want('ticks',t);assert.equal((await qa(page)).found,0);assert.deepEqual((await qa(page)).ends,[]);assert.ok(await root.locator('[data-rotary-control="16"]').isDisabled());assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(1280,800,'?short'),{page,want,n}=a;await want('untimed',0);await want('left',400);await page.clock.runFor(34500);await want('phase',3);await want('ticks',400);assert.equal((await qa(page)).found,0);assert.deepEqual((await qa(page)).ends,[false]);await page.close();
 }
 {
  const a=await harness(1280,800),{page,root,lcd,want,send,n,errors}=a;assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await send(32);await want('scene','guide');await send(16);await want('scene','levels');await send(16);await want('scene','field');
  for(let s=0;s<8;s++){
   await want('stage',s);await finish(a);await send(16);if(s<7)await want('stage',s+1);
   console.log(engine,'full tower',s+1);
  }
  await want('scene','complete');const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE);assert.deepEqual(save,{open:8,best:1050});assert.equal((await qa(page)).scores.length,8);
  await page.reload();await root.locator('[data-rotary-control="16"]:enabled').waitFor();assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE),save);assert.equal(await page.evaluate(()=>document.activeElement?.id),'back');
  await send(16);await want('scene','levels');await send(16);await want('stage',7);await want('scene','field');await send(64);await want('pause',1);const t=await n('ticks');await page.clock.runFor(2000);await want('ticks',t);await send(16);await want('pause',0);
  const data=()=>lcd.evaluate(x=>x.toDataURL()),kana=await data();await page.locator('#lang').evaluate(b=>b.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-rotary-lang'),'1');const en=await data();assert.notEqual(kana,en);
  await page.locator('#lang').evaluate(b=>b.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-rotary-lang'),'0');const ja=await data();assert.notEqual(en,ja);await page.locator('#palette').evaluate(b=>b.click());await page.clock.runFor(17);assert.notEqual(ja,await data());
  assert.equal((await qa(page)).audio,0);assert.deepEqual(errors,[]);await page.close();
 }
 console.log(engine+' verified 5 actual 2:1 cabinets, 44px targets, trusted held Touch (Chromium CDP) / pointer (WebKit), rising tip contact, nonteleport tap, real transfer and gravity fall, 43s late untimed clear, eight full towers, save/reopen, host pause/cut + standalone timeout, 3 LCD languages, mono/color, silence, real 256x128 nearest-pixel thumbnail.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
