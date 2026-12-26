import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {fields} from './fixtures/foliage-album-reference.mjs';
import {makeAlbumDriver,sub as subject,shot,controls} from './fixtures/foliage-album-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'foliage-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/foliage-observation-album/',proof=process.env.FOLIAGE_PROOF??'foliage-proof';
const saveKey='learning-rogue:foliage-observation-album:v1';
const src=[
 "import React,{useState,useEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {FoliageObservationAlbum} from './src/mini-games/after-school-rush/pocket/foliage-observation-album/FoliageObservationAlbum';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.albumProof={found:0,ends:[],scores:[],audio:0};",
 "const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...a){window.albumProof.audio++;return orig.apply(this,a);};",
 "function App(){const [lang,L]=useState('JAPANESE'),[ink,I]=useState('original'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player><FoliageObservationAlbum embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} onPlayable={()=>window.albumProof.found++} onTrialEnd={short?(v)=>window.albumProof.ends.push(v):undefined} onScore={n=>window.albumProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/foliage-observation-album/'+n,[(n==='core.wasm'&&process.env.FOLIAGE_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:fixed;top:0;left:0;z-index:5;display:flex;gap:2px}.qa-tools button{font-size:9px;padding:1px;height:15px}a{color:inherit}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});let browser;
try{
 browser=process.env.FOLIAGE_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-22T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));
  await page.goto(base+flags);const root=page.locator('.foliage-observation-album');
  for(let i=0;i<80&&!await root.getAttribute('data-album-scene');i++)await page.clock.runFor(40);
  assert.ok(await root.getAttribute('data-album-scene'));await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const probe=()=>root.evaluate((el,fields)=>Object.fromEntries(fields.map(k=>[k,Number(el.getAttribute('data-album-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),fields);
  async function tick(held=0,edge=0){
   await root.focus();const keys=[1,2,4,8].filter(k=>held&k).map(k=>controls[k]);for(const key of keys)await page.keyboard.down(key);
   if(edge)await page.keyboard.press(controls[edge]);
   const before=await probe();let result=before;
   for(let j=0;j<5;j++){await page.clock.runFor(17);const q=await probe();result=q;if(q.age!==before.age||q.phase!==before.phase||q.stage!==before.stage||q.review!==before.review||q.reviewIndex!==before.reviewIndex||q.shots!==before.shots){assert.ok(q.age<=before.age+1||q.stage!==before.stage,'Tick advanced too far');break;}}
   for(const key of keys)await page.keyboard.up(key);return result;
  }
  const d=makeAlbumDriver(probe,tick);return {page,root,d,tick,probe,errors};
 }
 const state=p=>p.evaluate(()=>window.albumProof);
 const attr=(root,k)=>root.getAttribute('data-album-'+k);
 const push=async(page,root,key)=>{await root.focus();await page.keyboard.press(key);await page.clock.runFor(68);};
 async function capture(root,page){
  const data=await root.locator('canvas').evaluate(c=>c.toDataURL()),png=Buffer.from(data.split(',')[1],'base64'),thumbPath=join(proof,'yard--pocket-foliage-observation-album.webp');
  await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(thumbPath);
  const source=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true}),scaled=await sharp(thumbPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([source.info.width,source.info.height,source.info.channels],[128,64,4]);assert.deepEqual([scaled.info.width,scaled.info.height,scaled.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const si=(Math.floor(y/2)*128+Math.floor(x/2))*4,di=(y*256+x)*4;for(let k=0;k<4;k++)assert.equal(scaled.data[di+k],source.data[si+k],'actual LCD nearest-neighbor source mismatch');}
  await page.screenshot({path:join(proof,'390x844-foliage-live.png')});
 }
 async function touch(root,page,d,k,pred){await root.locator('[data-album-control="'+k+'"]').tap();return d.wait(pred,40);}
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
  const {page,root,d,tick,errors}=await harness(width,height,'?short&host');
  const c=await root.locator('canvas').boundingBox();assert.ok(c&&Math.abs(c.width/c.height-2)<.035,'LCD not 2:1');assert.ok(c.x>=0&&c.y>=0&&c.x+c.width<=width+1&&c.y+c.height<=height+1);
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-album-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'control '+k+' not visible/44px');}
  assert.equal((await d.read()).stage,8);
  if(width===390){
   const before=await root.locator('canvas').evaluate(c=>c.toDataURL());for(const lang of [2,1,0]){await page.locator('#lang').click();await page.clock.runFor(68);assert.equal(await root.locator('canvas').getAttribute('data-album-lang'),String(lang));}
   await page.locator('#ink').click();await page.clock.runFor(68);assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),before);
   await page.screenshot({path:join(proof,'390x844-mono.png')});await page.locator('#ink').click();await page.clock.runFor(68);
  }
  let s=await d.read();if(width<=930){const x=s.camX;s=await touch(root,page,d,2,q=>q.camX>x);assert.ok(s.camX>x,'actual touch moves viewfinder');}
  await d.aim(0);s=await d.read();const initialQuality=subject(s,0,'Qual');
  if(width===390){for(let i=0;i<18;i++){s=await tick(i%2?1:2);assert.notEqual(subject(s,0,'State'),2,'moving camera prevents bold emergence');}}
  s=await d.observe(0);assert.equal(subject(s,0,'State'),2);assert.ok(subject(s,0,'Qual')>=s.threshold);
  if(width===390){
   assert(subject(s,0,'Qual')>initialQuality,'actual mask visibility changes with subject emergence');
   const shown=subject(s,0,'X');s=await d.wait(q=>subject(q,0,'State')===3,35);s=await d.wait(q=>subject(q,0,'State')===0,20);assert.notEqual(subject(s,0,'X'),shown,'long gaze actual retreat');
   s=await d.observe(0);
  }
  const film=s.film;if(width<=930)s=await touch(root,page,d,32,q=>q.shots===1);else{await d.shutter();s=await d.read();}
  assert.equal(s.film,film-1);assert.equal(s.marks,1);assert(shot(s,0,'Q0')>=s.threshold);assert.equal(shot(s,0,'NewBits'),1);
  if(width===390){
   await touch(root,page,d,16,q=>q.review===1);let review=await d.read();const age=review.age;
   // The actual stored crop's drawn subject-color pixel counts must equal the real native coverage, not just an attribute or bounding box.
   const visiblePixels=await root.locator('canvas').evaluate(c=>{const data=c.getContext('2d').getImageData(5,16,37,25).data,colors=[[49,92,75],[129,77,73],[62,99,129]];return colors.map(rgb=>{let n=0;for(let i=0;i<data.length;i+=4)if(data[i]===rgb[0]&&data[i+1]===rgb[1]&&data[i+2]===rgb[2]&&data[i+3]===255)n++;return n;});});
   assert.deepEqual(visiblePixels.slice(0,review.count),Array.from({length:review.count},(_,i)=>shot(review,0,'V'+i)),'actual recorded crop visible subject pixels equal native measurement');
   await page.clock.runFor(220);assert.equal((await d.read()).age,age);assert.equal((await d.read()).film,film-1);await page.screenshot({path:join(proof,'390x844-recorded-photo.png')});
   await touch(root,page,d,16,q=>q.review===0);
   s=await d.observe(1);assert.equal(s.marks,1);assert.equal(subject(s,1,'State'),2);assert.ok(subject(s,1,'Qual')>=s.threshold);await capture(root,page);
  }
  const w=await d.finish();assert.equal(w.phase,1);assert.equal(w.marks,2);assert.equal(w.markBits,3);assert.equal(w.shots,2);assert.ok(w.score>0);
  await page.screenshot({path:join(proof,width+'x'+height+'-short-clear.png')});
  const v=await state(page);assert.deepEqual(v.ends,[true]);assert.equal(v.found,1);assert.equal(v.scores.length,1);assert.equal(v.audio,0);assert.deepEqual(errors,[]);assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),null);
  await page.clock.runFor(200);assert.deepEqual((await state(page)).ends,[true]);console.log('short actual distinct-subject clear '+width+'x'+height+' age='+w.age);await page.close();
 }
 {
  const {page,root,d,tick,errors}=await harness(844,390,'?short&host');
  await d.aim(0);let s=await d.wait(q=>subject(q,0,'State')===1&&subject(q,0,'Qual')>0&&subject(q,0,'Qual')<35,40);
  const whole=subject(s,0,'Total'),film=s.film;await d.shutter();s=await d.read();
  assert.equal(s.film,film-1);assert.equal(s.marks,0);assert.equal(s.shots,1);assert(shot(s,0,'V0')>0&&shot(s,0,'V0')<whole&&shot(s,0,'Q0')<s.threshold);
  assert.equal(shot(s,0,'Q0'),Math.floor(100*shot(s,0,'V0')/whole),'partial occlusion uses the full actual mask denominator');
  await tick(0,16);assert.equal((await d.read()).review,1);
  const drawn=await root.locator('canvas').evaluate(c=>{const p=c.getContext('2d').getImageData(5,16,37,25).data;let n=0;for(let i=0;i<p.length;i+=4)if(p[i]===49&&p[i+1]===92&&p[i+2]===75&&p[i+3]===255)n++;return n;});
  assert.equal(drawn,shot(s,0,'V0'),'the actual partially occluded photographed pixels equal the recorded visible count');
  await page.screenshot({path:join(proof,'844x390-obscured-photo.png')});await tick(0,16);assert.equal((await d.read()).review,0);
  await d.observe(0);for(let i=0;i<3;i++)s=await tick(i%2?1:2);assert.equal(subject(s,0,'State'),3,'actual moving camera makes a bold subject retreat');
  await d.wait(q=>subject(q,0,'State')===0,20);s=await d.finish();assert.equal(s.phase,1);assert.equal(s.marks,2);assert.equal(s.shots,3);assert.deepEqual((await state(page)).ends,[true]);assert.deepEqual(errors,[]);
  console.log('actual partially occluded shot uses full-mask denominator and exact drawn pixels; real camera movement forces retreat; subsequent distinct subjects clear');await page.close();
 }
 {
  const {page,root,d,errors}=await harness(844,390,'?short&host');const s=await d.missAll();assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.marks,0);assert.equal(s.film,0);assert.equal(s.shots,s.maxFilm);
  assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual((await state(page)).scores,[]);assert.deepEqual(errors,[]);console.log('actual no-photo film exhaustion loss');await page.close();
 }
 {
  const {page,root,d,tick,errors}=await harness(844,390,'?short&host');
  await d.collect(0);let s=await d.read(),film=s.film,score=s.score;
  await root.focus();await page.keyboard.down('x');await page.clock.runFor(34);await page.clock.runFor(230);await page.keyboard.up('x');s=await d.read();
  assert.equal(s.film,film-1,'one actual held-key edge, no repeated exposure');
  assert.equal(s.marks,1);assert.equal(s.score,score);
  while(!s.phase){await d.shutter();s=await d.read();assert.equal(s.marks,1);assert.equal(s.score,score);}
  assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.film,0);assert.deepEqual((await state(page)).ends,[false]);assert.deepEqual(errors,[]);console.log('actual duplicate/held shutter fail; no extra mark or score');await page.close();
 }
 for(const host of [false,true]){
  const {page,root,d,errors}=await harness(390,844,host?'?short&host':'?short');await page.clock.runFor(53500);let s=await d.read();
  if(host){assert.ok(s.age>1500);assert.equal(s.phase,0);assert.equal(s.film,s.maxFilm);s=await d.finish();assert.equal(s.phase,1);assert.deepEqual((await state(page)).ends,[true]);}
  else{assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.film,s.maxFilm);assert.deepEqual((await state(page)).ends,[false]);}
  assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(844,390,'?short&host');await d.collect(0);await page.locator('#pause').click();await page.clock.runFor(136);const s=await d.read();await page.clock.runFor(4000);assert.equal((await d.read()).age,s.age);assert.equal((await d.read()).film,s.film);await page.locator('#pause').click();const w=await d.finish();assert.equal(w.phase,1);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(844,390,'?short&host');await d.collect(0);await page.locator('#cut').click();await page.clock.runFor(136);const s=await d.read();await page.clock.runFor(3000);assert.equal(await attr(root,'cut'),'1');assert.equal(await attr(root,'phase'),'3');assert.equal((await d.read()).age,s.age);assert.deepEqual((await state(page)).ends,[]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(1280,720);assert.equal(await attr(root,'scene'),'title');await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');await push(page,root,'z');assert.equal(await attr(root,'scene'),'field');
  for(let i=0;i<8;i++){
   assert.equal((await d.read()).stage,i);const w=await d.finish();assert.equal(w.phase,1,'Full habitat '+i);assert.equal(w.marks,w.goal);
   const save=JSON.parse(await page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(save.open,Math.min(i+2,8));assert.ok(save.ticks[i]>0&&save.scores[i]>0);assert.equal(save.ticks.length,8);assert.equal(save.scores.length,8);assert.equal(save.albums.length,8);assert.equal(save.albums[i].length,w.shots);
   assert.equal(save.albums[i].reduce((bits,a)=>bits|a.newBits,0),(1<<w.count)-1);assert(save.albums[i].every(a=>a.positions.length===w.count*2&&a.visible.length===w.count));const oldIndex=w.reviewIndex,oldAge=w.age;const prev=await root.locator('canvas').evaluate(c=>c.toDataURL());await push(page,root,'ArrowLeft');let reviewed=await d.read();assert.equal(reviewed.reviewIndex,oldIndex-1);assert.equal(reviewed.age,oldAge);assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),prev);await push(page,root,'ArrowRight');assert.equal((await d.read()).reviewIndex,oldIndex);console.log('full habitat '+(i+1)+' actual album complete '+w.marks+' distinct subjects');await push(page,root,'z');
  }
  assert.equal(await attr(root,'scene'),'complete');assert.equal((await state(page)).scores.length,8);assert.equal((await state(page)).audio,0);
  const save=await page.evaluate(k=>localStorage.getItem(k),saveKey);await page.reload();for(let i=0;i<60&&await attr(root,'scene')!=='title';i++)await page.clock.runFor(40);assert.equal(await attr(root,'scene'),'title');assert.equal(await attr(root,'open'),'8');assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),save);await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');assert.equal(await attr(root,'stage'),'7');assert.deepEqual(errors,[]);await page.close();
 }
 console.log('FOLIAGE_BROWSER_PROOF: 5 actual sizes, real touch and keyboard, true pixel-coverage emergence/retreat, finite exposures and recorded crop, actual duplicate/held-shutter loss, late Jikkuri win, native fallback, pause/cut, all 8/full records & reload, JP/EN/kana, original/mono, silent, real nearest2x thumbnail.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
