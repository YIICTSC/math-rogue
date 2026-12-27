import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {fields,AirTagReference} from './fixtures/air-tag-reference.mjs';
import {makeAirTagDriver,controls,rival} from './fixtures/air-tag-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'air-tag-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/air-tag-relay/',proof=process.env.AIR_TAG_PROOF??'air-tag-proof';
const saveKey='learning-rogue:air-tag-relay:v1';
function oracle(before,after,held,edge){
 const ref=new AirTagReference();ref.begin(before.stage,+(before.stage===8),before.host);
 for(const k of fields.slice(0,34))ref.s[k]=before[k];
 for(let i=0;i<2;i++)for(const k of ['State','X','Y','Vx','Vy','Life','Dir','Kind','Tags','Collected','Revived','Cool'])ref.rivals[i][k]=before['r'+i+k];
 ref.tick(held,edge);assert.deepEqual(fields.map(k=>after[k]),ref.values(),'actual browser input one tick matches independent physical model, age '+before.age+' mask '+held);
}
const src=[
 "import React,{useState} from 'react';import {createRoot} from 'react-dom/client';",
 "import {AirTagRelay} from './src/mini-games/after-school-rush/pocket/air-tag-relay/AirTagRelay';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.tagProof={found:0,ends:[],scores:[],audio:0};",
 "const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...a){window.tagProof.audio++;return orig.apply(this,a);};",
 "function App(){const [lang,L]=useState('JAPANESE'),[ink,I]=useState('original'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player><AirTagRelay embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} onPlayable={()=>window.tagProof.found++} onTrialEnd={short?(v)=>window.tagProof.ends.push(v):undefined} onScore={n=>window.tagProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/air-tag-relay/'+n,[(n==='core.wasm'&&process.env.AIR_TAG_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:fixed;top:0;left:0;z-index:5;display:flex;gap:2px}.qa-tools button{font-size:9px;padding:1px;height:15px}a{color:inherit}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});let browser;
try{
 browser=process.env.AIR_TAG_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-26T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));
  await page.goto(base+flags);const root=page.locator('.air-tag-relay');
  for(let i=0;i<80&&!await root.getAttribute('data-air-tag-scene');i++)await page.clock.runFor(40);
  assert.ok(await root.getAttribute('data-air-tag-scene'));await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const probe=()=>root.evaluate((el,fields)=>Object.fromEntries(fields.map(k=>[k,Number(el.getAttribute('data-air-tag-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),fields);
  async function scan(before){let result=before;for(let j=0;j<9;j++){await page.clock.runFor(17);result=await probe();if(result.age!==before.age||result.phase!==before.phase||result.stage!==before.stage){assert.ok(result.age<=before.age+1||result.stage!==before.stage,'Tick advanced too far');return result;}}throw Error('No physical tick: '+before.age);}
  async function tick(held=0,edge=0){await root.focus();const pressed=[1,2,4,8,16,32].filter(k=>held&k);for(const k of pressed)await page.keyboard.down(controls[k]);for(const k of [1,2,4,8,16,32].filter(k=>(edge&k)&&!(held&k)))await page.keyboard.press(controls[k]);const before=await probe(),s=await scan(before);oracle(before,s,held|edge,held|edge);for(const k of pressed)await page.keyboard.up(controls[k]);return s;}
  const d=makeAirTagDriver(probe,tick);return {page,root,d,tick,probe,scan,errors};
 }
 const state=p=>p.evaluate(()=>window.tagProof),attr=(root,k)=>root.getAttribute('data-air-tag-'+k);
 const push=async(page,root,key)=>{
  const marker=()=>root.evaluate(el=>['scene','stage','phase'].map(k=>el.getAttribute('data-air-tag-'+k)).join('/'));
  const before=await marker();await root.focus();await page.keyboard.press(key);
  for(let i=0;i<12;i++){await page.clock.runFor(17);if(await marker()!==before)return;}
  assert.fail('Actual menu/next input did not reach the next state: '+before);
 };
 const score=s=>200+5*s.wind+20*s.attempts;
 async function capture(root,page,s){
  assert.equal(s.phase,0);assert.equal(s.tags,1);assert.equal(s.marks,0);assert.equal(s.r0State,1);assert.equal(s.age,50);
  assert(s.lastGap>=6&&s.lastDx<=20&&s.r0Y>0&&s.r0Vy<0);
  const data=await root.locator('canvas').evaluate(c=>c.toDataURL()),png=Buffer.from(data.split(',')[1],'base64'),thumbPath=join(proof,'gym--pocket-air-tag-relay.webp');
  await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(thumbPath);
  const source=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true}),scaled=await sharp(thumbPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([source.info.width,source.info.height,source.info.channels],[128,64,4]);assert.deepEqual([scaled.info.width,scaled.info.height,scaled.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const si=(Math.floor(y/2)*128+Math.floor(x/2))*4,di=(y*256+x)*4;for(let k=0;k<4;k++)assert.equal(scaled.data[di+k],source.data[si+k],'actual LCD nearest-neighbor source mismatch');}
  await page.screenshot({path:join(proof,'390x844-high-tag-ribbon.png')});
 }
 async function touch(h,k){const before=await h.probe();await h.root.locator('[data-air-tag-control="'+k+'"]').tap();const s=await h.scan(before);oracle(before,s,k,k);return s;}
 function clearAssertions(s){assert.equal(s.phase,1);assert.equal(s.marks,2);assert.equal(s.markerBits,3);assert.equal(s.r0Collected,1);assert.equal(s.r1Collected,1);assert(s.tags>=2&&s.settles>=2);assert.equal(s.score,score(s));}
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
  const h=await harness(width,height,'?short&host'),{page,root,d,tick,probe,errors}=h;
  const c=await root.locator('canvas').boundingBox();assert.ok(c&&Math.abs(c.width/c.height-2)<.035,'LCD not 2:1');assert.ok(c.x>=0&&c.y>=0&&c.x+c.width<=width+1&&c.y+c.height<=height+1);
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-air-tag-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'control '+k+' not visible/44px');}
  assert.equal((await probe()).stage,8);assert.equal((await state(page)).found,0);
  if(width===390){
   for(const lang of [2,1,0]){await page.locator('#lang').click();await page.clock.runFor(68);assert.equal(await root.locator('canvas').getAttribute('data-air-tag-lang'),String(lang));}
   const normal=await root.locator('canvas').evaluate(c=>c.toDataURL());await page.locator('#ink').click();await page.clock.runFor(68);assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),normal);
   await page.screenshot({path:join(proof,'390x844-mono.png')});await page.locator('#ink').click();await page.clock.runFor(68);
  }
  if(width<=930){
   const init=await d.wait(s=>!s.ready),move=await touch(h,2);assert.equal(move.px,init.px+8);
   const rise=await touch(h,16);assert.equal(rise.flaps,1);assert.equal(rise.wind,init.wind-1);assert(rise.py>0);
   const down=await touch(h,32);assert(down.py<rise.py);assert.equal(down.flaps,1);assert.equal(down.tags,0);
  }
  const t=await d.firstTag();assert.equal(t.marks,0);assert.equal(t.phase,0);assert(t.lastGap>=6&&t.lastGap<=26&&t.lastDx<=20);assert.equal((await state(page)).found,1);
  const mark=await d.firstMark();assert.equal(mark.marks,1);assert.equal(mark.r0Collected,1);assert.equal(mark.phase,0);
  const end=await d.finish();clearAssertions(end);assert.equal(end.tags,2);assert.equal(end.misses,0);
  assert.deepEqual(await state(page),{found:1,ends:[true],scores:[end.score],audio:0});assert.deepEqual(errors,[]);assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),null);
  await page.clock.runFor(200);assert.deepEqual((await state(page)).ends,[true]);await page.screenshot({path:join(proof,width+'x'+height+'-short-clear.png')});console.log('short true height-tag and separate pickup '+width+'x'+height+' age='+end.age+' score='+end.score);await page.close();
 }
 {
  const {page,root,d,errors}=await harness(390,844,'?short&host');const tag=await d.firstTag();await capture(root,page,tag);const end=await d.finish();clearAssertions(end);assert.equal(end.age,78);assert.equal(end.score,365);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,d,errors}=await harness(844,390,'?short&host');const loss=await d.wait(s=>s.phase!==0);assert.equal(loss.reason,1);assert.equal(loss.attempts,0);assert(loss.lowHits>0&&loss.equalHits>0);assert.equal(loss.tags,0);assert.deepEqual(await state(page),{found:0,ends:[false],scores:[],audio:0});assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,d,root,probe,errors}=await harness(390,844,'?short&host');await d.wait(s=>!s.ready);for(let i=0;i<7;i++)await d.step(1);
  let s=await d.wait(q=>q.misses>0);assert.equal(s.lastGap,0);assert.equal(s.lastDy,0);assert.equal(s.equalHits,1);assert.equal(s.tags,0);assert.equal(s.attempts,2);assert.equal((await state(page)).found,0);await page.screenshot({path:join(proof,'exact-equal-contact.png')});await page.close();
 }
 {
  const {page,d,root,probe,errors}=await harness(390,844,'?short&host');const tag=await d.firstTag();assert.equal(tag.r0State,1);assert.equal(tag.marks,0);
  let s=await d.step(34);assert.equal(s.r0State,1);assert(s.r0Y<tag.r0Y);assert.equal(s.r0X,tag.r0X+tag.r0Vx);
  for(let i=0;i<140&&!s.revives;i++){s=await d.step(34);if(s.r0State===2){assert.equal(s.r0Y,0);assert.equal(s.marks,0);}}
  assert.equal(s.revives,1);assert.equal(s.r0State,0);assert.equal(s.r0Collected,0);assert.equal(s.marks,0);assert.equal(s.tags,1);assert.equal(s.phase,0);
  await page.screenshot({path:join(proof,'real-ribbon-reactivated.png')});const x=s.r0X;s=await d.step(0);assert.notEqual(s.r0X,x);
  const end=await d.finish();clearAssertions(end);assert.equal(end.tags,3);assert.equal(end.revives,1);assert.equal(end.misses,0);assert.deepEqual(await state(page),{found:1,ends:[true],scores:[end.score],audio:0});assert.deepEqual(errors,[]);console.log('expired ribbon actually reactivated and was tagged/collected again age '+end.age);await page.close();
 }
 {
  const {page,root,d,probe,errors}=await harness(390,844,'?short&host');await d.wait(s=>!s.ready);await root.focus();await page.keyboard.down('ArrowRight');await page.clock.runFor(3000);await page.keyboard.up('ArrowRight');let s=await probe();assert.equal(s.px,472);assert.equal(s.tags,0);assert.equal(s.attempts,3);
  for(let i=0;i<90&&!s.phase&&s.wind;i++)s=await d.step(i%2?0:16);
  while(!s.phase)s=await d.step(32);
  assert.equal(s.reason,2);assert.equal(s.wind,0);assert.equal(s.tags,0);assert.equal(s.marks,0);assert.equal(s.attempts,3);assert(s.peakY>100);
  assert.deepEqual(await state(page),{found:0,ends:[false],scores:[],audio:0});assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,probe,errors}=await harness(390,844,'?short&host');await root.focus();await page.keyboard.down('x');const a=await probe();await page.clock.runFor(62500);let s=await probe();assert.ok(s.age>a.age+1200);assert.equal(s.ready,a.ready);assert.equal(s.preview,1);assert.equal(s.tags,0);assert.equal(s.flaps,0);assert.equal((await state(page)).found,0);await page.keyboard.up('x');
  s=await d.finish();clearAssertions(s);assert(s.age>1200);assert.deepEqual(await state(page),{found:1,ends:[true],scores:[365],audio:0});assert.deepEqual(errors,[]);console.log('real untimed inspect and late clear age '+s.age);await page.close();
 }
 {
  const {page,root,d,probe,errors}=await harness(568,320,'?short&host');await d.wait(s=>!s.ready);await root.focus();await page.keyboard.down('z');await page.clock.runFor(800);let s=await probe();assert.equal(s.flaps,1);assert.equal(s.wind,s.maxWind-1);assert.equal(s.tags,0);await page.keyboard.up('z');
  await page.locator('#pause').click();await page.clock.runFor(100);const stopped=await probe();await page.clock.runFor(400);assert.equal((await probe()).age,stopped.age);await page.locator('#pause').click();await page.clock.runFor(120);assert.ok((await probe()).age>stopped.age);
  await page.locator('#cut').click();await page.clock.runFor(100);assert.equal(await attr(root,'phase'),'3');const age=(await probe()).age;await page.clock.runFor(500);assert.equal((await probe()).age,age);assert.deepEqual((await state(page)).ends,[]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const {page,root,d,probe,errors}=await harness(1280,720);assert.equal(await attr(root,'scene'),'title');await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');await push(page,root,'z');assert.equal(await attr(root,'scene'),'field');
  const ages=[],scores=[];for(let n=0;n<8;n++){assert.equal((await probe()).stage,n);const end=await d.finish();clearAssertions(end);ages.push(end.age);scores.push(end.score);assert.equal(Number(await attr(root,'open')),Math.min(8,n+2));await push(page,root,'z');}
  assert.equal(await attr(root,'scene'),'complete');
  const record=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(record.open,8);assert.equal(record.best,Math.max(...scores));assert.deepEqual(record.ribbons,Array(8).fill(2));assert.deepEqual(record.scores,scores);assert.deepEqual(record.ticks,ages);assert.deepEqual((await state(page)).scores,scores);assert.equal((await state(page)).audio,0);assert.deepEqual(errors,[]);
  await page.reload();for(let i=0;i<50&&await attr(root,'scene')!=='title';i++)await page.clock.runFor(40);assert.equal(await attr(root,'open'),'8');assert.equal(await attr(root,'best'),String(Math.max(...scores)));await push(page,root,'z');assert.equal(await attr(root,'scene'),'levels');assert.equal(await attr(root,'stage'),'7');await push(page,root,'z');assert.equal((await probe()).stage,7);
  console.log('full 8 actual courses saved and reopened '+ages.join(',')+' scores '+scores.join(','));await page.close();
 }
 console.log('PASS actual '+(process.env.AIR_TAG_ENGINE==='webkit'?'WebKit':'Chromium')+' all five sizes, real touch A/B and steering, high contact / distinct pickup, exact-equal/lower and resource natural loss, true marker fall/expiry/reactivation/re-tag, late untimed, hold edge, pause/cut, localized mono/colour LCD, all 8 records/reload, silence and actual canonical RGBA.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
