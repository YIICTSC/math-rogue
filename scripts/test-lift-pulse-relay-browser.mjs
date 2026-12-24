import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {planFlight,fields} from './fixtures/lift-pulse-relay-driver.mjs';
const sub='/math-rogue/',folder='arcade/lift-pulse-relay/',thumb='gym--pocket-lift-pulse-relay.webp',proof=process.env.RELAY_PROOF,engine=process.env.RELAY_ENGINE||'chromium',saveKey='learning-rogue:lift-pulse-relay:v1';
const src=[
 "import React,{useState,useRef,useLayoutEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {LiftPulseRelay} from './src/mini-games/after-school-rush/pocket/lift-pulse-relay/LiftPulseRelay';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');window.proof={unlock:0,score:[],end:[],audio:0};",
 "for(const c of [globalThis.OscillatorNode,globalThis.AudioBufferSourceNode])if(c){const start=c.prototype.start;c.prototype.start=function(...a){window.proof.audio++;return start.apply(this,a)}}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.proof.audio++;return play.apply(this,a)};",
];
src.push(
 "function App(){const[lang,setLang]=useState('HIRAGANA'),[color,setColor]=useState(true),[cut,stop]=useState(false),[paused,pause]=useState(false),[inside,show]=useState(true),back=useRef(null);",
 "useLayoutEffect(()=>{back.current?.focus()},[]);useLayoutEffect(()=>{if(short&&!slow){const t=setTimeout(()=>stop(true),20000);return()=>clearTimeout(t)}},[]);",
 "return <><aside><button id='lang' onClick={()=>setLang(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='color' onClick={()=>setColor(!color)}>INK</button><button id='pause' onClick={()=>pause(!paused)}>PAUSE</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside>",
 "<main data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 "{inside&&<LiftPulseRelay embedded={short} palette={color?'pocket':'original'} languageMode={lang} paused={paused} hostOwnsDeadline={short&&!slow} hostTimedOut={cut} untimedTrial={short&&slow} trialVariant={q.has('variant')?1:0} onPlayable={()=>window.proof.unlock++} onTrialEnd={short?v=>window.proof.end.push(v):undefined} onScore={n=>window.proof.score.push(n)}/>}</main></>}",
 "createRoot(document.getElementById('root')).render(<App/>);");
const out=await build({stdin:{contents:src.join('\n'),loader:'tsx',sourcefile:'relay-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const name of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])files.set(sub+folder+name,[await readFile(name==='core.wasm'&&process.env.RELAY_TEMP_WASM?process.env.RELAY_TEMP_WASM:'public/'+folder+name),name.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#1c2d40;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html)}const a=files.get(p);if(!a){res.statusCode=404;return res.end()}res.setHeader('Content-Type',a[1]);return res.end(a[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+sub;
const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]],keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});browser=await(engine==='webkit'?webkit:chromium).launch(engine==='chromium'?{args:['--no-sandbox']}: {});
 async function open(w,h,query='',touch=false){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.lift-pulse-relay'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n);
  const reach=async(pred,label)=>{for(let i=0;i<300;i++){if(await pred())return;await advance(17)}assert.fail(label)};
  const get=async name=>await host.getAttribute('data-relay-'+name),n=async name=>Number(await get(name));
  await reach(async()=>!!await get('scene'),'actual cabinet visible');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const state=()=>host.evaluate((node,fields)=>fields.map(k=>Number(node.getAttribute('data-relay-'+k))),fields);
  async function layout(){
   const b=await lcd.boundingBox();assert(b&&Math.abs(b.width/b.height-2)<.025,'2:1 LCD');assert(b.x>=0&&b.y>=0&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible LCD');
   for(const bit of [1,2,4,8,16,32]){const q=host.locator('[data-relay-control="'+bit+'"]'),z=await q.boundingBox();assert(z&&z.width>=43.9&&z.height>=43.9,'44px '+bit+' '+JSON.stringify(z));assert(z.x>=0&&z.y>=0&&z.x+z.width<=w+1&&z.y+z.height<=h+1,'visible '+bit);
    assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-relay-control]')?.getAttribute('data-relay-control'),{x:z.x+z.width/2,y:z.y+z.height/2}),String(bit));}
   return b;
  }
  await layout();const focus=()=>host.evaluate(el=>el.focus()),receipt=()=>page.evaluate(()=>window.proof);
  const point=async bit=>{const b=await host.locator('[data-relay-control="'+bit+'"]').boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
  const cdp=touch&&mobile&&engine==='chromium'?await page.context().newCDPSession(page):null;const touchA=cdp?{...await point(16),id:16}:null;let held=0;
  async function set(mask){
   if(held===mask)return;
   if(cdp&&((held|mask)&~16)===0){if(held)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});if(mask)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touchA]});}
   else {for(const bit of [1,2,4,8,16,32,64])if((held&bit)&&!(mask&bit))await page.keyboard.up(keys[bit]);for(const bit of [1,2,4,8,16,32,64])if(!(held&bit)&&(mask&bit))await page.keyboard.down(keys[bit]);}
   held=mask;
  }
  async function press(k){await set(k);await advance(17);await set(0);await advance(17)}
  async function exactStep(k,before){
   await set(k);await advance(16);for(let i=0;i<24&&await n('clock')===before;i++)await advance(1);
   const after=await n('clock');assert(after===before+1||await n('status')!==0,'one fixed tick '+before+'→'+after);
  }
  async function launch(){if(await n('started'))return;const before=await n('clock');await exactStep(16,before);assert.equal(await n('started'),1);}
  async function play(miss=false){
   await launch();
   for(let flight=0;flight<15;flight++){
    const s=await state();if(s[0]){await set(0);return s;}
    const plan=planFlight(k=>s[k],{miss});assert(plan.length,'real one-button steering plan for visible rail');
    for(const k of plan){const before=await n('clock');await exactStep(k,before);if(await n('status'))break;}
   }assert.fail('real relay did not finish');
  }
  return {page,host,lcd,get,n,state,advance,reach,layout,focus,receipt,point,set,press,exactStep,launch,play,errors};
 }
 {
  const x=await open(844,390,'?short&variant&jikkuri');await x.focus();
  const {instance}=await WebAssembly.instantiate(files.get(sub+folder+'core.wasm')[0],{}),c=instance.exports,n=k=>c.relay_get(k);
  c.relay_begin(1,1);for(let i=0;i<await x.n('clock');i++)c.relay_tick(0,0);
  async function both(k){const before=n(13);await x.exactStep(k,before);c.relay_tick(k,0);assert.deepEqual(await x.state(),Array.from({length:31},(_,i)=>n(i)),'actual LCD state equals native frame '+n(13));}
  await both(16);
  for(let i=0;i<2;i++){const plan=planFlight(n);assert(plan.length);for(const k of (i?plan.slice(0,13):plan))await both(k)}
  assert.equal(n(10),1);assert.equal(n(5),1);
  const live=await sharp(Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,thumb),live);await x.page.screenshot({path:join(proof,'actual-alternating-relay.png')})}
  if(engine==='chromium'){const old=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e});if(old)assert.deepEqual(old,live,'canonical genuine gameplay LCD');else console.log('RELAY_WEBP_BASE64='+live.toString('base64'));}
  await x.set(0);await x.page.locator('#pause').evaluate(b=>b.click());await x.advance(25);const count=await x.n('contacts');
  for(const lang of ['en','ja','kana']){await x.page.locator('#lang').evaluate(b=>b.click());await x.reach(async()=>await x.get('language')===lang,'language');assert.equal(await x.n('contacts'),count)}
  await x.page.locator('#color').evaluate(b=>b.click());await x.reach(async()=>await x.get('palette')==='original','palette');assert.match(await x.host.locator('figcaption').textContent(),/だい/);
  await x.page.close();console.log('PASS true alternating contact, exact native state in actual cabinet, true frame, three LCD languages and mono');
 }
 for(const [w,h] of sizes){
  const x=await open(w,h,'?short&jikkuri',w<930);await x.focus();const before=await x.layout();
  if(w===390){await x.advance(45500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(30);assert.equal(await x.n('started'),0);assert.equal(await x.n('status'),0);assert(await x.n('clock')>2700);await x.focus();}
  if(w<930&&engine==='webkit'){
   const p=await x.point(16);await x.page.touchscreen.tap(p.x,p.y);await x.reach(async()=>await x.n('started')===1,'actual WebKit A touch launches');
   await x.advance(40);const old=await x.n('jumps');await x.page.touchscreen.tap(p.x,p.y);await x.reach(async()=>await x.n('jumps')>old,'actual WebKit touch raises sphere');await x.focus();
  }
  await x.play();assert.equal(await x.n('status'),1);assert.equal(await x.n('contacts'),4);
  const r=await x.receipt();assert.equal(r.unlock,1);assert.deepEqual(r.end,[true]);assert.equal(r.score.length,1);assert(r.score[0]>=400);assert.equal(r.audio,0);
  assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),saveKey),null);
  const after=await x.layout();assert(Math.abs(before.y-after.y)<2,'LCD stable');assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS',engine,w+'x'+h,w===390?'45s+ ready, actual late win':'real one-button clear, all controls visible');
 }
 {
  const x=await open(844,390,'?short&jikkuri');await x.focus();await x.play(true);assert.equal(await x.n('status'),2);assert.equal(await x.n('reason'),1);assert.equal(await x.n('contacts'),0);assert.deepEqual((await x.receipt()).end,[false]);await x.page.close();
  const y=await open(844,390,'?short&jikkuri');await y.focus();await y.press(2);await y.press(32);assert.equal(await y.n('started'),0,'D-pad and B inert');await y.launch();await y.set(0);await y.advance(1600);assert.equal(await y.n('status'),2);assert.equal(await y.n('reason'),3);await y.page.close();
  const z=await open(390,844,'?short');await z.advance(20400);await z.reach(async()=>await z.n('status')===2,'external deadline');assert.equal(await z.n('reason'),4);assert.deepEqual((await z.receipt()).end,[]);await z.page.close();
  const b=await open(844,390,'?short&variant&jikkuri');await b.focus();await b.play();assert.equal(await b.n('status'),1);assert.equal(await b.n('stage'),1);await b.page.close();
  console.log('PASS actual missed-rail loss, floor loss, non-A inert, host timer, second short route');
 }
 for(const [w,h] of sizes){const x=await open(w,h);await x.focus();await x.press(16);await x.reach(async()=>await x.get('scene')==='field','full title A');await x.layout();assert.equal(await x.n('goal'),8);assert.deepEqual(x.errors,[]);await x.page.close();}
 {
  const x=await open(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();await x.press(2);assert.equal(await x.n('selected'),1);await x.press(16);assert.equal(await x.get('scene'),'menu');await x.press(1);await x.press(16);await x.reach(async()=>await x.get('scene')==='field','unlocked route');
  await x.launch();await x.set(0);await x.press(64);await x.reach(async()=>await x.n('pause')===1,'pause');const clock=await x.n('clock');await x.advance(900);assert.equal(await x.n('clock'),clock);await x.press(16);await x.reach(async()=>await x.n('pause')===0,'resume');
  await x.play();assert.equal(await x.n('status'),1);assert.equal(await x.n('contacts'),8);
  const saved=await x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(saved.open,2);assert(saved.best[0]>=800);assert.equal((await x.receipt()).audio,0);await x.page.reload();await x.reach(async()=>await x.get('scene')==='menu','reloaded menu');assert.equal(await x.n('open'),2);assert.equal(await x.n('best'),saved.best[0]);
  await x.focus();await x.press(2);await x.press(16);await x.reach(async()=>await x.n('stage')===1,'next route open');await x.layout();
  if(proof)await x.page.screenshot({path:join(proof,'full-record-restored.png')});
  await x.page.locator('#back').click();await x.advance(40);assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);await x.page.close();console.log('PASS full real 8 contacts, pause/resume, unlock+records persisted, Back, no audio');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
