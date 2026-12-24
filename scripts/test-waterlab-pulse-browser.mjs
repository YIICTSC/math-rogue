import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {pulseSave,keys,coursePlan} from './fixtures/waterlab-pulse-driver.mjs';
const dir=await mkdtemp(join(tmpdir(),'pulse-browser-')),base='/math-rogue/',asset='public/arcade/waterlab-pulse-line/';
const img='public/sprites/after-school-rush/gameplay-thumbs/lab--pocket-waterlab-pulse-line.webp';

const sha=b=>createHash('sha256').update(b).digest('hex');
const js=[
' import React,{useLayoutEffect,useState,useRef} from "react";',
' import {createRoot} from "react-dom/client";',
' import {WaterLabPulseLine} from "./src/mini-games/after-school-rush/pocket/waterlab-pulse-line/WaterLabPulseLine";',
' import {PocketNativeAudio,PocketNativeAudioContext} from "./src/mini-games/after-school-rush/pocket/nativeAudio";',
' const q=new URLSearchParams(location.search),short=q.has("short"),free=q.has("free");',
' const r=window.result={found:0,ends:[],scores:[],voices:[],touch:0,backs:0,level:.42};',
' document.addEventListener("pointerdown",e=>{if(e.pointerType==="touch"&&e.target.closest("[data-pulse-control]"))r.touch++},true);',
' const out=[];const wire=AudioNode.prototype.connect,osc=OscillatorNode.prototype.start;',
' AudioNode.prototype.connect=function(to,...a){if(this instanceof GainNode&&to instanceof AudioDestinationNode)out.push(this);return wire.call(this,to,...a)};',
' OscillatorNode.prototype.start=function(...a){r.voices.push(out.filter(n=>n.context===this.context).map(n=>n.gain.value));return osc.apply(this,a)};',
' const scope=new PocketNativeAudio(()=>({bgm:.6,sfx:r.level}));window.level=n=>{r.level=n;scope.refresh()};',
' function App(){const [cut,C]=useState(false),[en,E]=useState(false),[pocket,I]=useState(q.has("pocket")),[gone,G]=useState(false),[idle,F]=useState(false);const back=useRef(null);',
' useLayoutEffect(()=>{scope.setAudible(!gone&&!cut,false);if(gone)back.current?.focus()},[gone,cut]);',
' return <><div id="qa"><button id="cut" onClick={()=>C(true)}>CUT</button><button id="lang" onClick={()=>E(!en)}>LANG</button><button id="ink" onClick={()=>I(!pocket)}>INK</button><button id="freeze" onClick={()=>F(!idle)}>FREEZE</button></div>',
' {gone?<button ref={back} id="library" onClick={()=>G(false)}>LIBRARY</button>:<PocketNativeAudioContext.Provider value={scope}><WaterLabPulseLine embedded={short} paused={idle} hostOwnsDeadline={q.has("host")||free} hostTimedOut={cut} untimedTrial={free} palette={pocket?"pocket":"original"} languageMode={en?"ENGLISH":"HIRAGANA"} getSfxLevel={()=>r.level} onPlayable={()=>r.found++} onTrialEnd={short?n=>r.ends.push(n):undefined} onScore={n=>r.scores.push(n)} onBack={short?undefined:()=>{r.backs++;G(true)}} /></PocketNativeAudioContext.Provider>}</>}',
' createRoot(document.getElementById("root")).render(<App/>);',
].join('\n');
const css='*{box-sizing:border-box}body{margin:0;background:#1e2630;color:white;padding:var(--st,0px) var(--sx,0px) var(--sb,0px);min-height:100dvh}#root{display:grid;place-content:center;justify-items:center;grid-template-columns:minmax(0,1fr);min-height:calc(100dvh - var(--st,0px) - var(--sb,0px))}#qa{position:fixed;top:0;left:0;z-index:4}';
const index='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="app.css"><style>'+css+'</style><div id="root"></div><script type="module" src="app.mjs"></script></html>';
const files=new Map([[base+'app.mjs',[join(dir,'app.mjs'),'text/javascript']],[base+'app.css',[join(dir,'app.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[base+'arcade/waterlab-pulse-line/'+n,[asset+n,n.endsWith('wasm')?'application/wasm':'text/plain;charset=utf-8']])]);
const server=createServer(async(req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname===base){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(index);return;}try{const [p,m]=files.get(url.pathname);res.setHeader('Content-Type',m);res.end(await readFile(p));}catch{res.statusCode=404;res.end();}});
const engine=process.env.PULSE_ENGINE??'chromium',proof=process.env.PULSE_PROOF;
let browser;
try{
 await build({stdin:{contents:js,loader:'tsx',resolveDir:process.cwd()},outfile:join(dir,'app.mjs'),bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
 await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).once('error',reject));
 browser=engine==='webkit'?await webkit.launch({executablePath:process.env.PULSE_WEBKIT}):await chromium.launch({executablePath:process.env.PULSE_CHROME,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 if(proof)await mkdir(proof,{recursive:true});
 const origin='http://127.0.0.1:'+server.address().port+base;
 async function open(w,h,q='',notch=true){
  const cx=await browser.newContext({viewport:{width:w,height:h},isMobile:w<1000,hasTouch:w<1000,deviceScaleFactor:1});
  const p=await cx.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
  const t=new Date('2026-12-22T00:00:00Z');await p.clock.install({time:t});await p.clock.pauseAt(new Date(+t+500));await p.goto(origin+q);
  const r=p.locator('.waterlab-pulse-line'),advance=n=>p.clock.runFor(n);
  const reach=async(fn,label)=>{for(let i=0;i<114;i++){if(await fn())return;await advance(34);}assert.fail(label+' '+q+' '+w+'x'+h);};
  await reach(async()=>!!await r.getAttribute('data-pulse-scene'),'mounted WASM');
  await p.evaluate(async()=>{await document.fonts.ready});
  if(notch)await p.evaluate(wide=>{for(const [k,v] of Object.entries({'--st':wide?'8px':'38px','--sx':wide?'32px':'4px','--sb':'12px'}))document.body.style.setProperty(k,v)},w>h);
  assert(await r.evaluate(n=>n.contains(document.activeElement)),'WASM start focus');
  const result=()=>p.evaluate(()=>window.result);
  const field=k=>r.getAttribute('data-pulse-'+k),n=async k=>Number(await field(k));
  const want=async(k,v)=>reach(async()=>await field(k)===String(v),k+'='+v);
  const press=async(k,touch=false)=>{
   if(touch){
    const control=await r.locator('[data-pulse-control="'+k+'"]').boundingBox();
    await p.touchscreen.tap(control.x+control.width/2,control.y+control.height/2);await advance(88);
   }else{await p.keyboard.down(keys[k]);await advance(39);await p.keyboard.up(keys[k]);await advance(46);}
  };
  const play=async(seq,{touch=false,cut=-1}={})=>{
   for(const [i,a] of seq.entries()){
    if(i===cut)break;
    await press(a.k,touch);
    for(const [k,v]of Object.entries(a.w??{}))assert.equal(await n(k),v,'step '+i+' '+k);
   }
  };
  const close=async()=>{assert.deepEqual(err,[]);await cx.close();};
  const shot=name=>proof?p.screenshot({path:join(proof,name+'.png'),animations:'disabled'}):null;
  const px=()=>r.locator('canvas').evaluate(c=>c.toDataURL('image/png').split(',')[1]);
  return {p,r,n,field,want,press,play,advance,reach,result,close,shot,px};
 }
 async function geometry(a,w,h,notch){
  const rects=await a.r.evaluate(el=>{const rect=n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};const lcd=el.querySelector('canvas');
  return {lcd:rect(lcd),res:[lcd.width,lcd.height],keys:[...el.querySelectorAll('[data-pulse-control]:not([data-pulse-control="64"])')].map(rect),rest:[...el.querySelectorAll('.arduboy-console,figcaption')].map(rect),w:document.documentElement.scrollWidth};});
  const[x,y,lw,lh]=rects.lcd;assert.deepEqual(rects.res,[128,64]);assert(lw>=62&&Math.abs(lw-2*lh)<.05);
  const sx=notch?(w>h?32:4):0,sy=notch?(w>h?8:38):0;
  assert.equal(rects.keys.length,6);assert(rects.w<=w+1);
  for(const v of [rects.lcd,...rects.keys,...rects.rest])assert(v[0]>=sx-1&&v[0]+v[2]<=w-sx+1&&v[1]>=sy-1&&v[1]+v[3]<=h-(notch?11:0),JSON.stringify(rects));
  for(const k of rects.keys)assert(k[2]>=43.9&&k[3]>=43.9);
  if(w>h)assert(Math.abs(x+lw/2-w/2)<3);
 }
 const plan=coursePlan(8);
 async function won(a){const r=await a.result();assert.deepEqual([r.found,r.ends,r.voices],[1,[true],[]]);assert.equal(r.scores.length,1);assert(r.scores[0]>=200);}
 for(const[w,h]of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
  const a=await open(w,h,'?short&host',w<1000);await geometry(a,w,h,w<1000);await a.want('left',0);
  await a.play(plan,{touch:w===320});await won(a);
  if(w===320)assert((await a.result()).touch>20,'real touch, not a mocked state transition');
  await a.shot('clear-'+w+'x'+h);await a.close();
 }
 for(const ok of [true,false]){
  const a=await open(390,844,'?short&host&free');await a.advance(43300);await a.want('phase',0);assert(await a.n('age')>1200);
  await a.p.locator('#cut').click();await a.r.focus();
  if(ok){await a.play(coursePlan(8,{damage:true}));await won(a);await a.want('pressure',1);}
  else{
   await a.press(32);await a.want('fault',1);await a.want('pressure',1);await a.want('distance',0);
   await a.press(32);await a.want('phase',2);
   const r=await a.result();assert.deepEqual([r.found,r.ends,r.scores],[0,[false],[]]);
  }
  await a.close();
 }
 for(const host of [false,true]){
  const a=await open(844,390,host?'?short&host':'?short');await a.advance(host?27500:24700);
  if(host){await a.p.locator('#cut').click();await a.advance(80);}await a.want('phase',3);assert.equal((await a.result()).found,0);await a.close();
 }
 const cap=await open(844,390,'?short&host&pocket');
 const step=plan.findIndex(a=>a.w?.head===13&&a.k===32);
 assert(step>0);await cap.play(plan,{cut:step+1});
 await cap.p.locator('#freeze').click();await cap.advance(50);
 const witness={phase:0,head:13,cursor:13,distance:5,placed:4,remaining:5,pressure:2,filtered:1,valved:1,settling:0,room:8,points:146};
 for(const [k,v]of Object.entries(witness))assert.equal(await cap.n(k),v,'capture evidence '+k);
 const kana=await cap.px();await cap.p.locator('#lang').click();await cap.advance(70);const latin=await cap.px();assert.notEqual(kana,latin,'the actual LCD has kana');
 assert.equal(await cap.r.locator('canvas').getAttribute('aria-label'),'Water lab LCD');
 await cap.p.locator('#ink').click();await cap.advance(80);assert.notEqual(await cap.px(),latin,'palette changes real LCD colors');
 await cap.p.locator('#lang').click();await cap.p.locator('#ink').click();await cap.advance(90);assert.equal(await cap.px(),kana);
 await cap.shot('actual-after-filter');
 const fresh=await sharp(Buffer.from(kana,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true,effort:6}).toBuffer();
 const released=await readFile(img).catch(e=>{if(e.code==='ENOENT')return null;throw e});if(released)assert.equal(sha(released),'17c0cb942c165a2c243670f2d093813b1901a068864f4a8e8a49cebe65db4968','fixed authentic capture receipt');const meta=await sharp(fresh).metadata();assert.deepEqual([meta.width,meta.height],[256,128]);
 const sample=async b=>sharp(b).extract({left:3,top:24,width:183,height:101}).removeAlpha().raw().toBuffer();
 if(released)assert.deepEqual(await sample(fresh),await sample(released),'shipped board and wet flow are from actual tested level');
 if(released&&process.env.PULSE_VERIFY_CAPTURE_BYTES==='1')assert.deepEqual(fresh,released);
 if(proof)await writeFile(join(proof,'actual-after-filter-'+engine+'.webp'),fresh);
 console.log('Genuine '+engine+' capture: '+fresh.length+' bytes, SHA256 '+sha(fresh)+', '+JSON.stringify(witness));
 await cap.close();

 const a=await open(844,390,'?pocket');await a.press(16);await a.want('scene','levels');await a.press(16);await a.want('scene','field');
 await a.press(64);await a.want('pause',1);const pauseAge=await a.n('age');await a.advance(720);assert.equal(await a.n('age'),pauseAge);
 await a.press(32);await a.want('pause',0);
 await a.press(32);await a.want('pressure',1);await a.press(32);await a.want('phase',2);
 assert.equal(await a.p.evaluate(k=>localStorage.getItem(k),pulseSave),null);
 assert((await a.result()).voices.some(v=>v.some(g=>Math.abs(g-.42)<.001)),'plays real local-only audio at requested volume');
 await a.press(16);await a.want('phase',0);await a.play(coursePlan(0));await a.want('phase',1);
 const best=await a.n('points');assert.deepEqual(await a.p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pulseSave),{open:2,best});
 await a.r.locator('header button').last().click();await a.advance(80);
 assert.equal(await a.p.evaluate(()=>localStorage.getItem('learning-rogue:waterlab-pulse-line:sfx')),'0');const n=(await a.result()).voices.length;
 await a.r.locator('header button').first().click();await a.advance(50);assert.equal(await a.p.evaluate(()=>document.activeElement.id),'library');
 await a.p.locator('#library').click();await a.want('open',2);await a.press(16);await a.want('stage',1);await a.press(16);await a.want('scene','field');
 await a.press(16);assert.equal((await a.result()).voices.length,n,'explicit mute after reopening');
 await a.r.locator('header button').last().click();await a.advance(80);await a.p.evaluate(()=>window.level(0));await a.r.focus();
 await a.press(32);assert.equal((await a.result()).voices.length,n,'global mute');
 await a.p.evaluate(()=>window.level(.42));await a.press(16);assert((await a.result()).voices.length>n,'sound can return');
 await a.shot('saved-stage-two');await a.p.reload();await a.want('open',2);await a.press(16);await a.want('stage',1);await a.close();
 console.log('PASS '+engine+': five responsive real paths, genuine touch and keyboard, managed/native timeouts, 43s late true win/loss, repair, kana/palette pixels, full save/reopen and local-only audio.');
}finally{await browser?.close();server.close();await rm(dir,{recursive:true,force:true});}
