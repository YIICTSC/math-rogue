import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {fields} from './fixtures/stack-leap-reference.mjs';
import {makeStackDriver,recommended,distance} from './fixtures/stack-leap-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'stack-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/stack-leap-relay/',proof=process.env.STACK_PROOF??'stack-proof';
const saveKey='learning-rogue:stack-leap-relay:v1';
const src=[
 "import React,{useState} from 'react';import {createRoot} from 'react-dom/client';",
 "import {StackLeapRelay} from './src/mini-games/after-school-rush/pocket/stack-leap-relay/StackLeapRelay';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.stackProof={found:0,ends:[],scores:[],audio:0};",
 "const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...a){window.stackProof.audio++;return orig.apply(this,a);};",
 "function App(){const [lang,L]=useState('JAPANESE'),[ink,I]=useState('original'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player><StackLeapRelay embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} onPlayable={()=>window.stackProof.found++} onTrialEnd={short?(v)=>window.stackProof.ends.push(v):undefined} onScore={n=>window.stackProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/stack-leap-relay/'+n,[(n==='core.wasm'&&process.env.STACK_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:fixed;top:0;left:0;z-index:5;display:flex;gap:2px}.qa-tools button{font-size:9px;padding:1px;height:15px}a{color:inherit}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});let browser;
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
try{
 browser=process.env.STACK_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-26T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));
  await page.goto(base+flags);const root=page.locator('.stack-leap-relay');
  for(let i=0;i<80&&!await root.getAttribute('data-stack-scene');i++)await page.clock.runFor(40);
  assert.ok(await root.getAttribute('data-stack-scene'));await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const probe=()=>root.evaluate((el,fields)=>Object.fromEntries(fields.map(k=>[k,Number(el.getAttribute('data-stack-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),fields);
  async function scan(before){let result=before;for(let j=0;j<5;j++){await page.clock.runFor(17);result=await probe();if(result.age!==before.age||result.phase!==before.phase||result.stage!==before.stage){assert.ok(result.age<=before.age+1||result.stage!==before.stage,'Tick advanced too far');break;}}return result;}
  async function tick(held=0,edge=0){await root.focus();const pressed=[1,2,4,8,16,32].filter(k=>(held&k)&&!(edge&k));for(const k of pressed)await page.keyboard.down(keys[k]);for(const k of [1,2,4,8,16,32].filter(k=>edge&k))await page.keyboard.press(keys[k]);const before=await probe(),s=await scan(before);for(const k of pressed)await page.keyboard.up(keys[k]);return s;}
  const d=makeStackDriver(probe,tick);return {page,root,d,tick,probe,scan,errors};
 }
 const state=p=>p.evaluate(()=>window.stackProof),attr=(root,k)=>root.getAttribute('data-stack-'+k);
 const push=async(page,root,key)=>{
  const marker=()=>root.evaluate(el=>['scene','stage','phase'].map(k=>el.getAttribute('data-stack-'+k)).join('/'));
  const before=await marker();await root.focus();await page.keyboard.press(key);
  for(let i=0;i<12;i++){await page.clock.runFor(17);if(await marker()!==before)return;}
  assert.fail('Actual menu/next input did not reach the next state: '+before);
 };
 async function capture(root,page,s){
  assert.equal(s.gate,1);assert.equal(s.passed,1);assert.ok(s.supportedJumps>=2);assert.ok(s.maxAltitude>s.isolatedMax);assert.ok(s.alive>=2);assert.ok(!s.phase);
  const data=await root.locator('canvas').evaluate(c=>c.toDataURL()),png=Buffer.from(data.split(',')[1],'base64'),thumbPath=join(proof,'yard--pocket-stack-leap-relay.webp');
  await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(thumbPath);
  const source=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true}),scaled=await sharp(thumbPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([source.info.width,source.info.height,source.info.channels],[128,64,4]);assert.deepEqual([scaled.info.width,scaled.info.height,scaled.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const si=(Math.floor(y/2)*128+Math.floor(x/2))*4,di=(y*256+x)*4;for(let k=0;k<4;k++)assert.equal(scaled.data[di+k],source.data[si+k],'actual LCD nearest-neighbor source mismatch');}
  await page.screenshot({path:join(proof,'390x844-high-leap-live.png')});
 }
 async function touch(h,k){const before=await h.probe();await h.root.locator('[data-stack-control="'+k+'"]').tap();return h.scan(before);}
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
  const h=await harness(width,height,'?short&host'),{page,root,d,tick,probe,errors}=h;
  const c=await root.locator('canvas').boundingBox();assert.ok(c&&Math.abs(c.width/c.height-2)<.035,'LCD not 2:1');assert.ok(c.x>=0&&c.y>=0&&c.x+c.width<=width+1&&c.y+c.height<=height+1);
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-stack-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'control '+k+' not visible/44px');}
  assert.equal((await probe()).stage,8);assert.equal((await state(page)).found,0);
  if(width===390){
   const initial=await root.locator('canvas').evaluate(c=>c.toDataURL());
   for(const lang of [2,1,0]){await page.locator('#lang').click();await page.clock.runFor(68);assert.equal(await root.locator('canvas').getAttribute('data-stack-lang'),String(lang));}
   const normal=await root.locator('canvas').evaluate(c=>c.toDataURL());await page.locator('#ink').click();await page.clock.runFor(68);assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),normal);assert.ok(initial.length>100);
   await page.screenshot({path:join(proof,'390x844-mono.png')});await page.locator('#ink').click();await page.clock.runFor(68);
  }
  if(width<=930){const start=await probe();let q=await touch(h,2);assert.ok(q.offset>start.offset);q=await touch(h,1);assert.equal(q.offset,start.offset);}
  await d.wait(s=>s.gate===0&&recommended(s));let s=width<=930?await touch(h,16):await d.leap();assert.equal(s.launches,4);assert.equal(s.supportedJumps,0);
  s=await d.wait(q=>q.passed===1&&q.supportCount===2);assert.equal(s.r1Support,0);assert.equal(s.r3Support,2);assert.equal(s.r1Feet,40);assert.equal(s.alive,4);assert.equal((await state(page)).found,0);
  if(width===390)await page.screenshot({path:join(proof,'390x844-real-support.png')});
  await d.wait(q=>q.gate===1&&recommended(q));s=width<=930?await touch(h,16):await d.leap();assert.equal(s.supportedJumps,2);assert.equal(s.highestOrigin,40);assert.equal((await state(page)).found,1);
  if(width===390){s=await d.wait(q=>q.maxAltitude>q.isolatedMax&&q.gateX<=q.r3X+25);await capture(root,page,s);}
  const end=await d.wait(q=>q.phase!==0);assert.equal(end.phase,1);assert.equal(end.alive,2);assert.equal(end.passed,2);assert.equal(end.maxAltitude,130);
  assert.deepEqual(await state(page),{found:1,ends:[true],scores:[240],audio:0});assert.deepEqual(errors,[]);assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),null);
  await page.clock.runFor(200);assert.deepEqual((await state(page)).ends,[true]);await page.screenshot({path:join(proof,width+'x'+height+'-short-clear.png')});console.log('short true supported clear '+width+'x'+height+' age='+end.age);await page.close();
 }
 {
  const h=await harness(844,390,'?short&host'),{page,d,probe,root,errors}=h;const idle=await d.wait(s=>s.phase!==0);assert.equal(idle.reason,1);assert.equal(idle.alive,0);assert.deepEqual(await state(page),{found:0,ends:[false],scores:[],audio:0});assert.deepEqual(errors,[]);await page.close();
 }
 {
  const h=await harness(390,844,'?short&host'),{page,d,root,probe,errors}=h;await d.first();await d.wait(q=>q.gate===1&&distance(q)<=48);await d.leap();const end=await d.wait(q=>q.phase!==0);assert.equal(end.reason,2);assert.equal(end.alive,1);assert.deepEqual(await state(page),{found:1,ends:[false],scores:[],audio:0});await page.screenshot({path:join(proof,'one-remains-loss.png')});assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,probe,errors}=await harness(390,844,'?short&host');await root.focus();await page.keyboard.down('x');const a=await probe();await page.clock.runFor(62500);let s=await probe();assert.ok(s.age>a.age+1200);assert.equal(s.ready,a.ready);assert.equal(s.preview,1);assert.equal(s.passed,0);assert.equal(s.launches,0);assert.equal((await state(page)).found,0);await page.keyboard.up('x');
  s=await d.finish();assert.equal(s.phase,1);assert.ok(s.age>1200);assert.deepEqual(await state(page),{found:1,ends:[true],scores:[240],audio:0});assert.deepEqual(errors,[]);console.log('real untimed inspect and late clear age '+s.age);await page.close();
 }
 {
  const {page,root,d,probe,errors}=await harness(568,320,'?short&host');await root.focus();await page.keyboard.down('z');await page.clock.runFor(1500);let s=await probe();assert.equal(s.launches,4);await page.keyboard.up('z');
  await page.locator('#pause').click();await page.clock.runFor(100);const stopped=await probe();await page.clock.runFor(400);assert.equal((await probe()).age,stopped.age);await page.locator('#pause').click();await page.clock.runFor(120);assert.ok((await probe()).age>stopped.age);
  await page.locator('#cut').click();await page.clock.runFor(100);assert.equal(await attr(root,'phase'),'3');const age=(await probe()).age;await page.clock.runFor(500);assert.equal((await probe()).age,age);assert.deepEqual((await state(page)).ends,[]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,probe,errors}=await harness(1280,720);
  assert.equal(await attr(root,'scene'),'title');await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');await push(page,root,'z');assert.equal(await attr(root,'scene'),'field');
  const ages=[];for(let n=0;n<8;n++){assert.equal((await probe()).stage,n);const end=await d.finish();assert.equal(end.phase,1);assert.equal(end.alive,2);ages.push(end.age);assert.equal(Number(await attr(root,'open')),Math.min(8,n+2));await push(page,root,'z');}
  assert.equal(await attr(root,'scene'),'complete');
  const record=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(record.open,8);assert.equal(record.best,240);assert.deepEqual(record.survivors,Array(8).fill(2));assert.deepEqual(record.scores,Array(8).fill(240));assert.deepEqual(record.ticks,ages);assert.deepEqual((await state(page)).scores,Array(8).fill(240));assert.equal((await state(page)).audio,0);assert.deepEqual(errors,[]);
  await page.reload();for(let i=0;i<50&&await attr(root,'scene')!=='title';i++)await page.clock.runFor(40);assert.equal(await attr(root,'open'),'8');assert.equal(await attr(root,'best'),'240');await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');assert.equal(await attr(root,'stage'),'7');await push(page,root,'z');assert.equal((await probe()).stage,7);
  console.log('full 8 true courses, persistent records and restart '+ages.join(','));await page.close();
 }
 console.log('PASS actual '+(process.env.STACK_ENGINE==='webkit'?'WebKit':'Chromium')+' all five sizes, real touch/control, linked robot body heights, actual supported high leap, natural losses, late untimed clear, hold edge, pause/cut, localized monochrome LCD, all 8 records, silence and canonical thumb RGBA.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
