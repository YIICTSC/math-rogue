import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {steerLantern} from './fixtures/lantern-shelter-driver.mjs';
const sub='/math-rogue/',folder='arcade/lantern-shelter/',thumb='yard--pocket-lantern-shelter.webp',proof=process.env.LANTERN_PROOF,engine=process.env.LANTERN_ENGINE||'chromium',saveKey='learning-rogue:lantern-shelter:v1';
const src=[
 "import React,{useState,useRef,useLayoutEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {LanternShelter} from './src/mini-games/after-school-rush/pocket/lantern-shelter/LanternShelter';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');window.proof={unlock:0,score:[],end:[],audio:0};",
 "for(const c of [globalThis.OscillatorNode,globalThis.AudioBufferSourceNode])if(c){const start=c.prototype.start;c.prototype.start=function(...a){window.proof.audio++;return start.apply(this,a)}}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.proof.audio++;return play.apply(this,a)};",
 "function App(){const[lang,setLang]=useState('HIRAGANA'),[color,setColor]=useState(true),[cut,stop]=useState(false),[paused,pause]=useState(false),[inside,show]=useState(true),back=useRef(null);",
 "useLayoutEffect(()=>{back.current?.focus()},[]);useLayoutEffect(()=>{if(short&&!slow){const timer=setTimeout(()=>stop(true),24000);return()=>clearTimeout(timer)}},[]);",
 "return <><aside><button id='lang' onClick={()=>setLang(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='color' onClick={()=>setColor(!color)}>INK</button><button id='pause' onClick={()=>pause(!paused)}>PAUSE</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside>",
 "<main data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 "{inside&&<LanternShelter embedded={short} palette={color?'pocket':'original'} languageMode={lang} paused={paused} hostOwnsDeadline={short&&!slow} hostTimedOut={cut} untimedTrial={short&&slow} trialVariant={q.has('variant')?1:0} onPlayable={()=>window.proof.unlock++} onTrialEnd={short?v=>window.proof.end.push(v):undefined} onScore={n=>window.proof.score.push(n)}/>}</main></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const out=await build({stdin:{contents:src,loader:'tsx',sourcefile:'lantern-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const name of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])files.set(sub+folder+name,[await readFile(name==='core.wasm'&&process.env.LANTERN_TEMP_WASM?process.env.LANTERN_TEMP_WASM:'public/'+folder+name),name.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#20344a;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html);}
 const a=files.get(p);if(!a){res.statusCode=404;return res.end();}res.setHeader('Content-Type',a[1]);return res.end(a[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+sub;
const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]],keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});browser=await(engine==='webkit'?webkit:chromium).launch(engine==='chromium'?{args:['--no-sandbox']}: {});
 async function open(w,h,query='',touch=false){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.lantern-shelter'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n),get=name=>host.getAttribute('data-lantern-'+name),n=async name=>Number(await get(name));
  const reach=async(pred,label)=>{for(let i=0;i<300;i++){if(await pred())return;await advance(17)}assert.fail(label)};
  await reach(async()=>!!await get('scene'),'actual cabinet visible');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const state=async()=>JSON.parse(await get('state'));
  async function layout(){
   const b=await lcd.boundingBox();assert(b&&Math.abs(b.width/b.height-2)<.025,'2:1');assert(b.x>=0&&b.y>=0&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible LCD');
   for(const bit of [1,2,4,8,16,32]){const q=host.locator('[data-lantern-control="'+bit+'"]'),z=await q.boundingBox();assert(z&&z.width>=43.9&&z.height>=43.9,'44px '+bit+' '+JSON.stringify(z));assert(z.x>=0&&z.y>=0&&z.x+z.width<=w+1&&z.y+z.height<=h+1,'visible '+bit);
    assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-lantern-control]')?.getAttribute('data-lantern-control'),{x:z.x+z.width/2,y:z.y+z.height/2}),String(bit));}
   return b;
  }
  await layout();const focus=()=>host.evaluate(el=>el.focus()),receipt=()=>page.evaluate(()=>window.proof);
  const point=async bit=>{const b=await host.locator('[data-lantern-control="'+bit+'"]').boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
  const cdp=touch&&mobile&&engine==='chromium'?await page.context().newCDPSession(page):null;const pts={};
  if(cdp)for(const bit of [1,2,4,8,16,32])pts[bit]={...await point(bit),id:bit};
  let held=0;
  async function set(mask){
   if(held===mask)return;
   if(cdp&&((held|mask)&64)===0){if(held)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const a=[1,2,4,8,16,32].filter(z=>mask&z).map(z=>pts[z]);if(a.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:a});}
   else{for(const k of [1,2,4,8,16,32,64])if((held&k)&&!(mask&k))await page.keyboard.up(keys[k]);for(const k of [1,2,4,8,16,32,64])if(!(held&k)&&(mask&k))await page.keyboard.down(keys[k]);}
   held=mask;
  }
  async function press(k){await set(k);await advance(17);await set(0);await advance(17)}
  async function exactStep(k,before){await set(k);await advance(16);for(let i=0;i<24&&await n('clock')===before;i++)await advance(1);
   const after=await n('clock');assert(after===before+1||await n('status')!==0,'native tick '+before+'→'+after);}
  async function play(center=false,limit=1800,predicate=null){
   for(let i=0;i<limit;i++){const a=await state();if(a[0]||predicate&&predicate(a)){await set(0);return a;}
    await exactStep(steerLantern(k=>a[k],{center}),a[6]);
   }
   await set(0);return state();
  }
  return {page,host,lcd,get,n,state,advance,reach,focus,layout,receipt,point,set,press,exactStep,play,errors};
 }
 {
  const x=await open(844,390,'?short&jikkuri');await x.focus();
  const {instance}=await WebAssembly.instantiate(files.get(sub+folder+'core.wasm')[0],{}),c=instance.exports,n=k=>c.lantern_get(k);
  c.lantern_begin(1,0);const initial=await x.n('clock');for(let i=0;i<initial;i++)c.lantern_tick(0,0);
  for(let i=0;i<46;i++){const k=steerLantern(n);const before=n(6);await x.exactStep(k,before);c.lantern_tick(k,0);assert.deepEqual(await x.state(),Array.from({length:157},(_,i)=>n(i)),'real cabinet exact frame '+i);}
  assert.equal(n(5),45);assert.equal(n(10),1);assert.equal(n(14),1);assert.equal(n(12),3);assert.equal(n(33),20);assert.equal(n(155),2);
  const live=await sharp(Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,thumb),live);await x.page.screenshot({path:join(proof,'actual-lantern-pollen-frame.png')});}
  if(engine==='chromium'){const old=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e});if(old)assert.deepEqual(old,live,'genuine visible light expansion');else console.log('LANTERN_WEBP_BASE64='+live.toString('base64'));}
  await x.set(0);await x.page.locator('#pause').evaluate(b=>b.click());await x.advance(30);
  for(const lang of ['en','ja','kana']){await x.page.locator('#lang').evaluate(b=>b.click());await x.reach(async()=>await x.get('language')===lang,'language');assert.equal(await x.n('purified'),1);}
  await x.page.locator('#color').evaluate(b=>b.click());await x.reach(async()=>await x.get('palette')==='original','palette');assert.match(await x.host.locator('figcaption').textContent(),/ひかり/);await x.page.close();
  console.log('PASS exact native field/light expansion, actual pollen collection, canonical true frame, three-language and mono');
 }
 for(const [w,h] of sizes){
  const x=await open(w,h,'?short&jikkuri',w<930);await x.focus();const before=await x.layout();
  if(w===390){await x.advance(45500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(30);assert.equal(await x.n('started'),0);assert.equal(await x.n('status'),0);assert(await x.n('clock')>2700);await x.focus();}
  if(w<930&&engine==='webkit'){
   const a=await x.point(16);await x.page.touchscreen.tap(a.x,a.y);await x.reach(async()=>await x.n('started')===1,'real A touch start');
   const p=await x.point(2),old=await x.n('cx');await x.page.touchscreen.tap(p.x,p.y);await x.reach(async()=>await x.n('cx')>old,'actual cursor touch');
   await x.page.touchscreen.tap(a.x,a.y);await x.reach(async()=>await x.n('casts')>0,'actual light touch');await x.focus();
  }
  const center=!(w===844&&engine==='chromium');await x.play(center);assert.equal(await x.n('status'),1,'actual wave '+JSON.stringify((await x.state()).slice(0,30)));assert.equal(await x.n('resolved'),9);assert(await x.n('living')>=1);if(center&&engine==='chromium')assert.equal(await x.n('living'),1);
  const r=await x.receipt();assert.equal(r.unlock,1);assert.deepEqual(r.end,[true]);assert.equal(r.score.length,1);assert(r.score[0]>=150);assert.equal(r.audio,0);
  assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),saveKey),null);const after=await x.layout();assert(Math.abs(before.y-after.y)<2,'LCD no shift');assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS',engine,w+'x'+h,w===390?'45s+ ready actual late win':'actual protected wave, 44px controls');
 }
 {
  const x=await open(844,390,'?short&jikkuri');await x.focus();
  const playTick=async k=>x.exactStep(k,await x.n('clock'));
  await playTick(16);await playTick(0);await playTick(16);for(let i=0;i<4;i++)await playTick(16);assert.equal(await x.n('casts'),1);
  await playTick(0);await playTick(16);await playTick(0);await playTick(16);assert.equal(await x.n('activeglow'),3);assert.equal(await x.n('slots'),0);
  await playTick(0);await playTick(16);assert.equal(await x.n('denied'),1);await x.set(0);await x.advance(1000);assert.equal(await x.n('activeglow'),0);assert.equal(await x.n('slots'),3);await playTick(16);assert.equal(await x.n('casts'),4);await x.page.close();
  const y=await open(844,390,'?short&jikkuri');await y.focus();await y.play(true,500,a=>a[10]>=1);assert.equal(await y.n('purified'),1);await y.set(0);await y.advance(7500);await y.reach(async()=>await y.n('status')===2,'all shelters genuinely close');assert.equal(await y.n('reason'),1);assert.equal(await y.n('living'),0);assert(await y.n('purified')>=1);assert.deepEqual((await y.receipt()).end,[false]);await y.page.close();
  const z=await open(390,844,'?short');await z.advance(24400);await z.reach(async()=>await z.n('status')===2,'host cutoff');assert.equal(await z.n('reason'),2);assert.deepEqual((await z.receipt()).end,[]);await z.page.close();
  const b=await open(844,390,'?short&variant&jikkuri');await b.focus();await b.play(true);assert.equal(await b.n('status'),1);assert.equal(await b.n('living'),1);assert.equal(await b.n('stage'),1);await b.page.close();
  console.log('PASS actual 3-slot cap, fade restores slots, partial natural closure loss, external cutoff, second one-shelter short win');
 }
 for(const [w,h] of sizes){const x=await open(w,h);await x.focus();await x.press(16);await x.reach(async()=>await x.get('scene')==='field','full title A');await x.layout();assert.equal(await x.n('total'),10);assert.deepEqual(x.errors,[]);await x.page.close();}
 {
  const x=await open(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();
  await x.press(2);assert.equal(await x.n('selected'),1);await x.press(16);assert.equal(await x.get('scene'),'menu');await x.press(1);await x.press(16);await x.reach(async()=>await x.get('scene')==='field','wave 1');
  await x.exactStep(16,await x.n('clock'));await x.set(0);await x.press(64);await x.reach(async()=>await x.n('pause')===1,'pause');const age=await x.n('clock');await x.advance(900);assert.equal(await x.n('clock'),age);await x.press(16);await x.reach(async()=>await x.n('pause')===0,'resume');
  await x.play(false);assert.equal(await x.n('status'),1);assert.equal(await x.n('resolved'),10);const saved=await x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(saved.open,2);assert(saved.best[0]>=150);assert.equal((await x.receipt()).audio,0);
  await x.page.reload();await x.reach(async()=>await x.get('scene')==='menu','record restored');assert.equal(await x.n('open'),2);assert.equal(await x.n('best'),saved.best[0]);await x.focus();
  await x.press(1);assert.equal(await x.n('selected'),8);await x.press(16);await x.reach(async()=>await x.n('endless')===1,'actual endless entry');await x.play(true,1000);assert.equal(await x.n('status'),0);assert.equal(await x.n('total'),0);assert(await x.n('spawned')>24&&await x.n('score')>500);await x.set(0);await x.advance(7500);await x.reach(async()=>await x.n('status')===2,'endless natural closure');assert.equal(await x.n('reason'),1);assert.equal(await x.n('living'),0);
  const all=await x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert(all.best[8]>500);assert.equal(all.best[0],saved.best[0]);
  if(proof)await x.page.screenshot({path:join(proof,'endless-record-and-natural-loss.png')});
  await x.page.locator('#back').click();await x.advance(40);assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS full actual wave, unlock/pause/record, real ongoing endless and natural loss, independent record, shared Back/silence');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
