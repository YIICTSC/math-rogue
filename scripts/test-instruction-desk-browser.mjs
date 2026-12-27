import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {fields,DeskReference} from './fixtures/instruction-desk-reference.mjs';
import {makeDeskDriver,controls,choice,history,page as outputPage} from './fixtures/instruction-desk-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'instruction-desk-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/instruction-sorting-desk/',proof=process.env.DESK_PROOF??'instruction-desk-proof';
const saveKey='learning-rogue:instruction-sorting-desk:v1';
function oracle(before,after,held,edge,elapsed=1){
 const r=new DeskReference();r.restore(before);
 for(let n=0;n<elapsed;n++)r.tick(n?0:held,n?0:edge);
 assert.deepEqual(fields.map(k=>after[k]),r.values(),'actual UI transaction agrees with independent FIFO/physical page model, age '+before.age+' action '+edge+' elapsed '+elapsed);
}
const src=[
 "import React,{useState} from 'react';import {createRoot} from 'react-dom/client';",
 "import {InstructionSortingDesk} from './src/mini-games/after-school-rush/pocket/instruction-sorting-desk/InstructionSortingDesk';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.deskProof={found:0,ends:[],scores:[],audio:0};",
 "const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...a){window.deskProof.audio++;return orig.apply(this,a);};",
 "function App(){const [lang,L]=useState('JAPANESE'),[ink,I]=useState('original'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player><InstructionSortingDesk embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} onPlayable={()=>window.deskProof.found++} onTrialEnd={short?(v)=>window.deskProof.ends.push(v):undefined} onScore={n=>window.deskProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/instruction-sorting-desk/'+n,[(n==='core.wasm'&&process.env.DESK_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:fixed;top:0;left:0;z-index:5;display:flex;gap:2px}.qa-tools button{font-size:9px;padding:1px;height:15px}a{color:inherit}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});let browser;
try{
 browser=process.env.DESK_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-26T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));
  await page.goto(base+flags);const root=page.locator('.instruction-sorting-desk');
  for(let i=0;i<80&&!await root.getAttribute('data-desk-scene');i++)await page.clock.runFor(40);
  assert.ok(await root.getAttribute('data-desk-scene'));await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const probe=()=>root.evaluate((el,fields)=>Object.fromEntries(fields.map(k=>[k,Number(el.getAttribute('data-desk-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),fields);
  async function scan(before){for(let j=0;j<9;j++){await page.clock.runFor(17);const s=await probe();if(s.age!==before.age||s.phase!==before.phase){assert.equal(s.age,before.age+1,'exact one native transaction tick');return s;}}throw Error('No physical tick at '+before.age);}
  async function tick(held=0,edge=0){await root.focus();const before=await probe(),keys=[1,2,4,8,16,32].filter(k=>held&k);for(const k of keys)await page.keyboard.down(controls[k]);for(const k of [1,2,4,8,16,32].filter(k=>(edge&k)&&!(held&k)))await page.keyboard.press(controls[k]);const s=await scan(before);oracle(before,s,held|edge,held|edge);for(const k of keys)await page.keyboard.up(controls[k]);return s;}
  async function advanceFrames(n){const before=await probe();await page.clock.runFor(n*50);let s=await probe();if(!s.phase&&s.age===before.age){await page.clock.runFor(17);s=await probe();}
   const delta=s.age-before.age;assert(delta>=0&&delta<=n+1);oracle(before,s,0,0,delta);return s;}
  const d=makeDeskDriver(probe,tick,advanceFrames);return {page,root,d,tick,probe,scan,advanceFrames,errors};
 }
 const state=p=>p.evaluate(()=>window.deskProof),attr=(root,k)=>root.getAttribute('data-desk-'+k);
 const push=async(page,root,key)=>{
  const marker=()=>root.evaluate(el=>['scene','stage','phase'].map(k=>el.getAttribute('data-desk-'+k)).join('/'));const before=await marker();await root.focus();await page.keyboard.press(key);
  for(let i=0;i<12;i++){await page.clock.runFor(17);if(await marker()!==before)return;}assert.fail('Actual menu/next input did not transition '+before);
 };
 async function touch(h,k){const before=await h.probe();await h.root.locator('[data-desk-control="'+k+'"]').tap();const s=await h.scan(before);oracle(before,s,k,k);return s;}
 function clearAssertions(s){assert.equal(s.phase,1);assert.equal(s.completed,2);assert.equal(s.correct,s.count*2);assert.equal(s.wrong,0);assert.equal(s.missed,0);assert.equal(s.valid0,s.count/2);assert.equal(s.valid1,s.count/2);assert.equal(s.score,20*s.seals+30*s.integrity+10*(s.valid0+s.valid1));
  for(let id=0;id<s.count;id++){const indexes=[0,1].map(t=>Array.from({length:s.count},(_,i)=>i).find(i=>history(s,t,i,'Id')===id));assert(indexes.every(i=>i!==undefined));assert.notEqual(history(s,0,indexes[0],'Compatible'),history(s,1,indexes[1],'Compatible'),'same real module flips compatibility under opposing goal');assert.notEqual(history(s,0,indexes[0],'Mark'),history(s,1,indexes[1],'Mark'));}
 }
 async function capture(root,page,s){
  assert.equal(s.stage,8);assert.equal(s.phase,0);assert.equal(s.state,0);assert.equal(s.slot,3);assert.equal(s.loads,2);assert.equal(s.valid0,1);assert.equal(s.mark,0);assert.equal(s.goal,1);assert.equal(s.age,128);assert.equal(outputPage(s,0,0,'Id'),0);assert.equal(outputPage(s,0,0,'Valid'),1);
  const data=await root.locator('canvas').evaluate(c=>c.toDataURL()),png=Buffer.from(data.split(',')[1],'base64'),thumbPath=join(proof,'lab--pocket-instruction-sorting-desk.webp');
  await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(thumbPath);
  const source=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true}),scaled=await sharp(thumbPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([source.info.width,source.info.height,source.info.channels],[128,64,4]);assert.deepEqual([scaled.info.width,scaled.info.height,scaled.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const si=(Math.floor(y/2)*128+Math.floor(x/2))*4,di=(y*256+x)*4;for(let k=0;k<4;k++)assert.equal(scaled.data[di+k],source.data[si+k],'actual LCD nearest-neighbor source mismatch');}
  await page.screenshot({path:join(proof,'390x844-actual-fifo-output.png')});
 }
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
  const h=await harness(width,height,'?short&host'),{page,root,d,tick,probe,errors}=h;
  const c=await root.locator('canvas').boundingBox();assert.ok(c&&Math.abs(c.width/c.height-2)<.035,'LCD not 2:1');assert.ok(c.x>=0&&c.y>=0&&c.x+c.width<=width+1&&c.y+c.height<=height+1);
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-desk-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'control '+k+' not visible/44px');}
  assert.equal((await probe()).stage,8);assert.equal((await state(page)).found,0);
  if(width===390){
   for(const lang of [2,1,0]){const before=await root.locator('canvas').evaluate(c=>c.toDataURL());await page.locator('#lang').click();await page.clock.runFor(68);assert.equal(await root.locator('canvas').getAttribute('data-desk-lang'),String(lang));assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),before);if(lang!==0)await page.screenshot({path:join(proof,'390x844-lcd-language-'+lang+'.png')});}
   const normal=await root.locator('canvas').evaluate(c=>c.toDataURL());await page.locator('#ink').click();await page.clock.runFor(68);assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),normal);
   await page.screenshot({path:join(proof,'390x844-mono.png')});await page.locator('#ink').click();await page.clock.runFor(68);
  }
  if(width<=930){
   let s=await probe();assert.equal(s.slot,0);assert.equal(choice(s),4);
   s=await touch(h,4);assert.equal(s.mark,1);assert.equal(s.markedSlot,0);assert.equal(s.accepted,1);assert.equal(s.loads,0);assert.equal(s.pageCount,0);
   s=await d.sortOne();assert.equal(s.lastResult,1);assert.equal(s.valid,1);assert.equal(outputPage(s,0,0,'Id'),0);
   s=await d.wait(q=>q.state===0);assert.equal(s.slot,1);assert.equal(choice(s),8);
   s=await touch(h,8);assert.equal(s.mark,-1);assert.equal(s.accepted,2);s=await d.sortOne();assert.equal(s.lastResult,2);assert.equal(s.valid,1);assert.equal(s.pageCount,1);
  }
  const end=await d.finish();clearAssertions(end);assert.equal(end.score,530);assert.deepEqual(await state(page),{found:1,ends:[true],scores:[530],audio:0});assert.deepEqual(errors,[]);assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),null);
  await page.clock.runFor(200);assert.deepEqual((await state(page)).ends,[true]);await page.screenshot({path:join(proof,width+'x'+height+'-short-clear.png')});console.log('short true two FIFO reports '+width+'x'+height+' age='+end.age);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(390,844,'?short&host');await d.sortOne();await d.sortOne();const s=await d.wait(q=>q.state===0);
  await capture(root,page,s);const end=await d.finish();clearAssertions(end);assert.equal(end.age,481);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const h=await harness(390,844,'?short&host'),{page,root,d,probe,advanceFrames,errors}=h;let s=await probe(),left=s.remaining;
  s=await touch(h,32);assert.equal(s.preview,1);assert.equal(s.remaining,left-1);assert.equal(s.accepted,0);assert.equal((await state(page)).found,0);
  s=await d.waitLoad(1);assert.equal(s.autoLoads,1);assert.equal(s.missed,1);assert.equal(s.seals,3);assert.equal(s.integrity,3);assert.equal(s.wrong,0);assert.equal(outputPage(s,0,0,'Kind'),2);assert.equal(outputPage(s,0,0,'Id'),0);assert.equal(s.preview,1);
  await page.screenshot({path:join(proof,'real-unmarked-auto-page.png')});
  while(!s.phase){s=await advanceFrames(Math.max(1,s.remaining));}
  assert.equal(s.reason,2);assert.equal(s.missed,4);assert.equal(s.accepted,0);assert.equal(s.integrity,3);assert.equal(s.seals,0);assert.equal(s.overflow,1);assert.deepEqual(await state(page),{found:0,ends:[false],scores:[],audio:0});assert.deepEqual(errors,[]);await page.close();
 }
 {
  const h=await harness(390,844,'?short&host'),{page,root,d,probe,errors}=h;
  let s=await touch(h,8);assert.equal(s.mark,-1);assert.equal(s.accepted,1);s=await d.waitLoad(1);
  assert.equal(s.lastResult,5);assert.equal(s.wrong,1);assert.equal(s.integrity,2);assert.equal(s.seals,4);assert.equal(s.missed,0);assert.equal(outputPage(s,0,0,'Kind'),4);assert.equal(outputPage(s,0,0,'A'),0);assert.equal(outputPage(s,0,0,'B'),0);
  s=await d.wait(q=>q.state===0);s=await touch(h,4);s=await d.waitLoad(2);assert.equal(s.lastResult,4);assert.equal(s.integrity,1);assert.equal(outputPage(s,0,1,'Kind'),3);assert(outputPage(s,0,1,'A')>outputPage(s,0,1,'B'));
  await page.screenshot({path:join(proof,'real-corrupt-page-output.png')});
  await d.wait(q=>q.state===0);await touch(h,4);s=await d.waitLoad(3);
  assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.integrity,0);assert.equal(s.wrong,3);assert.equal(s.missed,0);assert.equal(s.score,0);assert.deepEqual(await state(page),{found:1,ends:[false],scores:[],audio:0});assert.deepEqual(errors,[]);await page.close();
 }
 {
  const h=await harness(844,390,'?short&host'),{page,d,probe,errors}=h;let s=await touch(h,4);
  assert.equal(s.markedSlot,0);s=await touch(h,8);s=await touch(h,4);assert.equal(s.accepted,1);assert.equal(s.duplicate,2);assert.equal(s.mark,1);assert.equal(s.seals,4);assert.equal(s.loads,0);
  s=await d.waitLoad(1);assert.equal(s.correct,1);assert.equal(s.seals,6);assert.equal(s.state,1);s=await touch(h,4);assert.equal(s.late,1);assert.equal(s.accepted,1);assert.equal(history(s,0,0,'Mark'),1);
  s=await d.wait(q=>q.state===0);assert.equal(s.slot,1);assert.equal(s.mark,0);assert.equal(s.accepted,1);assert.equal(history(s,0,0,'Result'),1);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,probe,advanceFrames,errors}=await harness(568,320,'?short&host');await root.focus();await page.keyboard.down('ArrowUp');await page.clock.runFor(3600);await page.keyboard.up('ArrowUp');const s=await probe();assert.equal(s.accepted,1);assert.equal(s.correct,1);assert.equal(s.loads,1);assert.equal(s.slot,1);assert.equal(s.mark,0);assert.equal(s.duplicate,0);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,probe,advanceFrames,errors}=await harness(390,844,'?short&host');let s=await probe();while(s.loads<3){s=await advanceFrames(Math.max(1,s.remaining));}
  assert.equal(s.pageCount,3);assert.equal(outputPage(s,0,2,'Id'),3);s=await d.wait(q=>q.state===0);assert.equal(s.slot,2);await d.mark(8);s=await d.waitLoad(4);
  assert.equal(s.phase,2);assert.equal(s.overflow,1);assert.equal(s.wrong,1);assert.equal(s.integrity,2);assert.equal(outputPage(s,0,2,'Id'),2);assert.equal(outputPage(s,0,2,'Kind'),4);assert.equal(s.valid,1);assert.deepEqual(await state(page),{found:1,ends:[false],scores:[],audio:0});assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,probe,advanceFrames,errors}=await harness(390,844,'?short&host');const a=await d.tray();assert.equal(a.completed,1);assert.equal(a.state,2);assert.equal(a.age,240);assert.equal(a.valid0,2);assert.equal(a.seals,12);
  await page.screenshot({path:join(proof,'390x844-next-goal-ready.png')});const p0=fields.filter(k=>k.startsWith('p0_')).map(k=>a[k]);await page.clock.runFor(62500);let s=await probe();assert.ok(s.age>a.age+1200);assert.equal(s.state,2);assert.equal(s.loads,a.loads);assert.equal(s.seals,a.seals);assert.deepEqual(fields.filter(k=>k.startsWith('p0_')).map(k=>s[k]),p0);assert.equal(s.phase,0);
  s=await d.finish();clearAssertions(s);assert(s.age>1200);assert.deepEqual(await state(page),{found:1,ends:[true],scores:[530],audio:0});assert.deepEqual(errors,[]);console.log('real late Jikkuri after first completed tray age '+s.age);await page.close();
 }
 {
  const {page,root,d,probe,errors}=await harness(568,320,'?short&host');await d.mark(4);
  await page.locator('#pause').click();await page.clock.runFor(100);const stopped=await probe();await page.clock.runFor(400);assert.equal((await probe()).age,stopped.age);assert.equal((await probe()).remaining,stopped.remaining);await page.locator('#pause').click();await page.clock.runFor(120);assert.ok((await probe()).age>stopped.age);
  await page.locator('#cut').click();await page.clock.runFor(100);assert.equal(await attr(root,'phase'),'3');const age=(await probe()).age;await page.clock.runFor(500);assert.equal((await probe()).age,age);assert.deepEqual((await state(page)).ends,[]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,probe,errors}=await harness(1280,720);assert.equal(await attr(root,'scene'),'title');await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');await push(page,root,'z');assert.equal(await attr(root,'scene'),'field');
  const ages=[],scores=[],reports=[];for(let n=0;n<8;n++){assert.equal((await probe()).stage,n);const end=await d.finish();clearAssertions(end);ages.push(end.age);scores.push(end.score);
   reports.push({seals:end.seals,integrity:end.integrity,valid:[end.valid0,end.valid1],pages:[0,1].map(t=>Array.from({length:4},(_,i)=>['Id','A','B','Valid','Kind'].map(k=>outputPage(end,t,i,k))).filter(p=>p[0]>=0))});
   assert.equal(Number(await attr(root,'open')),Math.min(8,n+2));await push(page,root,'z');}
  assert.equal(await attr(root,'scene'),'complete');const record=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
  assert.equal(record.open,8);assert.equal(record.best,710);assert.deepEqual(record.ticks,ages);assert.deepEqual(record.scores,scores);assert.deepEqual(record.reports,reports);assert.deepEqual((await state(page)).scores,scores);assert.equal((await state(page)).audio,0);assert.deepEqual(errors,[]);
  await page.reload();for(let i=0;i<50&&await attr(root,'scene')!=='title';i++)await page.clock.runFor(40);assert.equal(await attr(root,'open'),'8');assert.equal(await attr(root,'best'),'710');assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey),record);await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');assert.equal(await attr(root,'stage'),'7');await push(page,root,'z');assert.equal((await probe()).stage,7);
  console.log('full 8 actual reports and page buffers saved and reopened '+ages.join(',')+' scores '+scores.join(','));await page.close();
 }
 console.log('PASS actual '+(process.env.DESK_ENGINE==='webkit'?'WebKit':'Chromium')+' five sizes, real touch Up/Down, FIFO actual loader and both tray output, independent 187-field browser oracle, real omissions/real integrity corruption/jam, duplicate/late/hold/preview no false qualification, goal flip, late untimed, pause/cut, localized mono/colour LCD, all 8 reports and save/reload, silence, actual canonical RGBA.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
