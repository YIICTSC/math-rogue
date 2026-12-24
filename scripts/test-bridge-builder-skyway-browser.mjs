import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {bridgeDriver,bridgeSave,bridgeKeys} from './fixtures/bridge-builder-skyway-driver.mjs';
const sub='/math-rogue/',root='arcade/bridge-builder-skyway/',thumb='yard--pocket-bridge-builder-skyway.webp',proof=process.env.BRIDGE_PROOF,engine=process.env.BRIDGE_ENGINE||'chromium';
const src=[
 "import React,{useState,useRef,useLayoutEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {SkywayBridge} from './src/mini-games/after-school-rush/pocket/bridge-builder-skyway/SkywayBridge';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');window.proof={unlock:0,score:[],end:[],audio:0};",
 "if(typeof OscillatorNode!=='undefined'){const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.proof.audio++;return start.apply(this,a)}}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.proof.audio++;return play.apply(this,a)};",
 "function App(){const [lang,setLang]=useState('HIRAGANA'),[color,setColor]=useState(true),[cut,stop]=useState(false),[paused,pause]=useState(false),[inside,show]=useState(true),back=useRef(null);",
 "useLayoutEffect(()=>{back.current?.focus()},[]);useLayoutEffect(()=>{if(short&&!slow){const t=setTimeout(()=>stop(true),16000);return()=>clearTimeout(t)}},[]);",
 "return <><aside><button id='lang' onClick={()=>setLang(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='color' onClick={()=>setColor(!color)}>INK</button><button id='pause' onClick={()=>pause(!paused)}>PAUSE</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside>",
 "<main data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 "{inside&&<SkywayBridge embedded={short} palette={color?'pocket':'original'} languageMode={lang} paused={paused} hostOwnsDeadline={short&&!slow} hostTimedOut={cut} untimedTrial={short&&slow} onPlayable={()=>window.proof.unlock++} onTrialEnd={short?v=>window.proof.end.push(v):undefined} onScore={n=>window.proof.score.push(n)}/>}</main></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const out=await build({stdin:{contents:src,loader:'tsx',sourcefile:'bridge-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const name of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])files.set(sub+root+name,[await readFile(name==='core.wasm'&&process.env.BRIDGE_TEMP_WASM?process.env.BRIDGE_TEMP_WASM:'public/'+root+name),name.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#1b2436;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html)}
 const x=files.get(p);if(!x){res.statusCode=404;return res.end()}res.setHeader('Content-Type',x[1]);return res.end(x[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+sub;
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});browser=await(engine==='webkit'?webkit:chromium).launch(engine==='chromium'?{args:['--no-sandbox']}: {});
 async function open(w,h,query='',pointer=false){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.skyway-bridge'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n);
  const reach=async(pred,label)=>{for(let i=0;i<260;i++){if(await pred())return;await advance(17)}assert.fail(label)};
  await reach(async()=>!!await host.getAttribute('data-bridge-scene'),'actual WASM cabinet visible');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const controls=[1,2,4,8,16,32];
  async function layout(){
    const b=await lcd.boundingBox();assert(b&&Math.abs(b.width/b.height-2)<.025,'2:1');assert(b.x>=0&&b.y>=0&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'LCD viewport');
    for(const bit of controls){
      const target=host.locator('[data-bridge-control="'+bit+'"]'),box=await target.boundingBox();
      assert(box&&box.width>=43.9&&box.height>=43.9,'44px '+bit+' '+JSON.stringify(box));
      assert(box.x>=0&&box.y>=0&&box.x+box.width<=w+.5&&box.y+box.height<=h+.5,'visible control '+bit);
      assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-bridge-control]')?.getAttribute('data-bridge-control'),{x:box.x+box.width/2,y:box.y+box.height/2}),String(bit));
    }
    return b;
  }
  await layout();
  const focus=()=>host.evaluate(el=>el.focus()),receipt=()=>page.evaluate(()=>[window.proof.unlock,window.proof.end,window.proof.score,window.proof.audio]);
  const point=async bit=>{const b=await host.locator('[data-bridge-control="'+bit+'"]').boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
  const cdp=pointer&&mobile&&engine==='chromium'?await page.context().newCDPSession(page):null;
  const hold=async bit=>{
   if(cdp){const p=await point(bit);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});return()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   if(pointer){const p=await point(bit);await page.mouse.move(p.x,p.y);await page.mouse.down();return()=>page.mouse.up()}
   await page.keyboard.down(bridgeKeys[bit]);return()=>page.keyboard.up(bridgeKeys[bit]);
  };
  return {page,host,lcd,advance,reach,focus,receipt,errors,layout,point,d:bridgeDriver({host,hold,advance,reach})};
 }
 {
  const x=await open(844,390,'?short&jikkuri',true);await x.focus();await x.d.lay(await x.d.center());
  // Clock/RAF scheduling may deliver two fixed ticks in one 17 ms test step.
  // Stay in the first rotation frame sequence with small increments, without mutating the game.
  const rotation=[];for(let i=0;i<600;i++){const phase=await x.d.n('phase'),frame=await x.d.n('frame');if(rotation.at(-1)!==phase+':'+frame)rotation.push(phase+':'+frame);if(phase===2&&frame===9)break;if(phase!==2||frame>9)assert.fail('exact canonical rotation frame unavailable: '+rotation.join(','));await x.advance(1)}
  assert.equal(await x.d.n('frame'),9,'rotation samples '+rotation.join(','));
  assert.equal(await x.d.n('phase'),2);
  const live=await sharp(Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,thumb),live);await x.page.screenshot({path:join(proof,'real-bridge-rotation.png')})}
  if(engine==='chromium'){
   const packaged=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e});
   if(packaged)assert.deepEqual(live,packaged,'genuine canonical rotated bridge LCD');else console.log('SKYWAY_WEBP_BASE64='+live.toString('base64'));
  }
  await x.advance(1600);await x.d.wait('crossed',1);const old=await x.d.value('crossed');
  for(const language of ['en','ja','kana']){await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language',language);assert.equal(await x.d.value('crossed'),old)}
  await x.page.locator('#color').evaluate(b=>b.click());await x.d.wait('palette','original');assert.match(await x.host.locator('figcaption').textContent(),/ながおし/);
  await x.page.close();console.log('PASS genuine rotating bridge LCD, stable state through three languages and monochrome');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const x=await open(w,h,'?short&jikkuri',w<930);await x.focus();const before=await x.layout();
  if(w===390){await x.advance(43500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(50);await x.d.wait('status',0);}
  await x.d.crossing();await x.d.wait('crossed',1);const b=await x.layout();assert(Math.abs(before.y-b.y)<.4,'LCD stable after crossing');
  assert.deepEqual(await x.receipt(),[1,[],[],0]);
  await x.d.crossing();await x.d.wait('status',1);assert.equal(await x.d.n('crossed'),2);assert.equal(await x.d.n('perfect'),2);assert.deepEqual(await x.receipt(),[1,[true],[300],0]);assert.deepEqual(x.errors,[]);
  await x.page.close();console.log('PASS '+engine+' '+w+'x'+h+' actual '+(w<930?(engine==='chromium'?'touch hold':'pointer hold on touch viewport'):'keyboard hold')+' short two bridge win');
 }
 {
  const x=await open(844,390,'?short&jikkuri',true);await x.advance(43500);await x.d.crossing(1);await x.d.wait('status',2);assert.equal(await x.d.n('reason'),1);assert.deepEqual(await x.receipt(),[0,[false],[],0]);await x.page.close();
  const y=await open(844,390,'?short&jikkuri',true);await y.d.crossing(42);await y.d.wait('status',2);assert.equal(await y.d.n('reason'),2);assert.deepEqual(await y.receipt(),[0,[false],[],0]);await y.page.close();
  const z=await open(390,844,'?short&jikkuri',true);const pt=await z.point(16);await z.page.touchscreen.tap(pt.x,pt.y);await z.advance(2000);await z.d.wait('status',2);assert.equal(await z.d.n('reason'),1);await z.page.close();
  console.log('PASS true short and overlong failures, untimed late failure, real touch tap');
 }
 {
  const x=await open(320,568,'?short',true);await x.advance(16400);await x.d.wait('status',3);assert.deepEqual(await x.receipt(),[0,[],[],0]);await x.page.close();
  const y=await open(844,390,'?short',true);await y.d.crossing();await y.d.crossing();await y.d.wait('status',1);assert.deepEqual(await y.receipt(),[1,[true],[300],0]);await y.page.close();console.log('PASS ordinary host timeout and timely true short win');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const x=await open(w,h,'',w<930);await x.focus();await x.d.press(16);await x.d.wait('scene','field');await x.d.wait('target',8);await x.layout();await x.d.crossing();await x.layout();assert.deepEqual(x.errors,[]);await x.page.close();
 }
 {
  const x=await open(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();
  await x.d.press(16);await x.d.wait('target',8);await x.d.press(32);await x.d.wait('pause',1);const time=await x.d.n('age');await x.advance(1000);assert.equal(await x.d.n('age'),time);
  await x.d.press(16);await x.d.wait('pause',0);
  for(let i=0;i<8;i++){await x.d.crossing();await x.d.wait('crossed',i+1)}
  await x.d.wait('status',1);assert.equal(await x.d.n('score'),1200);const save=()=>x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),bridgeSave);
  assert.deepEqual(await save(),{best:1200,crosses:8,perfect:8,tries:1});assert.equal((await x.receipt())[3],0);
  await x.page.reload();await x.d.wait('scene','title');assert.equal(await x.d.n('best'),1200);await x.focus();await x.d.press(16);await x.d.wait('seed',1);assert.equal(await x.d.n('crossed'),0);
  if(proof)await x.page.screenshot({path:join(proof,'full-record-restored.png')});
  await x.page.locator('#back').click();await x.advance(50);assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);
  await x.page.close();console.log('PASS eight consecutive full spans, exact center score, pause, route variation, persisted best record and Back; no generated audio');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
