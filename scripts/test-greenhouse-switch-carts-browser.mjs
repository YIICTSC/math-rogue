import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {cartsSave,cartsDriver,cartsShort,cartsControls,cartsThumbRecipe} from './fixtures/greenhouse-switch-carts-driver.mjs';
const dir=await mkdtemp(join(tmpdir(),'carts-browser-')),base='/math-rogue/',asset='public/arcade/greenhouse-switch-carts/';
const img='public/sprites/after-school-rush/gameplay-thumbs/yard--pocket-greenhouse-switch-carts.webp';
const receipt='1fd3d6f1bdcd2ff7bd567e4cb21e18fef330668dffe2b03911599d2b7e7f50f3';
const sha=b=>createHash('sha256').update(b).digest('hex');
const js=[
' import React,{useLayoutEffect,useState,useRef} from "react";',
' import {createRoot} from "react-dom/client";',
' import {GreenhouseSwitchCarts} from "./src/mini-games/after-school-rush/pocket/greenhouse-switch-carts/GreenhouseSwitchCarts";',
' import {PocketNativeAudio,PocketNativeAudioContext} from "./src/mini-games/after-school-rush/pocket/nativeAudio";',
' const q=new URLSearchParams(location.search),short=q.has("short"),free=q.has("free");',
' const r=window.result={found:0,ends:[],scores:[],voices:[],touch:0,backs:0,level:.42};',
' document.addEventListener("pointerdown",e=>{if(e.pointerType==="touch"&&e.target.closest("[data-carts-control]"))r.touch++},true);',
' const out=[];const wire=AudioNode.prototype.connect,osc=OscillatorNode.prototype.start;',
' AudioNode.prototype.connect=function(to,...a){if(this instanceof GainNode&&to instanceof AudioDestinationNode)out.push(this);return wire.call(this,to,...a)};',
' OscillatorNode.prototype.start=function(...a){r.voices.push(out.filter(n=>n.context===this.context).map(n=>n.gain.value));return osc.apply(this,a)};',
' const scope=new PocketNativeAudio(()=>({bgm:.6,sfx:r.level}));window.level=n=>{r.level=n;scope.refresh()};',
' function App(){const [cut,C]=useState(false),[en,E]=useState(false),[pocket,I]=useState(q.has("pocket")),[gone,G]=useState(false);const back=useRef(null);',
' useLayoutEffect(()=>{scope.setAudible(!gone&&!cut,false);if(gone)back.current?.focus()},[gone,cut]);',
' return <><div id="qa"><button id="cut" onClick={()=>C(true)}>CUT</button><button id="lang" onClick={()=>E(!en)}>LANG</button><button id="ink" onClick={()=>I(!pocket)}>INK</button></div>',
' {gone?<button ref={back} id="library" onClick={()=>G(false)}>LIBRARY</button>:<PocketNativeAudioContext.Provider value={scope}><GreenhouseSwitchCarts embedded={short} hostOwnsDeadline={q.has("host")||free} hostTimedOut={cut} untimedTrial={free} palette={pocket?"pocket":"original"} languageMode={en?"ENGLISH":"HIRAGANA"} getSfxLevel={()=>r.level} onPlayable={()=>r.found++} onTrialEnd={short?n=>r.ends.push(n):undefined} onScore={n=>r.scores.push(n)} onBack={short?undefined:()=>{r.backs++;G(true)}} /></PocketNativeAudioContext.Provider>}</>}',
' createRoot(document.getElementById("root")).render(<App/>);',
].join('\n');
const css='*{box-sizing:border-box}body{margin:0;background:#1e2630;color:white;padding:var(--st,0px) var(--sx,0px) var(--sb,0px);min-height:100dvh}#root{display:grid;place-content:center;justify-items:center;grid-template-columns:minmax(0,1fr);min-height:calc(100dvh - var(--st,0px) - var(--sb,0px))}#qa{position:fixed;top:0;left:0;z-index:4}';
const index='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="app.css"><style>'+css+'</style><div id="root"></div><script type="module" src="app.mjs"></script></html>';
const files=new Map([[base+'app.mjs',[join(dir,'app.mjs'),'text/javascript']],[base+'app.css',[join(dir,'app.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[base+'arcade/greenhouse-switch-carts/'+n,[asset+n,n.endsWith('wasm')?'application/wasm':'text/plain;charset=utf-8']])]);
const server=createServer(async(req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname===base){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(index);return;}try{const [p,m]=files.get(url.pathname);res.setHeader('Content-Type',m);res.end(await readFile(p));}catch{res.statusCode=404;res.end();}});
const engine=process.env.CARTS_ENGINE??'chromium',proof=process.env.CARTS_PROOF;
let browser;
try{
 await build({stdin:{contents:js,loader:'tsx',resolveDir:process.cwd()},outfile:join(dir,'app.mjs'),bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
 await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).once('error',reject));
 browser=engine==='webkit'?await webkit.launch({executablePath:process.env.CARTS_WEBKIT}):await chromium.launch({executablePath:process.env.CARTS_CHROME,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 if(proof)await mkdir(proof,{recursive:true});
 const origin='http://127.0.0.1:'+server.address().port+base;
 async function open(w,h,q='',notch=true){
  const cx=await browser.newContext({viewport:{width:w,height:h},isMobile:w<1000,hasTouch:w<1000,deviceScaleFactor:1});
  const p=await cx.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
  const t=new Date('2026-12-22T00:00:00Z');await p.clock.install({time:t});await p.clock.pauseAt(new Date(+t+500));await p.goto(origin+q);
  const r=p.locator('.greenhouse-switch-carts'),advance=n=>p.clock.runFor(n);
  const reach=async(fn,label)=>{for(let i=0;i<24;i++){if(await fn())return;await advance(34);}assert.fail(label+' '+q+' '+w+'x'+h);};
  await reach(async()=>!!await r.getAttribute('data-carts-scene'),'mounted WASM');
  await p.evaluate(async()=>{await document.fonts.ready});
  if(notch)await p.evaluate(wide=>{for(const [k,v] of Object.entries({'--st':wide?'8px':'38px','--sx':wide?'32px':'4px','--sb':'12px'}))document.body.style.setProperty(k,v)},w>h);
  assert(await r.evaluate(n=>n.contains(document.activeElement)),'WASM start focus');
  const hold=async k=>{await p.keyboard.down(cartsControls[k]);return ()=>p.keyboard.up(cartsControls[k]);};
  const d=cartsDriver({host:r,hold,reach,advance}),result=()=>p.evaluate(()=>window.result);
  const close=async()=>{assert.deepEqual(err,[]);await cx.close();};
  const shot=name=>proof?p.screenshot({path:join(proof,name+'.png'),animations:'disabled'}):null;
  const px=()=>r.locator('canvas').evaluate(c=>c.toDataURL('image/png').split(',')[1]);
  return {p,r,d,advance,reach,result,close,shot,px};
 }
 async function geometry(a,w,h,notch){
  const rects=await a.r.evaluate(el=>{const rect=n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};const lcd=el.querySelector('canvas');
  return {lcd:rect(lcd),res:[lcd.width,lcd.height],keys:[...el.querySelectorAll('[data-carts-control]:not([data-carts-control="64"])')].map(rect),rest:[...el.querySelectorAll('.arduboy-console,figcaption')].map(rect),w:document.documentElement.scrollWidth};});
  const[x,y,lw,lh]=rects.lcd;assert.deepEqual(rects.res,[128,64]);assert(lw>=62&&Math.abs(lw-2*lh)<.05);
  const sx=notch?(w>h?32:4):0,sy=notch?(w>h?8:38):0;
  assert.equal(rects.keys.length,6);assert(rects.w<=w+1);
  for(const v of [rects.lcd,...rects.keys,...rects.rest])assert(v[0]>=sx-1&&v[0]+v[2]<=w-sx+1&&v[1]>=sy-1&&v[1]+v[3]<=h-(notch?11:0),JSON.stringify(rects));
  for(const k of rects.keys)assert(k[2]>=43.9&&k[3]>=43.9);
  if(w>h)assert(Math.abs(x+lw/2-w/2)<3);
 }
 async function shortWin(a){const r=await a.result();assert.deepEqual([r.found,r.ends,r.scores,r.voices],[1,[true],[235],[]]);}
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
   const a=await open(w,h,'?short&host',w<1000);await geometry(a,w,h,w<1000);await a.d.want('left',-1);await a.d.press(1);await a.d.want('red',0);await a.d.want('event',2);
   if(w===320){for(const k of cartsShort){const c=await a.r.locator('[data-carts-control="'+k+'"]').boundingBox();await a.p.touchscreen.tap(c.x+c.width/2,c.y+c.height/2);await a.advance(96);}await a.d.want('phase',1);assert.equal((await a.result()).touch,cartsShort.length);}
   else await a.d.solve();
   await shortWin(a);await a.shot('short-'+w+'x'+h);await a.close();
 }
 for(const won of [true,false]){const a=await open(390,844,'?short&host&free');await a.advance(43400);await a.d.want('left',-1);await a.d.want('phase',0);
  if(won){await a.p.locator('#cut').click();await a.r.focus();await a.d.solve();await shortWin(a);}
  else{await a.d.fail();const r=await a.result();assert.deepEqual([r.found,r.ends,r.scores],[0,[false],[]]);}await a.close();}
 for(const host of [true,false]){const a=await open(844,390,host?'?short&host':'?short');await a.advance(host?12100:12600);if(host){await a.p.locator('#cut').click();await a.advance(80);}await a.d.want('phase',3);assert.equal((await a.result()).found,0);await a.close();}
 const cap=await open(844,390,'?short&host&pocket');
 await cap.d.exchange();for(const[k,v]of Object.entries(cartsThumbRecipe.witness))assert.equal(await cap.r.getAttribute(k),v);
 const kana=await cap.px();await cap.p.locator('#lang').click();await cap.advance(90);const em=await cap.px();assert.notEqual(em,kana);
 assert.equal(await cap.r.locator('canvas').getAttribute('aria-label'),'Greenhouse LCD');
 await cap.p.locator('#ink').click();await cap.advance(90);assert.notEqual(await cap.px(),em);
 await cap.p.locator('#lang').click();await cap.p.locator('#ink').click();await cap.advance(90);assert.equal(await cap.px(),kana);
 await cap.shot('physical-exchange-real-play');
 const fresh=await sharp(Buffer.from(kana,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true,effort:6}).toBuffer();
 const released=await readFile(img).catch(e=>{if(e.code==='ENOENT')return null;throw e});if(released&&receipt)assert.equal(sha(released),receipt);const meta=await sharp(fresh).metadata();assert.deepEqual([meta.width,meta.height],[256,128]);
 // Art pixels exclude rasterized fonts. Browser/font package versions may differ; terrain and flags may not.
 const sample=async b=>sharp(b).extract({left:0,top:20,width:182,height:108}).removeAlpha().raw().toBuffer();
 if(released)assert.deepEqual(await sample(fresh),await sample(released),'shipped WebP terrain, flags and walker must be actual tested canvas frame');
 if(proof)await writeFile(join(proof,'physical-exchange-capture-'+engine+'.webp'),fresh);
 if(released&&process.env.CARTS_VERIFY_CAPTURE_BYTES==='1')assert.deepEqual(fresh,released);
 console.log('Genuine '+engine+' capture: '+fresh.length+' bytes, SHA256 '+sha(fresh));
 await cap.close();
 const a=await open(844,390,'?pocket');await a.d.press(16);await a.d.want('scene','levels');await a.d.press(16);await a.d.want('scene','field');
 await a.d.press(4);for(let i=0;i<3&&!(await a.result()).voices.length;i++)await a.d.press(8);
 assert((await a.result()).voices.some(v=>v.some(g=>Math.abs(g-.42)<.001)),'local SFX bus has real requested gain');
 await a.d.fail();assert.equal(await a.p.evaluate(k=>localStorage.getItem(k),cartsSave),null);await a.d.press(16);await a.d.want('phase',0);
 await a.d.press(64);await a.d.want('pause',1);await a.d.press(32);await a.d.want('pause',0);await a.d.solve(0);
 assert.deepEqual(await a.p.evaluate(k=>JSON.parse(localStorage.getItem(k)),cartsSave),{open:2,best:275});
 await a.r.locator('header button').last().click();await a.advance(80);assert.equal(await a.p.evaluate(()=>localStorage.getItem('learning-rogue:greenhouse-switch-carts:sfx')),'0');
 await a.r.locator('header button').first().click();await a.advance(80);assert.equal(await a.p.evaluate(()=>document.activeElement.id),'library');
 await a.p.locator('#library').click();await a.d.want('open',2);await a.d.press(16);await a.d.want('stage',1);await a.d.press(16);await a.d.want('scene','field');
 const n=(await a.result()).voices.length;await a.d.press(16);assert.equal((await a.result()).voices.length,n,'explicit mute through re-open');
 await a.r.locator('header button').last().click();await a.advance(100);await a.p.evaluate(()=>window.level(0));await a.d.press(4);assert.equal((await a.result()).voices.length,n,'global zero');
 await a.p.evaluate(()=>window.level(.42));await a.d.press(4);assert((await a.result()).voices.length>n);
 await a.shot('persisted-room-2');await a.p.reload();await a.d.want('open',2);await a.d.press(16);await a.d.want('stage',1);await a.close();
 console.log('PASS '+engine+': five responsive cabinets, real touch, true untimed 43s success and failure, host and native expiry, kana and palette, frame proof, real save/reload, isolated active/zero/mute audio.');
}finally{await browser?.close();server.close();await rm(dir,{recursive:true,force:true});}
