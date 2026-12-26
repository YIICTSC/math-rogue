import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {fields,choose,route,bots,tokens,distance,makeSurveyDriver} from './fixtures/star-assembly-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'survey-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/star-assembly-survey/',proof=process.env.SURVEY_PROOF??'survey-proof';
const saveKey='learning-rogue:star-assembly-survey:v1';
const src=[
 "import React,{useState,useEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {StarAssemblySurvey} from './src/mini-games/after-school-rush/pocket/star-assembly-survey/StarAssemblySurvey';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.surveyProof={found:0,ends:[],scores:[],audio:0};",
 "const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...a){window.surveyProof.audio++;return orig.apply(this,a);};",
 "function App(){const [lang,L]=useState('JAPANESE'),[ink,I]=useState('original'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player><StarAssemblySurvey embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} onPlayable={()=>window.surveyProof.found++} onTrialEnd={short?(v)=>window.surveyProof.ends.push(v):undefined} onScore={n=>window.surveyProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/star-assembly-survey/'+n,[(n==='core.wasm'&&process.env.SURVEY_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:fixed;top:0;left:0;z-index:5;display:flex;gap:2px}.qa-tools button{font-size:9px;padding:1px;height:15px}a{color:inherit}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});let browser;
try{
 browser=process.env.SURVEY_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));
  await page.goto(base+flags);const root=page.locator('.star-assembly-survey');
  for(let i=0;i<60&&!await root.getAttribute('data-survey-scene');i++)await page.clock.runFor(40);
  assert.ok(await root.getAttribute('data-survey-scene'));await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const probe=()=>root.evaluate((el,fields)=>Object.fromEntries(fields.map(k=>[k,Number(el.getAttribute('data-survey-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),fields);
  async function tick(held=0,edge=0){
   const direction={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown'}[held];await root.focus();
   if(direction)await page.keyboard.down(direction);
   if(edge===16)await page.keyboard.press('z');else if(edge===32)await page.keyboard.press('x');
   const before=await probe();let result=before;
   for(let j=0;j<5;j++){await page.clock.runFor(17);const q=await probe();result=q;if(q.age!==before.age||q.phase!==before.phase||q.stage!==before.stage){assert.ok(q.age<=before.age+1||q.stage!==before.stage,'Tick advanced too far');break;}}
   if(direction)await page.keyboard.up(direction);return result;
  }
  const d=makeSurveyDriver(probe,tick);
  return {page,root,d,tick,probe,errors};
 }
 const state=p=>p.evaluate(()=>window.surveyProof);
 const attr=(root,k)=>root.getAttribute('data-survey-'+k);
 const push=async(page,root,key)=>{await root.focus();await page.keyboard.press(key);await page.clock.runFor(68);};
 const terminal=async(page,root,d)=>d.finish();
 async function capture(root,page){
  const data=await root.locator('canvas').evaluate(c=>c.toDataURL()),png=Buffer.from(data.split(',')[1],'base64'),thumbPath=join(proof,'yard--pocket-star-assembly-survey.webp');
  await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(thumbPath);
  const source=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true}),scaled=await sharp(thumbPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([source.info.width,source.info.height,source.info.channels],[128,64,4]);assert.deepEqual([scaled.info.width,scaled.info.height,scaled.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const si=(Math.floor(y/2)*128+Math.floor(x/2))*4,di=(y*256+x)*4;for(let k=0;k<4;k++)assert.equal(scaled.data[di+k],source.data[si+k],'nearest-neighbor source mismatch');}
  await page.screenshot({path:join(proof,'390x844-assembly.png')});
 }

 const origin={x:1,y:3};
 const oneDelivery=d=>d.wait(q=>q.own>=1,800,q=>choose(q,{ignorePause:true}));
 const activated=d=>d.wait(q=>q.assembly===q.assemblyGoal,1000);
 async function touch(root,page,d,k,pred){await root.locator('[data-survey-control="'+k+'"]').tap();return d.wait(pred,40);}
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
  const {page,root,d,tick,errors}=await harness(width,height,width===844?'?short&host':'?short');
  const c=await root.locator('canvas').boundingBox();assert.ok(c&&Math.abs(c.width/c.height-2)<.035,'LCD not 2:1');assert.ok(c.x>=0&&c.y>=0&&c.x+c.width<=width+1&&c.y+c.height<=height+1);
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-survey-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'control '+k+' not visible/44px');}
  assert.equal((await d.read()).stage,8);
  await page.screenshot({path:join(proof,width+'x'+height+'-short.png')});
  if(width===390){
   const before=await root.locator('canvas').evaluate(c=>c.toDataURL());for(const lang of [2,1,0]){await page.locator('#lang').click();await page.clock.runFor(68);assert.equal(await root.locator('canvas').getAttribute('data-survey-lang'),String(lang));}
   // These settings legitimately advance the real contest; reload into a fresh test instance below if inspection was missed.
   await page.locator('#ink').click();await page.clock.runFor(68);assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),before);
   await page.locator('#ink').click();await page.clock.runFor(68);
   let s=await d.read();assert.equal(s.phase,0);const x=s.px;s=await touch(root,page,d,2,q=>q.px>x);assert.ok(s.px>x,'real direction tap did not move the observer');
   s=await d.wait(q=>bots(q).some(b=>b.c>=0&&distance({x:q.px,y:q.py},b)<=1),700,q=>choose(q,{markOnly:true}));
   const carrying=bots(s).find(b=>b.c>=0&&distance({x:s.px,y:s.py},b)<=1);assert.ok(carrying);
   const oldOwn=s.own,oldAssembly=s.assembly;s=await touch(root,page,d,16,q=>q.marks>=1);
   assert.equal(s.marks,1);assert.equal(s.own,oldOwn);assert.equal(s.assembly,oldAssembly);assert.equal(tokens(s)[carrying.c].tag,1);assert.ok(tokens(s)[carrying.c].state<=1,'marked sample was not actually released');
   s=await oneDelivery(d);assert.equal(s.own,1);assert.ok(s.charges>0);s=await d.wait(q=>q.assembly>0&&q.assembly<q.assemblyGoal&&bots(q).some(b=>b.c>=0)&&q.px>2,500,q=>[route(q,{x:6,y:2}),0]);assert.equal(tokens(s).filter(t=>t.state===5).length,s.assembly);assert.ok(s.marks>0&&s.own>0);await capture(root,page);
   await d.dock();s=await activated(d);
   assert.equal(tokens(s).filter(t=>t.state===5).length,s.assembly);const charge=s.charges;const globe=[s.globeX,s.globeY];s=await touch(root,page,d,32,q=>q.pauses>=1);
   assert.equal(s.charges,charge-1);assert.ok(s.pauseTicks>0);assert.deepEqual([s.globeX,s.globeY],globe);assert.ok(s.own<s.quota);await page.screenshot({path:join(proof,'390x844-completed-globe-pause.png')});
  }
  const w=await terminal(page,root,d);assert.equal(w.phase,1,'Actual shared-resource contest failed');assert.ok(w.own>=w.quota&&w.marks>=w.marksNeed&&w.pauses>=w.pauseNeed);
  const v=await state(page);assert.deepEqual(v.ends,[true]);assert.equal(v.found,1);assert.equal(v.scores.length,1);assert.equal(v.audio,0);assert.deepEqual(errors,[]);assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),null);
  await page.clock.runFor(200);assert.deepEqual((await state(page)).ends,[true]);console.log('short real win '+width+'x'+height+' logged='+w.own+' age='+w.age);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(844,390,'?short&host');await page.clock.runFor(18000);const s=await d.read();assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.marks,0);assert.equal(s.assembly,s.assemblyGoal);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual((await state(page)).scores,[]);assert.deepEqual(errors,[]);console.log('real loss missed handoff');await page.close();
 }
 {
  const {page,root,d,tick,errors}=await harness(844,390,'?short&host');
  await d.mark();await oneDelivery(d);await d.dock();let s=await activated(d);const g=[s.globeX,s.globeY],charge=s.charges;s=await tick(0,32);assert.equal(s.pauseTicks,27);assert.equal(s.charges,charge-1);assert.ok(s.pauses>=1);
  for(let i=0;i<26;i++){s=await tick();assert.deepEqual([s.globeX,s.globeY],g);assert.ok(s.pauseTicks>0);}
  s=await d.wait(q=>q.pauseTicks===0&&(q.globeX!==g[0]||q.globeY!==g[1]),60);assert.equal(s.phase,0);
  s=await d.wait(q=>q.px===11&&q.py===3,200,q=>[route(q,{x:11,y:3},false),0]);assert.equal(s.phase,0);await page.clock.runFor(15000);s=await d.read();assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.integrity,0);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual((await state(page)).scores,[]);assert.deepEqual(errors,[]);console.log('real loss measurement noise, finite true pause expiry');await page.close();
 }
 for(const host of [false,true]){
  const {page,root,d,errors}=await harness(390,844,host?'?short&host':'?short');await d.mark();await oneDelivery(d);await d.dock();await page.clock.runFor(47000);let s=await d.read();
  if(host){assert.ok(s.age>1200);assert.equal(s.phase,0);s=await d.finish();assert.equal(s.phase,1);assert.deepEqual((await state(page)).ends,[true]);}
  else{assert.equal(s.phase,2);assert.equal(s.reason,4);assert.deepEqual((await state(page)).ends,[false]);}
  assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(844,390,'?short&host');await d.mark();await page.locator('#pause').click();await page.clock.runFor(136);const s=await d.read();await page.clock.runFor(4000);assert.equal((await d.read()).age,s.age);assert.equal((await d.read()).assembly,s.assembly);await page.locator('#pause').click();const w=await d.finish();assert.equal(w.phase,1);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(844,390,'?short&host');await d.mark();await page.locator('#cut').click();await page.clock.runFor(136);const s=await d.read();await page.clock.runFor(3000);assert.equal(await attr(root,'cut'),'1');assert.equal(await attr(root,'phase'),'3');assert.equal((await d.read()).age,s.age);assert.deepEqual((await state(page)).ends,[]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(1280,720);assert.equal(await attr(root,'scene'),'title');await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');await push(page,root,'z');assert.equal(await attr(root,'scene'),'field');
  for(let i=0;i<8;i++){
   assert.equal((await d.read()).stage,i);const w=await d.finish();assert.equal(w.phase,1,'Full stage '+i);assert.ok(w.own>=w.quota&&w.marks>=w.marksNeed&&w.pauses>=w.pauseNeed);
   const save=JSON.parse(await page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(save.open,Math.min(i+2,8));assert.ok(save.ticks[i]>0&&save.scores[i]>0);assert.equal(save.ticks.length,8);assert.equal(save.scores.length,8);console.log('full stage '+(i+1)+' complete, logged '+w.own+', marks '+w.marks+', pauses '+w.pauses);await push(page,root,'z');
  }
  assert.equal(await attr(root,'scene'),'complete');assert.equal((await state(page)).scores.length,8);assert.equal((await state(page)).audio,0);
  const save=await page.evaluate(k=>localStorage.getItem(k),saveKey);await page.reload();for(let i=0;i<60&&await attr(root,'scene')!=='title';i++)await page.clock.runFor(40);assert.equal(await attr(root,'scene'),'title');assert.equal(await attr(root,'open'),'8');assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),save);await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');assert.equal(await attr(root,'stage'),'7');assert.deepEqual(errors,[]);await page.close();
 }
 console.log('SURVEY_BROWSER_PROOF: 5 actual sizes, real direction/A/B touch and keys, shared token conservation, contact release and delivery, progressive autonomous assembly, finite pause expiry and natural missed handoff/noise defeats, timer and late unlimited, external pause/cut, all8/full save/reload, JP/EN/kana, original/mono, silent, genuine nearest2x thumb.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
