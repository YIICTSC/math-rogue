import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {steer,dataFields} from './fixtures/bounce-gravity-rush-driver.mjs';
const sub='/math-rogue/',root='arcade/bounce-gravity-observatory/',thumb='yard--pocket-bounce-gravity-observatory.webp',proof=process.env.BOUNCE_PROOF,engine=process.env.BOUNCE_ENGINE||'chromium';
const saveKey='learning-rogue:bounce-gravity-observatory:v1';
const src=[
 "import React,{useState,useRef,useLayoutEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {BounceGravityObservatory} from './src/mini-games/after-school-rush/pocket/bounce-gravity-observatory/BounceGravityObservatory';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');window.proof={unlock:0,score:[],end:[],audio:0};",
 "for(const c of [globalThis.OscillatorNode,globalThis.AudioBufferSourceNode])if(c){const start=c.prototype.start;c.prototype.start=function(...a){window.proof.audio++;return start.apply(this,a)}}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.proof.audio++;return play.apply(this,a)};",
 "function App(){const[lang,setLang]=useState('HIRAGANA'),[color,setColor]=useState(true),[cut,stop]=useState(false),[paused,pause]=useState(false),[inside,show]=useState(true),back=useRef(null);",
 "useLayoutEffect(()=>{back.current?.focus()},[]);useLayoutEffect(()=>{if(short&&!slow){const t=setTimeout(()=>stop(true),24000);return()=>clearTimeout(t)}},[]);",
 "return <><aside><button id='lang' onClick={()=>setLang(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='color' onClick={()=>setColor(!color)}>INK</button><button id='pause' onClick={()=>pause(!paused)}>PAUSE</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside>",
 "<main data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 "{inside&&<BounceGravityObservatory embedded={short} palette={color?'pocket':'original'} languageMode={lang} paused={paused} hostOwnsDeadline={short&&!slow} hostTimedOut={cut} untimedTrial={short&&slow} trialVariant={q.has('variant')?1:0} onPlayable={()=>window.proof.unlock++} onTrialEnd={short?v=>window.proof.end.push(v):undefined} onScore={n=>window.proof.score.push(n)}/>}</main></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const out=await build({stdin:{contents:src,loader:'tsx',sourcefile:'bounce-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const f=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const name of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])f.set(sub+root+name,[await readFile(name==='core.wasm'&&process.env.BOUNCE_TEMP_WASM?process.env.BOUNCE_TEMP_WASM:'public/'+root+name),name.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#19283a;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html)}
 const a=f.get(p);if(!a){res.statusCode=404;return res.end()}res.setHeader('Content-Type',a[1]);return res.end(a[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+sub;
const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]],keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});browser=await(engine==='webkit'?webkit:chromium).launch(engine==='chromium'?{args:['--no-sandbox']}: {});
 async function open(w,h,query='',touch=false){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.bounce-gravity-observatory'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n);
  const reach=async(pred,label)=>{for(let i=0;i<280;i++){if(await pred())return;await advance(17)}assert.fail(label)};
  await reach(async()=>!!await host.getAttribute('data-bounce-scene'),'actual cabinet visible');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const get=async name=>await host.getAttribute('data-bounce-'+name);
  const n=async name=>Number(await get(name));
  const state=()=>host.evaluate((node,fields)=>fields.map(k=>Number(node.getAttribute('data-bounce-'+k))),dataFields);
  async function layout(){
   const b=await lcd.boundingBox();assert(b&&Math.abs(b.width/b.height-2)<.025,'2:1 LCD');assert(b.x>=0&&b.y>=0&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'LCD viewport '+JSON.stringify(b));
   for(const bit of [1,2,4,8,16,32]){
    const target=host.locator('[data-bounce-control="'+bit+'"]'),box=await target.boundingBox();
    assert(box&&box.width>=43.9&&box.height>=43.9,'44px '+bit+' '+JSON.stringify(box));assert(box.x>=0&&box.y>=0&&box.x+box.width<=w+1&&box.y+box.height<=h+1,'visible '+bit);
    assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-bounce-control]')?.getAttribute('data-bounce-control'),{x:box.x+box.width/2,y:box.y+box.height/2}),String(bit));
   }return b;
  }
  await layout();
  const focus=()=>host.evaluate(el=>el.focus()),receipt=()=>page.evaluate(()=>window.proof);
  const point=async bit=>{const b=await host.locator('[data-bounce-control="'+bit+'"]').boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
  const cdp=touch&&mobile&&engine==='chromium'?await page.context().newCDPSession(page):null;
  const pts={};if(cdp)for(const bit of [1,2,4,8,16,32])pts[bit]={...await point(bit),id:bit};
  let held=0;
  async function set(mask){
   if(held===mask)return;
   if(cdp){
    if(held)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const ps=[1,2,4,8,16,32].filter(bit=>mask&bit).map(bit=>pts[bit]);
    if(ps.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:ps});
   }else {
    for(const bit of [1,2,4,8,16,32,64])if((held&bit)&&!(mask&bit))await page.keyboard.up(keys[bit]);
    for(const bit of [1,2,4,8,16,32,64])if(!(held&bit)&&(mask&bit))await page.keyboard.down(keys[bit]);
   }held=mask;
  }
  async function press(k){await set(k);await advance(17);await set(0);await advance(17)}
  async function exactStep(k,before){
   await set(k);await advance(16);
   for(let i=0;i<24&&await n('age')===before;i++)await advance(1);
   const after=await n('age');assert(after===before+1||await n('status')!==0,'one physics tick '+before+'→'+after);
  }
  async function play(heat=false,until=null){
   let prev=0;
   for(let i=0;i<1400;i++){
    const a=await state(),v=k=>a[k];
    if(v(0)||until!==null&&v(12)>=until){await set(0);return a;}
    const target=heat?v(v(5)>0?25:26):v(21+v(3)),mask=steer(v,target,heat?1e9:prev);prev=v(17);
    await set(mask);await advance(17);
   }assert.fail('real route did not finish');
  }
  return {page,host,lcd,advance,reach,focus,receipt,layout,point,get,n,state,set,press,exactStep,play,errors};
 }
 // Capture the actual native gameplay frame, not an authored approximation.
 {
  const x=await open(844,390,'?short&jikkuri');await x.focus();
  const {instance}=await WebAssembly.instantiate(f.get(sub+root+'core.wasm')[0],{}),c=instance.exports;
  c.bounce_begin(1,0);const n=k=>c.bounce_get(k);let prev=0;
  for(let i=0;i<32;i++){
   const mask=steer(n,n(21+n(3)),prev);prev=n(17);await x.exactStep(mask,i);c.bounce_tick(mask,0);
   assert.deepEqual(await x.state(),Array.from({length:37},(_,k)=>n(k)),'real cabinet equals exact native core frame '+i);
  }
  await x.set(0);assert.equal(await x.n('phase'),1);assert.equal(await x.n('gravity'),-1);
  const live=await sharp(Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,thumb),live);await x.page.screenshot({path:join(proof,'actual-gravity-reversal.png')})}
  if(engine==='chromium'){
   const packaged=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e});
   if(packaged)assert.deepEqual(live,packaged,'authentic canonical game frame');else console.log('BOUNCE_WEBP_BASE64='+live.toString('base64'));
  }
  // Language and palette switches must not restart the ongoing native route.
  const phase=await x.n('phase');
  for(const lang of ['en','ja','kana']){await x.page.locator('#lang').evaluate(b=>b.click());await x.reach(async()=>await x.get('language')===lang,'language');assert.equal(await x.n('phase'),phase)}
  await x.page.locator('#color').evaluate(b=>b.click());await x.reach(async()=>await x.get('palette')==='original','palette');
  assert.match(await x.host.locator('figcaption').textContent(),/しるし/);
  await x.focus();await x.play();assert.equal(await x.n('status'),1);assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS canonical true gravity reversal, real LCD pixel capture, EN/JA/kana plus monochrome and no reset');
 }
 for(const [w,h] of sizes){
  const x=await open(w,h,'?short&jikkuri',w<930);await x.focus();const before=await x.layout();
  if(w===390){await x.advance(45500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(30);assert.equal(await x.n('status'),0);await x.focus();}
  // WebKit runs real touch tap on mobile viewport, then held keyboard steering;
  // Chromium uses actual multi-pointer down/hold/release throughout.
  if(w<930&&engine==='webkit'){const p=await x.point(2);const old=await x.n('x'),age=await x.n('age');await x.page.touchscreen.tap(p.x,p.y);await x.reach(async()=>await x.n('age')>age,'physical WebKit tap advances native tick');assert(await x.n('x')>old||await x.n('vx')>0,'physical WebKit tap must affect actual sphere '+JSON.stringify(await x.state()));await x.focus();}
  await x.play();assert.equal(await x.n('status'),1);assert.equal(await x.n('phase'),3);
  const receipt=await x.receipt();assert.equal(receipt.unlock,1);assert.deepEqual(receipt.end,[true]);assert.equal(receipt.score.length,1);assert.equal(receipt.audio,0);
  assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),saveKey),null,'short mode no full save');
  const after=await x.layout();assert(Math.abs(before.y-after.y)<2,'LCD stable '+w+' '+JSON.stringify([before,after]));assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS',engine,w+'x'+h,w===390?'after 45s unlimited win':'real short clear plus 2:1/44px');
 }
 {
  const x=await open(844,390,'?short&jikkuri',true);await x.focus();await x.play(true);assert.equal(await x.n('status'),2);assert.equal(await x.n('lives'),0);assert.equal(await x.n('reason'),1);assert.deepEqual((await x.receipt()).end,[false]);await x.page.close();
  const y=await open(390,844,'?short',true);await y.advance(24500);await y.reach(async()=>await y.n('status')===2,'host cutoff');assert.equal(await y.n('reason'),2);assert.deepEqual((await y.receipt()).end,[],'host owns cutoff notification');await y.page.close();
  const z=await open(844,390,'?short&variant&jikkuri');await z.focus();await z.play();assert.equal(await z.n('status'),1);assert.equal(await z.n('stage'),1);await z.page.close();
  console.log('PASS actual heat-band game-over, external cutoff, second native short layout');
 }
 for(const [w,h] of sizes){
  const x=await open(w,h);await x.focus();await x.press(16);await x.reach(async()=>await x.get('scene')==='board','full title A');await x.layout();assert.equal(await x.n('targetcount'),4);assert.deepEqual(x.errors,[]);await x.page.close();
 }
 {
  const x=await open(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();
  await x.press(2);assert.equal(await x.n('selected'),1);await x.press(16);assert.equal(await x.get('scene'),'menu','locked route cannot launch');await x.press(1);
  await x.press(16);await x.reach(async()=>await x.get('scene')==='board','full title A');await x.press(64);await x.reach(async()=>await x.n('pause')===1,'pause');const age=await x.n('age');await x.advance(950);assert.equal(await x.n('age'),age);
  await x.press(16);await x.reach(async()=>await x.n('pause')===0,'resume');await x.play();assert.equal(await x.n('status'),1);assert.equal(await x.n('phase'),4);
  const saved=await x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(saved.open,2);assert(saved.best[0]>=500);assert.equal((await x.receipt()).audio,0);await x.page.reload();
  await x.reach(async()=>await x.get('scene')==='menu','returned menu');assert.equal(await x.n('open'),2);assert.equal(await x.n('best'),saved.best[0]);await x.focus();await x.press(2);await x.press(16);await x.reach(async()=>await x.n('stage')===1,'next route available');await x.layout();
  if(proof)await x.page.screenshot({path:join(proof,'full-record-restored.png')});
  await x.page.locator('#back').click();await x.advance(40);assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);
  await x.page.close();console.log('PASS full actual route win, locked route, pause/resume, persistent record/stage2, Back/no audio');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
