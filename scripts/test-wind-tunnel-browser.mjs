import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {tunnelSave,tunnelButtons,flightPlan,captureRecipe} from './fixtures/wind-tunnel-driver.mjs';
const dir=await mkdtemp(join(tmpdir(),'tunnel-browser-')),base='/math-rogue/',asset='public/arcade/windtunnel-weather-courier/';
const img='public/sprites/after-school-rush/gameplay-thumbs/yard--pocket-windtunnel-weather-courier.webp';
const core=(await WebAssembly.instantiate(await readFile(asset+'core.wasm'))).instance.exports;
const sha=b=>createHash('sha256').update(b).digest('hex');
const js=[
' import React,{useLayoutEffect,useState,useRef} from "react";',
' import {createRoot} from "react-dom/client";',
' import {WindtunnelWeatherCourier} from "./src/mini-games/after-school-rush/pocket/windtunnel-weather-courier/WindtunnelWeatherCourier";',
' import {PocketNativeAudio,PocketNativeAudioContext} from "./src/mini-games/after-school-rush/pocket/nativeAudio";',
' const q=new URLSearchParams(location.search),short=q.has("short"),free=q.has("free");',
' const r=window.result={found:0,ends:[],scores:[],voices:[],touch:0,backs:0,level:.42};',
' document.addEventListener("pointerdown",e=>{if(e.pointerType==="touch"&&e.target.closest("[data-tunnel-control]"))r.touch++},true);',
' const out=[];const wire=AudioNode.prototype.connect,osc=OscillatorNode.prototype.start;',
' AudioNode.prototype.connect=function(to,...a){if(this instanceof GainNode&&to instanceof AudioDestinationNode)out.push(this);return wire.call(this,to,...a)};',
' OscillatorNode.prototype.start=function(...a){r.voices.push(out.filter(n=>n.context===this.context).map(n=>n.gain.value));return osc.apply(this,a)};',
' const scope=new PocketNativeAudio(()=>({bgm:.6,sfx:r.level}));window.level=n=>{r.level=n;scope.refresh()};',
' function App(){const [cut,C]=useState(false),[en,E]=useState(false),[pocket,I]=useState(q.has("pocket")),[gone,G]=useState(false),[idle,F]=useState(false);const back=useRef(null);',
' useLayoutEffect(()=>{scope.setAudible(!gone&&!cut,false);if(gone)back.current?.focus()},[gone,cut]);',
' return <><div id="qa"><button id="cut" onClick={()=>C(true)}>CUT</button><button id="lang" onClick={()=>E(!en)}>LANG</button><button id="ink" onClick={()=>I(!pocket)}>INK</button><button id="freeze" onClick={()=>F(!idle)}>FREEZE</button></div>',
' {gone?<button ref={back} id="library" onClick={()=>G(false)}>LIBRARY</button>:<PocketNativeAudioContext.Provider value={scope}><WindtunnelWeatherCourier embedded={short} paused={idle} hostOwnsDeadline={q.has("host")||free} hostTimedOut={cut} untimedTrial={free} palette={pocket?"pocket":"original"} languageMode={en?"ENGLISH":"HIRAGANA"} getSfxLevel={()=>r.level} onPlayable={()=>r.found++} onTrialEnd={short?n=>r.ends.push(n):undefined} onScore={n=>r.scores.push(n)} onBack={short?undefined:()=>{r.backs++;G(true)}} /></PocketNativeAudioContext.Provider>}</>}',
' createRoot(document.getElementById("root")).render(<App/>);',
].join('\n');
const css='*{box-sizing:border-box}body{margin:0;background:#1e2630;color:white;padding:var(--st,0px) var(--sx,0px) var(--sb,0px);min-height:100dvh}#root{display:grid;place-content:center;justify-items:center;grid-template-columns:minmax(0,1fr);min-height:calc(100dvh - var(--st,0px) - var(--sb,0px))}#qa{position:fixed;top:0;left:0;z-index:4}';
const index='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="app.css"><style>'+css+'</style><div id="root"></div><script type="module" src="app.mjs"></script></html>';
const files=new Map([[base+'app.mjs',[join(dir,'app.mjs'),'text/javascript']],[base+'app.css',[join(dir,'app.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[base+'arcade/windtunnel-weather-courier/'+n,[asset+n,n.endsWith('wasm')?'application/wasm':'text/plain;charset=utf-8']])]);
const server=createServer(async(req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname===base){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(index);return;}try{const [p,m]=files.get(url.pathname);res.setHeader('Content-Type',m);res.end(await readFile(p));}catch{res.statusCode=404;res.end();}});
const engine=process.env.TUNNEL_ENGINE??'chromium',proof=process.env.TUNNEL_PROOF;
let browser;
try{
 await build({stdin:{contents:js,loader:'tsx',resolveDir:process.cwd()},outfile:join(dir,'app.mjs'),bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
 await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).once('error',reject));
 browser=engine==='webkit'?await webkit.launch({executablePath:process.env.TUNNEL_WEBKIT}):await chromium.launch({executablePath:process.env.TUNNEL_CHROME,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 if(proof)await mkdir(proof,{recursive:true});
 const origin='http://127.0.0.1:'+server.address().port+base;
 async function open(w,h,q='',notch=true){
  const cx=await browser.newContext({viewport:{width:w,height:h},isMobile:w<1000,hasTouch:w<1000,deviceScaleFactor:1});
  const p=await cx.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
  const t=new Date('2026-12-22T00:00:00Z');await p.clock.install({time:t});await p.clock.pauseAt(new Date(+t+500));await p.goto(origin+q);
  const r=p.locator('.windtunnel-weather-courier'),advance=n=>p.clock.runFor(n);
  const reach=async(fn,label)=>{for(let i=0;i<114;i++){if(await fn())return;await advance(34);}assert.fail(label+' '+q+' '+w+'x'+h);};
  await reach(async()=>!!await r.getAttribute('data-tunnel-scene'),'mounted WASM');
  await p.evaluate(async()=>{await document.fonts.ready});
  if(notch)await p.evaluate(wide=>{for(const [k,v] of Object.entries({'--st':wide?'8px':'38px','--sx':wide?'32px':'4px','--sb':'12px'}))document.body.style.setProperty(k,v)},w>h);
  assert(await r.evaluate(n=>n.contains(document.activeElement)),'WASM start focus');
  const result=()=>p.evaluate(()=>window.result);
  const field=k=>r.getAttribute('data-tunnel-'+k),n=async k=>Number(await field(k));
  const want=async(k,v)=>reach(async()=>await field(k)===String(v),k+'='+v);
  const press=async k=>{await p.keyboard.down(tunnelButtons[k]);await advance(37);await p.keyboard.up(tunnelButtons[k]);await advance(36);};
  const untilAge=async v=>{
   const now=await n('age');
   if(v-now>1)await advance(Math.floor((v-now-1)*1000/30));
   for(let i=0;i<8&&await n('age')<v;i++)await advance(8);
   assert.equal(await n('age'),v,'exact physical input boundary');
  };
  const fly=async(seq,{touch=false,limit=seq.length}={})=>{
   let age=await n('age'),prior=0;
   let cdp,px,py;
   if(touch&&engine==='chromium'){
    cdp=await cx.newCDPSession(p);
    const c=await r.locator('[data-tunnel-control="32"]').boundingBox();px=c.x+c.width/2;py=c.y+c.height/2;
   }
   const physical=async m=>{
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:m?'touchStart':'touchEnd',touchPoints:m?[{x:px,y:py,id:1}]:[]});
    else if(m)await p.keyboard.down(tunnelButtons[32]);else await p.keyboard.up(tunnelButtons[32]);
   };
   let i=0;
   while(i<limit){
    const held=seq[i];if(held!==prior){await physical(held);prior=held;}
    let j=i+1;while(j<limit&&seq[j]===held)j++;
    await untilAge(age+j);i=j;
   }
   if(prior)await physical(0);
   await cdp?.detach();
  };
  const close=async()=>{assert.deepEqual(err,[]);await cx.close();};
  const shot=name=>proof?p.screenshot({path:join(proof,name+'.png'),animations:'disabled'}):null;
  const px=()=>r.locator('canvas').evaluate(c=>c.toDataURL('image/png').split(',')[1]);
  return {p,r,n,field,want,press,fly,untilAge,advance,reach,result,close,shot,px};
 }
 async function geometry(a,w,h,notch){
  const rects=await a.r.evaluate(el=>{const rect=n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};const lcd=el.querySelector('canvas');
  return {lcd:rect(lcd),res:[lcd.width,lcd.height],keys:[...el.querySelectorAll('[data-tunnel-control]:not([data-tunnel-control="64"])')].map(rect),rest:[...el.querySelectorAll('.arduboy-console,figcaption')].map(rect),w:document.documentElement.scrollWidth};});
  const[x,y,lw,lh]=rects.lcd;assert.deepEqual(rects.res,[128,64]);assert(lw>=62&&Math.abs(lw-2*lh)<.05);
  const sx=notch?(w>h?32:4):0,sy=notch?(w>h?8:38):0;
  assert.equal(rects.keys.length,6);assert(rects.w<=w+1);
  for(const v of [rects.lcd,...rects.keys,...rects.rest])assert(v[0]>=sx-1&&v[0]+v[2]<=w-sx+1&&v[1]>=sy-1&&v[1]+v[3]<=h-(notch?11:0),JSON.stringify(rects));
  for(const k of rects.keys)assert(k[2]>=43.9&&k[3]>=43.9);
  if(w>h)assert(Math.abs(x+lw/2-w/2)<3);
 }
 async function shortWin(a){const r=await a.result();assert.deepEqual([r.found,r.ends,r.voices],[1,[true],[]]);assert.equal(r.scores.length,1);assert(r.scores[0]>=248);}
 const plan=flightPlan(core);
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
  const a=await open(w,h,'?short&host',w<1000);
  await geometry(a,w,h,w<1000);await a.want('active',0);await a.want('left',0);
  await a.fly(plan,{touch:w===320});await shortWin(a);
  if(w===320&&engine==='chromium')assert((await a.result()).touch>=6,'real Chromium touch hold');
  await a.shot('clear-'+w+'x'+h);await a.close();
 }
 for(const won of [true,false]){
  const a=await open(390,844,'?short&host&free');await a.advance(43400);await a.want('phase',0);await a.want('active',0);
  await a.p.locator('#cut').click();await a.r.focus();
  if(won){await a.fly(plan);await shortWin(a);}
  else{await a.press(32);await a.advance(4300);await a.want('phase',2);const r=await a.result();assert.deepEqual([r.found,r.ends,r.scores],[0,[false],[]]);}
  await a.close();
 }
 for(const host of [false,true]){
  const a=await open(844,390,host?'?short&host':'?short');await a.advance(15500);
  if(host){await a.p.locator('#cut').click();await a.advance(80);}await a.want('phase',3);assert.equal((await a.result()).found,0);await a.close();
 }
 const touch=await open(390,844,'?short&host');
 const b=await touch.r.locator('[data-tunnel-control="32"]').boundingBox();
 await touch.p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await touch.want('active',1);
 assert((await touch.result()).touch>=1);
 await touch.advance(4400);await touch.want('phase',2);assert.deepEqual((await touch.result()).ends,[false]);await touch.close();

 const cap=await open(844,390,'?short&host&pocket');
 await cap.fly(plan,{limit:captureRecipe.frames});
 await cap.p.locator('#freeze').click();await cap.advance(40);
 for(const [k,v] of Object.entries(captureRecipe.state))assert.equal(await cap.n(k),v);
 const x=await cap.n('x'),y=await cap.n('y'),v=await cap.n('velocity');
 const kana=await cap.px();await cap.p.locator('#lang').click();await cap.advance(70);const latin=await cap.px();assert.notEqual(kana,latin,'Japanese text is drawn on actual LCD');
 assert.equal(await cap.r.locator('canvas').getAttribute('aria-label'),'Wind tunnel LCD');
 await cap.p.locator('#ink').click();await cap.advance(80);assert.notEqual(await cap.px(),latin,'palette modifies true LCD colors');
 await cap.p.locator('#lang').click();await cap.p.locator('#ink').click();await cap.advance(80);assert.equal(await cap.px(),kana);
 await cap.shot('actual-first-ring');
 const fresh=await sharp(Buffer.from(kana,'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true,effort:6}).toBuffer();
 const released=await readFile(img).catch(e=>{if(e.code==='ENOENT')return null;throw e});if(released)assert.equal(sha(released),captureRecipe.sha256,'fixed screenshot witness hash');const meta=await sharp(fresh).metadata();assert.deepEqual([meta.width,meta.height],[256,128]);
 const sample=async b=>sharp(b).extract({left:20,top:24,width:205,height:102}).removeAlpha().raw().toBuffer();
 if(released)assert.deepEqual(await sample(fresh),await sample(released),'shipped LCD artwork comes from the same real state');
 if(released&&process.env.TUNNEL_VERIFY_CAPTURE_BYTES==='1')assert.deepEqual(fresh,released);
 if(proof)await writeFile(join(proof,'actual-first-ring-'+engine+'.webp'),fresh);
 console.log('Genuine '+engine+' capture: '+fresh.length+' bytes, SHA256 '+sha(fresh)+', x='+x+', y='+y+', vy='+v);
 await cap.close();

 const a=await open(844,390,'?pocket');
 await a.press(16);await a.want('scene','levels');await a.press(16);await a.want('scene','field');
 await a.press(64);await a.want('pause',1);const still=await a.n('age');await a.advance(700);assert.equal(await a.n('age'),still);
 await a.press(32);await a.want('pause',0);await a.press(32);await a.advance(4600);await a.want('phase',2);
 assert.equal(await a.p.evaluate(k=>localStorage.getItem(k),tunnelSave),null);
 assert((await a.result()).voices.some(v=>v.some(g=>Math.abs(g-.42)<.001)),'actually plays local cabinet SFX at requested scope volume');
 await a.press(16);await a.want('phase',0);await a.want('active',0);await a.fly(flightPlan(core,0,false));await a.want('phase',1);
 const best=await a.n('points');
 assert.deepEqual(await a.p.evaluate(k=>JSON.parse(localStorage.getItem(k)),tunnelSave),{open:2,best});
 await a.r.locator('header button').last().click();await a.advance(80);const total=(await a.result()).voices.length;
 assert.equal(await a.p.evaluate(()=>localStorage.getItem('learning-rogue:windtunnel-weather-courier:sfx')),'0');
 await a.r.locator('header button').first().click();await a.advance(60);assert.equal(await a.p.evaluate(()=>document.activeElement.id),'library');
 await a.p.locator('#library').click();await a.want('open',2);await a.press(16);await a.want('stage',1);await a.press(16);await a.want('scene','field');
 await a.press(32);await a.advance(500);assert.equal((await a.result()).voices.length,total,'explicit mute after reopening');
 await a.r.locator('header button').last().click();await a.advance(70);await a.p.evaluate(()=>window.level(0));await a.r.focus();
 await a.advance(1400);assert.equal((await a.result()).voices.length,total,'global zero');
 await a.p.evaluate(()=>window.level(.42));await a.advance(2500);assert((await a.result()).voices.length>total,'volume restored');
 await a.shot('saved-stage-two');await a.p.reload();await a.want('open',2);await a.press(16);await a.want('stage',1);await a.close();
 console.log('PASS '+engine+': five playable notched 2:1 cabinets, keyboard and real touch, timed/untimed, clear and physical game over, kana pixel and color checks, capture, persisted level, exclusive audio and mute.');
}finally{await browser?.close();server.close();await rm(dir,{recursive:true,force:true});}
