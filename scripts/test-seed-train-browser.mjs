import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {steerSeed} from './fixtures/seed-train-observatory-driver.mjs';
const sub='/math-rogue/',folder='arcade/seed-train-observatory/',thumb='yard--pocket-seed-train-observatory.webp',proof=process.env.SEED_PROOF,engine=process.env.SEED_ENGINE||'chromium',saveKey='learning-rogue:seed-train-observatory:v1';
const src=[
 "import React,{useState,useRef,useLayoutEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {SeedTrainObservatory} from './src/mini-games/after-school-rush/pocket/seed-train-observatory/SeedTrainObservatory';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');window.proof={unlock:0,score:[],end:[],audio:0};",
 "for(const c of [globalThis.OscillatorNode,globalThis.AudioBufferSourceNode])if(c){const start=c.prototype.start;c.prototype.start=function(...a){window.proof.audio++;return start.apply(this,a)}}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.proof.audio++;return play.apply(this,a)};",
 "function App(){const[lang,setLang]=useState('HIRAGANA'),[color,setColor]=useState(true),[cut,stop]=useState(false),[paused,pause]=useState(false),[inside,show]=useState(true),back=useRef(null);",
 "useLayoutEffect(()=>{back.current?.focus()},[]);useLayoutEffect(()=>{if(short&&!slow){const timer=setTimeout(()=>stop(true),24000);return()=>clearTimeout(timer)}},[]);",
 "return <><aside><button id='lang' onClick={()=>setLang(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='color' onClick={()=>setColor(!color)}>INK</button><button id='pause' onClick={()=>pause(!paused)}>PAUSE</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside>",
 "<main data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 "{inside&&<SeedTrainObservatory embedded={short} palette={color?'pocket':'original'} languageMode={lang} paused={paused} hostOwnsDeadline={short&&!slow} hostTimedOut={cut} untimedTrial={short&&slow} trialVariant={q.has('variant')?1:0} onPlayable={()=>window.proof.unlock++} onTrialEnd={short?v=>window.proof.end.push(v):undefined} onScore={n=>window.proof.score.push(n)}/>}</main></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const out=await build({stdin:{contents:src,loader:'tsx',sourcefile:'seed-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const name of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])files.set(sub+folder+name,[await readFile(name==='core.wasm'&&process.env.SEED_TEMP_WASM?process.env.SEED_TEMP_WASM:'public/'+folder+name),name.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#1b2b3b;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html);}
 const a=files.get(p);if(!a){res.statusCode=404;return res.end()}res.setHeader('Content-Type',a[1]);return res.end(a[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+sub;
const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]],keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});browser=await(engine==='webkit'?webkit:chromium).launch(engine==='chromium'?{args:['--no-sandbox']}: {});
 async function open(w,h,query='',touch=false){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.seed-train-observatory'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n),get=name=>host.getAttribute('data-seed-'+name),n=async name=>Number(await get(name));
  const reach=async(pred,label)=>{for(let i=0;i<300;i++){if(await pred())return;await advance(17)}assert.fail(label)};
  await reach(async()=>!!await get('scene'),'actual cabinet visible');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const state=async()=>JSON.parse(await get('state'));
  async function layout(){
   const b=await lcd.boundingBox();assert(b&&Math.abs(b.width/b.height-2)<.025,'2:1');assert(b.x>=0&&b.y>=0&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible LCD');
   for(const bit of [1,2,4,8,16,32]){const q=host.locator('[data-seed-control="'+bit+'"]'),z=await q.boundingBox();assert(z&&z.width>=43.9&&z.height>=43.9,'44px '+bit+' '+JSON.stringify(z));assert(z.x>=0&&z.y>=0&&z.x+z.width<=w+1&&z.y+z.height<=h+1,'visible '+bit);
    assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-seed-control]')?.getAttribute('data-seed-control'),{x:z.x+z.width/2,y:z.y+z.height/2}),String(bit));}
   return b;
  }
  await layout();const focus=()=>host.evaluate(el=>el.focus()),receipt=()=>page.evaluate(()=>window.proof);
  const point=async bit=>{const b=await host.locator('[data-seed-control="'+bit+'"]').boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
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
  async function play(){
   for(let i=0;i<1600;i++){const a=await state();if(a[0]){await set(0);return a;}
    await exactStep(steerSeed(k=>a[k]),a[11]);
   }assert.fail('native real wave did not clear');
  }
  return {page,host,lcd,get,n,state,advance,reach,layout,focus,receipt,point,set,press,exactStep,play,errors};
 }
 // Canonical thumbnail is the actual LCD when middle segment 2 disappears,
 // its successor becomes a new head and a real pot occupies the exact cell.
 {
  const x=await open(844,390,'?short&jikkuri');await x.focus();
  const {instance}=await WebAssembly.instantiate(files.get(sub+folder+'core.wasm')[0],{}),c=instance.exports,n=k=>c.seed_get(k);
  c.seed_begin(1,0);const initial=await x.n('clock');for(let i=0;i<initial;i++)c.seed_tick(0,0);
  async function both(k){const before=n(11);await x.exactStep(k,before);c.seed_tick(k,0);assert.deepEqual(await x.state(),Array.from({length:199},(_,i)=>n(i)),'actual frame exact '+n(11));}
  await both(16);for(let i=0;i<12;i++)await both(i===0?16:0);
  const a=await x.state();assert.equal(a[6],1);assert.equal(a[12],1);assert.equal(a[13],2);assert.equal(a[30+2*5],0);assert.equal(a[30+3*5+3],-1);assert.equal(a[100+2*14+12],1);assert.equal(a[21],3);
  const live=await sharp(Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,thumb),live);await x.page.screenshot({path:join(proof,'actual-middle-harvest-split.png')});}
  if(engine==='chromium'){const old=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e});if(old)assert.deepEqual(old,live,'canonical genuine LCD');else console.log('SEED_WEBP_BASE64='+live.toString('base64'));}
  await x.set(0);await x.page.locator('#pause').evaluate(b=>b.click());await x.advance(30);
  for(const lang of ['en','ja','kana']){await x.page.locator('#lang').evaluate(b=>b.click());await x.reach(async()=>await x.get('language')===lang,'language');assert.equal(await x.n('splits'),1);assert.equal(await x.n('collected'),1);}
  await x.page.locator('#color').evaluate(b=>b.click());await x.reach(async()=>await x.get('palette')==='original','palette');assert.match(await x.host.locator('figcaption').textContent(),/たね/);await x.page.close();
  console.log('PASS actual middle recovery, pot and independent head, exact 199 fields, gameplay frame, three languages and mono');
 }
 for(const [w,h] of sizes){
  const x=await open(w,h,'?short&jikkuri',w<930);await x.focus();const before=await x.layout();
  if(w===390){await x.advance(45500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(30);assert.equal(await x.n('started'),0);assert.equal(await x.n('status'),0);assert(await x.n('clock')>2700);await x.focus();}
  if(w<930&&engine==='webkit'){
   const a=await x.point(16);await x.page.touchscreen.tap(a.x,a.y);await x.reach(async()=>await x.n('started')===1,'real touch launch');
   const u=await x.point(4),row=await x.n('player');await x.page.touchscreen.tap(u.x,u.y);await x.reach(async()=>await x.n('player')<row,'real touch move');
   await x.page.touchscreen.tap(a.x,a.y);await x.reach(async()=>await x.n('shots')>0,'actual light touch');await x.focus();
  }
  await x.play();assert.equal(await x.n('status'),1,'true collection '+JSON.stringify((await x.state()).slice(0,30)));assert.equal(await x.n('collected'),4);assert.equal(await x.n('remaining'),0);assert(await x.n('splits')>=1);
  const r=await x.receipt();assert.equal(r.unlock,1);assert.deepEqual(r.end,[true]);assert.equal(r.score.length,1);assert(r.score[0]>=400);assert.equal(r.audio,0);
  assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),saveKey),null);const after=await x.layout();assert(Math.abs(before.y-after.y)<2,'LCD stable');assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS',engine,w+'x'+h,w===390?'45s+ ready then actual win':'actual seed wave complete, visible 44px controls');
 }
 {
  const x=await open(844,390,'?short&jikkuri');await x.focus();await x.exactStep(16,await x.n('clock'));
  for(let i=0;i<12;i++)await x.exactStep(i===0?16:0,await x.n('clock'));
  assert.equal(await x.n('collected'),1);assert.equal(await x.n('splits'),1);await x.set(0);await x.advance(14500);
  await x.reach(async()=>await x.n('status')===2,'partially collected wave loses by arrival');assert.equal(await x.n('reason'),1);assert.equal(await x.n('collected'),1);assert.equal(await x.n('remaining'),3);assert.equal(await x.n('lives'),0);assert.equal(await x.n('penalties'),3);assert.deepEqual((await x.receipt()).end,[false]);await x.page.close();
  const y=await open(390,844,'?short');await y.advance(24400);await y.reach(async()=>await y.n('status')===2,'host cutoff');assert.equal(await y.n('reason'),2);assert.deepEqual((await y.receipt()).end,[]);await y.page.close();
  const b=await open(844,390,'?short&variant&jikkuri');await b.focus();await b.play();assert.equal(await b.n('status'),1);assert.equal(await b.n('collected'),5);assert.equal(await b.n('stage'),1);await b.page.close();
  console.log('PASS true loss after a real split, external cutoff, second short wave of five seeds');
 }
 for(const [w,h] of sizes){const x=await open(w,h);await x.focus();await x.press(16);await x.reach(async()=>await x.get('scene')==='field','full title A');await x.layout();assert.equal(await x.n('target'),5);assert.deepEqual(x.errors,[]);await x.page.close();}
 {
  const x=await open(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();
  await x.press(2);assert.equal(await x.n('selected'),1);await x.press(16);assert.equal(await x.get('scene'),'menu');await x.press(1);await x.press(16);await x.reach(async()=>await x.get('scene')==='field','first wave');
  await x.exactStep(16,await x.n('clock'));await x.set(0);await x.press(64);await x.reach(async()=>await x.n('pause')===1,'pause');const clock=await x.n('clock');await x.advance(900);assert.equal(await x.n('clock'),clock);await x.press(16);await x.reach(async()=>await x.n('pause')===0,'resume');
  await x.play();assert.equal(await x.n('status'),1);assert.equal(await x.n('collected'),5);const rec=await x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(rec.open,2);assert(rec.best[0]>=500);assert.equal((await x.receipt()).audio,0);
  await x.page.reload();await x.reach(async()=>await x.get('scene')==='menu','reloaded menu');assert.equal(await x.n('open'),2);assert.equal(await x.n('best'),rec.best[0]);await x.focus();await x.press(2);await x.press(16);await x.reach(async()=>await x.n('stage')===1,'second wave open');await x.layout();
  if(proof)await x.page.screenshot({path:join(proof,'full-record-restored.png')});
  await x.page.locator('#back').click();await x.advance(40);assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS full 5-seed wave clear, real pause/resume, wave unlock and stored record, shared Back and silence');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
