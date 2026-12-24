import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {heartSave,keys,fields,pilot} from './fixtures/heart-courier-driver.mjs';
const dir=await mkdtemp(join(tmpdir(),'heart-browser-')),base='/math-rogue/',asset='public/arcade/love-rush-heart-courier/';
const img='public/sprites/after-school-rush/gameplay-thumbs/yard--pocket-love-rush-heart-courier.webp';
const sha=b=>createHash('sha256').update(b).digest('hex');
const js=[
 'import React,{useLayoutEffect,useState,useRef} from "react";',
 'import {createRoot} from "react-dom/client";',
 'import {LoveRushHeartCourier} from "./src/mini-games/after-school-rush/pocket/love-rush-heart-courier/LoveRushHeartCourier";',
 'const q=new URLSearchParams(location.search),short=q.has("short"),free=q.has("free");',
 'const r=window.result={found:0,ends:[],scores:[],touch:0,backs:0,audio:0};',
 'document.addEventListener("pointerdown",e=>{if(e.pointerType==="touch"&&e.target.closest("[data-heart-control]"))r.touch++},true);',
 'const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){r.audio++;return osc.apply(this,a)};',
 'function App(){const [cut,C]=useState(false),[en,E]=useState(false),[pocket,I]=useState(q.has("pocket")),[gone,G]=useState(false),[idle,F]=useState(false);const back=useRef(null);',
 'useLayoutEffect(()=>{if(gone)back.current?.focus()},[gone]);',
 'return <><div id="qa"><button id="cut" onClick={()=>C(true)}>CUT</button><button id="lang" onClick={()=>E(!en)}>LANG</button><button id="ink" onClick={()=>I(!pocket)}>INK</button><button id="freeze" onClick={()=>F(!idle)}>FREEZE</button></div>',
 ' {gone?<button ref={back} id="library" onClick={()=>G(false)}>LIBRARY</button>:<LoveRushHeartCourier embedded={short} paused={idle} hostOwnsDeadline={q.has("host")||free} hostTimedOut={cut} untimedTrial={free} palette={pocket?"pocket":"original"} languageMode={en?"ENGLISH":"HIRAGANA"} onPlayable={()=>r.found++} onTrialEnd={short?n=>r.ends.push(n):undefined} onScore={n=>r.scores.push(n)} onBack={short?undefined:()=>{r.backs++;G(true)}} />}</>}',
 ' createRoot(document.getElementById("root")).render(<App/>);',
].join('\n');
const css='*{box-sizing:border-box}body{margin:0;background:#1e2630;color:white;padding:var(--st,0px) var(--sx,0px) var(--sb,0px);min-height:100dvh}#root{display:grid;place-content:center;justify-items:center;grid-template-columns:minmax(0,1fr);min-height:calc(100dvh - var(--st,0px) - var(--sb,0px))}#qa{position:fixed;top:0;left:0;z-index:4}';
const index='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="app.css"><style>'+css+'</style><div id="root"></div><script type="module" src="app.mjs"></script></html>';
const files=new Map([[base+'app.mjs',[join(dir,'app.mjs'),'text/javascript']],[base+'app.css',[join(dir,'app.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[base+'arcade/love-rush-heart-courier/'+n,[asset+n,n.endsWith('wasm')?'application/wasm':'text/plain;charset=utf-8']])]);
const server=createServer(async(req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname===base){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(index);return;}try{const [p,m]=files.get(url.pathname);res.setHeader('Content-Type',m);res.end(await readFile(p));}catch{res.statusCode=404;res.end();}});
const engine=process.env.HEART_ENGINE??'chromium',proof=process.env.HEART_PROOF;
let browser;
try{
 await build({stdin:{contents:js,loader:'tsx',resolveDir:process.cwd()},outfile:join(dir,'app.mjs'),bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
 await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).once('error',reject));
 browser=engine==='webkit'?await webkit.launch({executablePath:process.env.HEART_WEBKIT}):await chromium.launch({executablePath:process.env.HEART_CHROME,args:['--no-sandbox']});
 if(proof)await mkdir(proof,{recursive:true});
 const origin='http://127.0.0.1:'+server.address().port+base;
 async function open(w,h,q='',notch=true,touchOnly=false){
  const cx=await browser.newContext({viewport:{width:w,height:h},isMobile:w<1000,hasTouch:w<1000,deviceScaleFactor:1});
  const p=await cx.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
  const t=new Date('2026-12-24T00:00:00Z');await p.clock.install({time:t});await p.clock.pauseAt(new Date(+t+500));await p.goto(origin+q);
  const r=p.locator('.love-rush-heart-courier'),advance=n=>p.clock.runFor(n);
  const reach=async(fn,label)=>{for(let i=0;i<150;i++){if(await fn())return;await advance(34);}assert.fail(label+' '+q+' '+w+'x'+h);};
  await reach(async()=>!!await r.getAttribute('data-heart-scene'),'mounted WASM');
  await p.evaluate(async()=>{await document.fonts.ready});
  if(notch)await p.evaluate(wide=>{for(const [k,v] of Object.entries({'--st':wide?'8px':'38px','--sx':wide?'32px':'4px','--sb':'12px'}))document.body.style.setProperty(k,v)},w>h);
  assert(await r.evaluate(n=>n.contains(document.activeElement)),'WASM start focus');
  const read=()=>r.evaluate((el,names)=>{const o=Object.fromEntries(names.map(k=>[k,Number(el.getAttribute('data-heart-'+k))]));return {...o,drops:JSON.parse(el.getAttribute('data-heart-drops')||'[]'),rays:JSON.parse(el.getAttribute('data-heart-rays')||'[]')};},fields);
  const n=async k=>Number(await r.getAttribute('data-heart-'+k));
  const want=async(k,v)=>reach(async()=>await n(k)===v,k+' expected '+v);
  const press=async k=>{if(touchOnly){const b=await r.locator('[data-heart-control="'+k+'"]').boundingBox();await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await advance(70);}else{await p.keyboard.down(keys[k]);await advance(35);await p.keyboard.up(keys[k]);await advance(35);}};
  const close=async()=>{assert.deepEqual(err,[]);assert.equal((await p.evaluate(()=>window.result)).audio,0,'silent cabinet never starts an oscillator');await cx.close();};
  const shot=name=>proof?p.screenshot({path:join(proof,name+'.png'),animations:'disabled'}):null;
  const px=()=>r.locator('canvas').evaluate(c=>c.toDataURL('image/png').split(',')[1]);
  return {p,r,read,n,want,press,advance,reach,result:()=>p.evaluate(()=>window.result),close,shot,px};
 }
 async function geometry(a,w,h,notch){
  const rects=await a.r.evaluate(el=>{const rect=n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};const lcd=el.querySelector('canvas');
   return {lcd:rect(lcd),res:[lcd.width,lcd.height],keys:[...el.querySelectorAll('[data-heart-control]:not([data-heart-control="64"])')].map(rect),rest:[...el.querySelectorAll('.arduboy-console,figcaption')].map(rect),w:document.documentElement.scrollWidth};});
  const[x,y,lw,lh]=rects.lcd;assert.deepEqual(rects.res,[128,64]);assert(lw>=62&&Math.abs(lw-2*lh)<.05,JSON.stringify(rects));
  const sx=notch?(w>h?32:4):0,sy=notch?(w>h?8:38):0;
  assert.equal(rects.keys.length,6);assert(rects.w<=w+1);
  for(const v of [rects.lcd,...rects.keys,...rects.rest])assert(v[0]>=sx-1&&v[0]+v[2]<=w-sx+1&&v[1]>=sy-1&&v[1]+v[3]<=h-(notch?11:0),JSON.stringify(rects));
  for(const k of rects.keys)assert(k[2]>=43.9&&k[3]>=43.9);
  if(w>h)assert(Math.abs(x+lw/2-w/2)<3);
 }
 async function solve(a,opts={}){
  let s=await a.read();for(let i=0;i<3000&&!s.phase;i++){
   const k=pilot(s,opts);if(k)await a.press(k);else await a.advance(100);
   s=await a.read();
  }assert.equal(s.phase,1,JSON.stringify(s));assert(s.hearts>=s.quota&&s.clouds>=s.needCloud);return s;
 }
 async function shortWin(a){const r=await a.result();assert.deepEqual([r.found,r.ends,r.audio],[1,[true],0]);assert.equal(r.scores.length,1);assert(r.scores[0]>=25);}
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
  const a=await open(w,h,'?short&host',w<1000,w===320);await geometry(a,w,h,w<1000);await a.want('left',-1);
  await a.press(4);await a.want('row',2);await a.press(8);await a.want('row',3);
  await solve(a);await shortWin(a);if(w===320)assert((await a.result()).touch>=5);
  await geometry(a,w,h,w<1000);await a.shot('short-'+w+'x'+h);await a.close();
 }
 const late=await open(390,844,'?short&host&free');await late.p.locator('#cut').click();await late.r.focus();
 const sl=await solve(late,{delayCloudUntil:750});assert(sl.age>750&&sl.left===-1&&sl.fuel>0);await shortWin(late);await late.close();
 const death=await open(390,844,'?short&host&free');let s=await death.read();
 for(let i=0;i<1600&&!s.phase;i++){
  const y=(28+s.row*8)*4;const d=s.drops.filter(o=>o.type===2&&o.y<y+10).sort((a,b)=>b.y-a.y)[0];
  if(d&&d.lane!==s.lane)await death.press(d.lane<s.lane?1:2);else await death.advance(100);s=await death.read();
 }
 assert.equal(s.phase,2);assert.equal(s.shields,0);assert.deepEqual([(await death.result()).found,(await death.result()).ends],[0,[false]]);await death.close();
 for(const host of [true,false]){
  const a=await open(844,390,host?'?short&host':'?short');
  if(host){await a.p.locator('#cut').click();await a.advance(80);}
  else for(let i=0;i<1000&&(await a.n('phase'))===0;i++){const k=pilot(await a.read(),{delayCloudUntil:10000});if(k)await a.press(k);else await a.advance(100);}
  await a.want('phase',3);assert.equal((await a.result()).found,0);await a.close();
 }
 // Canonical thumbnail is an actual run: catch first heart, clear first dark cloud, continue until frame 78.
 const cap=await open(844,390,'?short&host&pocket');await cap.want('hearts',1);
 await cap.press(2);await cap.want('lane',3);await cap.press(2);await cap.want('lane',4);await cap.press(16);await cap.want('clouds',1);
 await cap.reach(async()=>await cap.n('age')>=78,'capture age');
 const witness=await cap.read();assert.equal(witness.age,78);assert.equal(witness.hearts,1);assert.equal(witness.clouds,1);assert.equal(witness.phase,0);assert.equal(witness.points,15);
 const fresh=await sharp(Buffer.from(await cap.px(),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true,effort:6}).toBuffer();
 const meta=await sharp(fresh).metadata();assert.deepEqual([meta.width,meta.height],[256,128]);
 const released=await readFile(img).catch(e=>{if(e.code==='ENOENT')return null;throw e});
 // Japanese glyph overhang from the 7 px canvas HUD may touch the lane gutter on
 // native rows 8–11 in WebKit. Compare the entire font-free course interior,
 // including the moving sprites and player; Chromium must also match every byte.
 const board=async b=>sharp(b).extract({left:0,top:24,width:174,height:104}).removeAlpha().raw().toBuffer();
 if(released)assert.deepEqual(await board(fresh),await board(released),'shipped WebP depicts the actual font-free course interior');
 if(released&&engine==='chromium')assert.deepEqual(fresh,released,'exact Chromium screenshot');
 if(!released&&engine==='chromium')console.log('HEART_THUMB_BASE64='+fresh.toString('base64'));
 if(proof)await writeFile(join(proof,'lcd.webp'),fresh);
 console.log('Genuine '+engine+' capture: '+fresh.length+' bytes, SHA256 '+sha(fresh)+', '+JSON.stringify({age:witness.age,hearts:witness.hearts,clouds:witness.clouds,lane:witness.lane,points:witness.points,phase:witness.phase}));
 await cap.shot('capture');await cap.close();
 const a=await open(390,844,'',true);
 const kana=await a.px();await a.p.locator('#lang').click();await a.advance(90);const latin=await a.px();assert.notEqual(kana,latin,'English and Kana LCD differ');
 assert.equal(await a.r.locator('canvas').getAttribute('aria-label'),'Heart Courier LCD');await a.p.locator('#ink').click();await a.advance(90);assert.notEqual(await a.px(),latin,'palette changes LCD pixels');
 await a.p.locator('#lang').click();await a.p.locator('#ink').click();await a.advance(90);assert.equal(await a.px(),kana);
 await a.r.focus();await a.press(16);await a.reach(async()=>await a.r.getAttribute('data-heart-scene')==='levels','level list');await a.press(16);await a.reach(async()=>await a.r.getAttribute('data-heart-scene')==='field','field');
 await a.press(32);await a.want('paused',1);const pauseAge=await a.n('age');await a.advance(720);assert.equal(await a.n('age'),pauseAge);await a.press(32);await a.want('paused',0);
 const full=await solve(a);assert(full.hearts>=16&&full.shields>=5&&full.fuels>0&&full.boosts>0&&full.speed>1);
 assert.deepEqual(await a.p.evaluate(k=>JSON.parse(localStorage.getItem(k)),heartSave),{open:2,best:full.points});await a.shot('full-result');
 await a.p.reload();await a.reach(async()=>await a.r.getAttribute('data-heart-scene')==='title','reloaded title');await a.want('open',2);await a.press(16);await a.reach(async()=>await a.r.getAttribute('data-heart-scene')==='levels','reopened routes');await a.want('stage',1);
 await a.r.locator('header button').first().click();await a.advance(50);assert.equal(await a.p.evaluate(()=>document.activeElement.id),'library');assert.equal((await a.result()).backs,1);await a.close();
 console.log('PASS '+engine+': five responsive 2:1 cabinets with real touch and keyboard, untimed late true clear and cloud defeat, two deadlines, physically paused state, real Kana and palette, full shield/supply/boost/save and reopen, silence.');
}finally{await browser?.close();server.close();await rm(dir,{recursive:true,force:true});}
