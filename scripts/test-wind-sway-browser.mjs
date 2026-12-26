import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {fields,projectedOffset,makeWindDriver} from './fixtures/wind-sway-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'wind-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/wind-sway-tower-lab/',proof=process.env.WIND_PROOF??'wind-proof';
const saveKey='learning-rogue:wind-sway-tower-lab:v1';
const src=[
 "import React,{useState,useEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {WindSwayTowerLab} from './src/mini-games/after-school-rush/pocket/wind-sway-tower-lab/WindSwayTowerLab';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.windProof={found:0,ends:[],scores:[],audio:0};",
 "const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...a){window.windProof.audio++;return orig.apply(this,a);};",
 "function App(){const [lang,L]=useState('JAPANESE'),[ink,I]=useState('original'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player><WindSwayTowerLab embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} onPlayable={()=>window.windProof.found++} onTrialEnd={short?(v)=>window.windProof.ends.push(v):undefined} onScore={n=>window.windProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/wind-sway-tower-lab/'+n,[(n==='core.wasm'&&process.env.WIND_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:fixed;top:0;left:0;z-index:5;display:flex;gap:2px}.qa-tools button{font-size:9px;padding:1px;height:15px}a{color:inherit}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});let browser;
try{
 browser=process.env.WIND_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));
  await page.goto(base+flags);const root=page.locator('.wind-sway-tower-lab');
  for(let i=0;i<60&&!await root.getAttribute('data-wind-scene');i++)await page.clock.runFor(40);
  assert.ok(await root.getAttribute('data-wind-scene'));await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const probe=()=>root.evaluate((el,fields)=>Object.fromEntries(fields.map(k=>[k,Number(el.getAttribute('data-wind-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),fields);
  async function tick(held=0,edge=0){
   if(edge===16){await root.focus();await page.keyboard.press('z');}
   else if(edge===32){await root.focus();await page.keyboard.press('x');}
   const before=await probe();
   for(let j=0;j<5;j++){await page.clock.runFor(17);const s=await probe();if(s.age!==before.age||s.phase!==before.phase||s.stage!==before.stage){assert.ok(s.age<=before.age+1||s.stage!==before.stage,'Tick advanced too far');return s;}}
   return await probe();
  }
  const d=makeWindDriver(probe,tick);
  return {page,root,d,tick,probe,errors};
 }
 const state=p=>p.evaluate(()=>window.windProof);
 const attr=(root,k)=>root.getAttribute('data-wind-'+k);
 const push=async(page,root,key)=>{await root.focus();await page.keyboard.press(key);await page.clock.runFor(68);};
 const terminal=async(page,root,d)=>{for(let j=0;j<24;j++){let s=await d.read();if(s.phase)return s;if(s.settle){s=await d.wait(q=>!q.settle||q.phase);if(s.phase)return s;}await d.drop(0,2);}throw Error('Too many blocks');};
 async function capture(root,page){
  const data=await root.locator('canvas').evaluate(c=>c.toDataURL()),png=Buffer.from(data.split(',')[1],'base64'),thumbPath=join(proof,'yard--pocket-wind-sway-tower-lab.webp');
  await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(thumbPath);
  const source=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true}),scaled=await sharp(thumbPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([source.info.width,source.info.height,source.info.channels],[128,64,4]);assert.deepEqual([scaled.info.width,scaled.info.height,scaled.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const si=(Math.floor(y/2)*128+Math.floor(x/2))*4,di=(y*256+x)*4;for(let k=0;k<4;k++)assert.equal(scaled.data[di+k],source.data[si+k],'nearest-neighbor source mismatch');}
  await page.screenshot({path:join(proof,'390x844-stacking.png')});
 }
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
  const {page,root,d,tick,errors}=await harness(width,height,width===844?'?short&host':'?short');
  const c=await root.locator('canvas').boundingBox();assert.ok(c&&Math.abs(c.width/c.height-2)<.035,'LCD not 2:1');assert.ok(c.x>=0&&c.y>=0&&c.x+c.width<=width+1&&c.y+c.height<=height+1);
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-wind-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'control '+k+' not visible/44px');}
  assert.equal((await d.read()).stage,8);
  await page.screenshot({path:join(proof,width+'x'+height+'-short.png')});
  if(width===390){
   const before=await root.locator('canvas').evaluate(c=>c.toDataURL());
   for(const lang of [2,1,0]){await page.locator('#lang').click();await page.clock.runFor(68);assert.equal(await root.locator('canvas').getAttribute('data-wind-lang'),String(lang));}
   await page.locator('#ink').click();await page.clock.runFor(68);assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),before);
   await page.locator('#ink').click();await page.clock.runFor(68);
   await root.focus();const spare=(await d.read()).brakeLeft;await page.keyboard.down('x');await page.clock.runFor(136);await page.keyboard.up('x');assert.ok((await d.read()).brakeLeft<spare,'Actual B brake was unused');
   await d.wait(q=>!q.fall&&!q.settle&&Math.abs(projectedOffset(q))<=2);
   await root.locator('[data-wind-control="16"]').tap();let first=await d.wait(q=>q.level===1||q.phase);assert.equal(first.level,1,'Real touch did not land a block');assert.ok(first.perfect>0);
   const second=await d.drop();assert.equal(second.after.level,2);assert.ok(second.after.capacity>=20);assert.ok(second.after.amplitude>0);
   const sway=second.after.sway;await d.wait(q=>q.sway!==sway,60);await d.wait(q=>!q.fall&&!q.settle&&Math.abs(projectedOffset(q))<=2);const active=await tick(16,16);assert.equal(active.fall,1);await capture(root,page);await d.wait(q=>!q.fall||q.phase);
  }
  const w=await terminal(page,root,d);assert.equal(w.phase,1,'Actual tower build failed');assert.equal(w.station,w.stations);assert.ok(w.placed>=6&&w.perfect>=4);
  const v=await state(page);assert.deepEqual(v.ends,[true]);assert.equal(v.found,1);assert.equal(v.scores.length,1);assert.equal(v.audio,0);assert.deepEqual(errors,[]);assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),null);
  await page.clock.runFor(200);assert.deepEqual((await state(page)).ends,[true]);console.log('short real win '+width+'x'+height+' placements='+w.placed+' age='+w.age);await page.close();
 }
 for(const [kind,reason] of [['miss',1],['tilt',2],['capacity',3]]){
  const {page,root,d,tick,errors}=await harness(844,390,'?short&host');
  for(let i=0;i<3;i++){let s=await d.read();if(s.phase)break;if(kind==='miss'){await d.wait(q=>!q.fall&&Math.abs(projectedOffset(q))>32);await tick(16,16);await d.wait(q=>!q.fall||q.phase);}else await d.drop(kind==='tilt'?11:i%2?-8:8,1);}
  const s=await d.read();assert.equal(s.phase,2,kind);assert.equal(s.reason,reason,kind);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual((await state(page)).scores,[]);assert.equal((await state(page)).audio,0);assert.deepEqual(errors,[]);console.log('real loss '+kind+' reason='+reason);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(390,844,'?short&host');await page.clock.runFor(46000);assert.ok((await d.read()).age>1200);assert.equal((await d.read()).phase,0);
  const s=await terminal(page,root,d);assert.equal(s.phase,1);assert.deepEqual((await state(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(390,844,'?short');await page.clock.runFor(38000);const s=await d.read();assert.equal(s.phase,2);assert.equal(s.reason,4);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(844,390,'?short&host');await d.drop();await page.locator('#pause').click();await page.clock.runFor(136);const s=await d.read();await page.clock.runFor(4000);assert.equal((await d.read()).age,s.age);assert.equal((await d.read()).level,s.level);
  await page.locator('#pause').click();const z=await terminal(page,root,d);assert.equal(z.phase,1);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(844,390,'?short&host');await d.drop();await page.locator('#cut').click();await page.clock.runFor(136);const s=await d.read();await page.clock.runFor(3000);assert.equal(await attr(root,'cut'),'1');assert.equal(await attr(root,'phase'),'3');assert.equal((await d.read()).age,s.age);assert.deepEqual((await state(page)).ends,[]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(1280,720);
  assert.equal(await attr(root,'scene'),'title');await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');await push(page,root,'z');assert.equal(await attr(root,'scene'),'field');
  for(let i=0;i<8;i++){
   assert.equal((await d.read()).stage,i);const w=await terminal(page,root,d);assert.equal(w.phase,1,'Full stage '+i);assert.equal(w.station,w.stations);
   const save=JSON.parse(await page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(save.open,Math.min(i+2,8));assert.ok(save.moves[i]>0&&save.scores[i]>0);assert.equal(save.moves.length,8);assert.equal(save.scores.length,8);
   console.log('full stage '+(i+1)+' complete with '+w.placed+' blocks');await push(page,root,'z');
  }
  assert.equal(await attr(root,'scene'),'complete');assert.equal((await state(page)).scores.length,8);assert.equal((await state(page)).audio,0);
  const save=await page.evaluate(k=>localStorage.getItem(k),saveKey);await page.reload();for(let i=0;i<60&&await attr(root,'scene')!=='title';i++)await page.clock.runFor(40);assert.equal(await attr(root,'scene'),'title');assert.equal(await attr(root,'open'),'8');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),save);await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');assert.equal(await attr(root,'stage'),'7');assert.deepEqual(errors,[]);await page.close();
 }
 console.log('WIND_BROWSER_PROOF: 5 actual sizes, touch/keys, real landing and cumulative sway + quality, finite brake and three natural defeats, short normal and late unlimited, external pause/cut, all8/full save/reload, JP/EN/kana, original/mono, silent, genuine nearest2x thumb.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
