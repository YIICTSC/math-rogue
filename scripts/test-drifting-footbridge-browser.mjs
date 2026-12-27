import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {driftDriver} from './fixtures/drifting-footbridge-driver.mjs';
import {beginBridge,stepBridge,vector} from './fixtures/drifting-footbridge-reference.mjs';

const tmp=await mkdtemp(join(tmpdir(),'drift-browser-')),proof=process.env.DRIFT_PROOF??'drift-browser-proof',engine=process.env.DRIFT_ENGINE??'chromium';
await mkdir(proof,{recursive:true});
const src=[
 "import React,{useState,useLayoutEffect,useRef} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {DriftingFootbridgeRelay} from './src/mini-games/after-school-rush/pocket/drifting-footbridge-relay/DriftingFootbridgeRelay';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),variant=Number(q.get('variant')??0),untimed=q.has('untimed'),host=q.has('host');",
 "window.driftProof={found:0,ends:[],scores:[],audio:0};const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.driftProof.audio++;return original.apply(this,a)};for(const c of [window.OscillatorNode,window.AudioBufferSourceNode])if(c){const start=c.prototype.start;c.prototype.start=function(...a){window.driftProof.audio++;return start.apply(this,a)}};",
 "function App(){const [lang,L]=useState(0),[pal,P]=useState(false),[pause,S]=useState(false),[cut,C]=useState(false),b=useRef(null);",
 "useLayoutEffect(()=>b.current?.focus(),[]);",
 "return <><div className='qa-tools'><button id='lang' onClick={()=>L((lang+1)%3)}>LANG</button><button id='ink' onClick={()=>P(!pal)}>INK</button><button id='pause' onClick={()=>S(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button ref={b} id='back' data-asr-library-back>Back</button>}<DriftingFootbridgeRelay embedded={short} paused={pause} hostOwnsDeadline={host} hostTimedOut={cut} untimedTrial={untimed} trialVariant={variant} palette={pal?'pocket':'original'} languageMode={['JAPANESE','ENGLISH','HIRAGANA'][lang]} onPlayable={()=>window.driftProof.found++} onTrialEnd={short?(x)=>window.driftProof.ends.push(x):undefined} onScore={n=>window.driftProof.scores.push(n)} /></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:join(tmp,'runner.mjs'),platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify('/math-rogue/')},logLevel:'warning'});
const sub='/math-rogue/',folder='public/arcade/drifting-footbridge-relay/';
const files=new Map([[sub+'runner.mjs',[join(tmp,'runner.mjs'),'text/javascript']],[sub+'runner.css',[join(tmp,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/drifting-footbridge-relay/'+n,[(n==='core.wasm'&&process.env.DRIFT_TEMP_WASM)||folder+n,n==='core.wasm'?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#17212b;color:#e7eee8}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script></html>')}
 const entry=files.get(url.pathname);if(!entry){res.statusCode=404;return res.end('missing')}
 try{res.setHeader('Content-Type',entry[1]);res.end(await readFile(entry[0]))}catch{res.statusCode=404;res.end('missing')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
const saveKey='learning-rogue:drifting-footbridge-relay:v1';
try{
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function pageFor(w,h,flags=''){
  const touch=w<1000,context=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,locale:'ja-JP'});
  const page=await context.newPage(),errs=[];page.on('pageerror',e=>errs.push(e.message));
  const when=new Date('2026-12-25T00:00:00Z');
  await page.clock.install({time:when});await page.clock.pauseAt(new Date(when.getTime()+1000));await page.goto(base+flags);
  const root=page.locator('.drifting-footbridge-relay');
  for(let i=0;i<100&&!await root.getAttribute('data-drift-scene');i++)await page.clock.runFor(16);
  assert(await root.getAttribute('data-drift-scene'),'native scene is mounted');
  await page.evaluate(()=>document.fonts.ready.then(()=>true));if(flags.includes('short'))await root.focus();
  const driver=driftDriver(page,root,{touch});
  return {context,page,root,d:driver,errs,w,h,touch};
 }
 async function layout(t){
  const {root,w,h}=t,lcd=root.locator('canvas'),r=await lcd.boundingBox();
  assert(r&&Math.abs(r.width/r.height-2)<.02&&r.width>=64&&r.x>=-1&&r.y>=-1&&r.x+r.width<=w+1&&r.y+r.height<=h+1,'2:1 real LCD visible '+JSON.stringify(r));
  const fits=await root.locator('figcaption').evaluate(el=>el.scrollHeight<=el.clientHeight+1);assert(fits,'lower guide fits the fixed height');
  const buttons=await root.locator('[data-drift-control]').evaluateAll(bs=>bs.map(b=>{const a=b.getBoundingClientRect();return {bit:b.dataset.driftControl,x:a.x,y:a.y,w:a.width,h:a.height}}));
  assert(buttons.some(b=>b.bit==='16')&&buttons.some(b=>b.bit==='32'));
  for(const b of buttons.filter(x=>x.bit!=='64'))assert(b.w>=44&&b.h>=44&&b.x>=-1&&b.y>=-1&&b.x+b.w<=w+1&&b.y+b.h<=h+1,'real visible minimum target '+JSON.stringify(b));
 }
 async function findings(t,found,ends){assert.deepEqual(await t.page.evaluate(()=>({found:window.driftProof.found,ends:window.driftProof.ends,audio:window.driftProof.audio})),{found,ends,audio:0});assert.deepEqual(t.errs,[])}
 async function close(t){await t.context.close()}


 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 async function canvas(t){return t.root.locator('canvas').evaluate(c=>c.toDataURL('image/png'));}
 for(let i=0;i<sizes.length;i++){
  const [w,h]=sizes[i],t=await pageFor(w,h,'?short&host&variant='+i);await layout(t);await findings(t,0,[]);
  await t.d.press(16);assert.equal(await t.d.val('reject'),1);assert.equal(await t.d.val('markcount'),0);await findings(t,0,[]);
  await t.page.locator('#pause').click();await t.page.clock.runFor(34);
  const age=await t.d.val('age'),ja=await canvas(t);
  await t.page.locator('#lang').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('language'),'en');const en=await canvas(t);assert.notEqual(ja,en);await layout(t);
  await t.page.locator('#lang').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('language'),'kana');const kana=await canvas(t);assert.notEqual(ja,kana);assert.notEqual(en,kana);await layout(t);assert.equal(await t.d.val('age'),age);
  await t.page.locator('#lang').click();await t.page.locator('#ink').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('palette'),'pocket');assert.notEqual(ja,await canvas(t));
  await t.page.locator('#pause').click();await t.page.clock.runFor(34);await t.root.focus();const win=await t.d.win();assert.equal(win.opposite,2);assert.equal(win.used,2);assert.equal(win.cleared,2);assert.equal(win.hops,8);assert(win.reject>=3&&win.carried>0&&win.ignored>=4);await findings(t,1,[true]);
  await t.page.screenshot({path:join(proof,'clear-'+w+'x'+h+'.png')});await close(t);console.log('PASS genuine carried coordinate, opposite landing, finite buffer and two delivered marks '+w+'x'+h+' JA/EN/kana/palette');
 }
 for(let v=0;v<8;v++){
  if(v>=5){const t=await pageFor(844,390,'?short&host&variant='+v);await t.d.win();await findings(t,1,[true]);await close(t);}
  for(const kind of ['missing','scroll','skipmark','sink','sinklanding']){
   const negative=await pageFor(v===0&&kind==='sinklanding'?844:1280,v===0&&kind==='sinklanding'?390:800,'?short&host&variant='+v);
   const end=await negative.d.lose(kind);if(kind==='missing'){assert.equal(end.reason,1);assert.equal(end.missed,1);assert(Math.abs(end.x-end.p0)>end.w0);}
   else if(kind==='scroll'){assert.equal(end.reason,3);assert(end.front>=end.y&&end.carried>0&&end.sinks===0);}
   else if(kind==='skipmark'){assert.equal(end.reason,5);assert.equal(end.marks,0);assert.equal(end.opposite,0);}
   else if(kind==='sink'){assert.equal(end.reason,2);assert.equal(end.sunk,1);assert.equal(end.sinklanding,0);assert(end.occupied>=end.maxlife-2);}
   else{assert.equal(end.reason,2);assert.equal(end.sunk,1);assert.equal(end.sinklanding,1);assert(Math.abs(end.x-end.p1)<=end.w1);}
   await findings(negative,1,[false]);await close(negative);
  }
 }
 const one=await pageFor(1280,800,'?short&host&variant=6');const oneMark=await one.d.middle();assert.equal(oneMark.phase,0);assert.equal(oneMark.marks,1);await findings(one,1,[]);const missingSecond=await one.d.lose('skipmark');assert.equal(missingSecond.phase,2);assert.equal(missingSecond.reason,5);assert.equal(missingSecond.marks,1);assert.equal(missingSecond.banks,1);await findings(one,1,[false]);await close(one);
 const idle=await pageFor(390,844,'?short&host');const safe=await idle.d.run('idle');assert.equal(safe.qual,0);assert.equal(safe.phase,0);assert.equal(safe.active,0);await findings(idle,0,[]);await idle.page.locator('#cut').click();await idle.page.clock.runFor(100);assert.equal(await idle.d.val('phase'),3);assert.equal(await idle.d.val('reason'),6);await findings(idle,0,[]);await close(idle);
 const held=await pageFor(1280,800,'?short&host');await held.root.focus();await held.page.keyboard.down('ArrowUp');await held.d.frame(19);assert.equal(await held.d.val('hops'),1);assert.equal(await held.d.val('attach'),0);assert.equal(await held.d.val('buffer'),0);await held.page.keyboard.up('ArrowUp');await findings(held,1,[]);await close(held);
 const long=await pageFor(390,844,'?short&host&untimed');await long.page.locator('#cut').click();await long.page.clock.runFor(34);assert.equal(await long.d.val('cut'),0);
 const b=await long.d.snap();await long.d.frame(2700);const after=await long.d.snap();for(const k of ['front','activeticks','p0','p1','p2','life','marks','qual'])assert.equal(after[k],b[k]);assert.equal(after.age,b.age+2700);await findings(long,0,[]);await long.d.win();await findings(long,1,[true]);assert(await long.d.val('age')>2700);await close(long);
 const mid=await pageFor(844,390,'?short&host&untimed&variant=2');const bank=await mid.d.middle();await findings(mid,1,[]);assert.equal(bank.markcount,1);assert.equal(bank.phase,0);assert.equal(bank.active,0);
 await mid.d.frame(2700);const waiting=await mid.d.snap();for(const k of ['front','activeticks','p0','p1','p2','life','marks','banks','qual','x','y'])assert.equal(waiting[k],bank[k]);assert.equal(waiting.age,bank.age+2700);await findings(mid,1,[]);await mid.d.win();await findings(mid,1,[true]);await close(mid);
 const longLoss=await pageFor(1280,800,'?short&host&untimed&variant=5');await longLoss.d.frame(2700);const natural=await longLoss.d.lose('scroll');assert.equal(natural.reason,3);await findings(longLoss,1,[false]);await close(longLoss);
 const own=await pageFor(390,844,'?short');await own.d.frame(1810);assert.equal(await own.d.val('phase'),3);assert.equal(await own.d.val('reason'),7);await findings(own,0,[]);await close(own);
 // Canonical LCD: actual armed marked float, moving rider at conserved offset, distinct
 // opposite-flow transfer proven in the route, first achieved mark with second pending.
 const picture=await pageFor(390,844,'?short&host');await picture.page.locator('#ink').click();await picture.page.clock.runFor(34);await picture.root.focus();
 const p=await picture.d.partial();assert.equal(p.markcount,1);assert.equal(p.marks,1);assert.equal(p.attach,1);assert.equal(p.x,p.p1+p.offset);assert.equal(p.opposite,1);assert.equal(p.sectionopp,1);assert.equal(p.armed,1);assert(p.life<p.maxlife&&p.travel>=24&&p.occupied>0);
 console.log('THUMB_WITNESS '+JSON.stringify({age:p.age,section:p.section,x:p.x,y:p.y,p1:p.p1,offset:p.offset,attach:p.attach,marks:p.marks,opposite:p.opposite,travel:p.travel,life:p.life,occupied:p.occupied,front:p.front,buffer:p.buffer}));
 const raw=Buffer.from((await canvas(picture)).split(',')[1],'base64'),md=await sharp(raw).metadata();assert.equal(md.width,128);assert.equal(md.height,64);
 const out=await sharp(raw).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer(),a=await sharp(raw).ensureAlpha().raw().toBuffer(),b2=await sharp(out).ensureAlpha().raw().toBuffer();
 for(let y=0;y<128;y++)for(let x=0;x<256;x++)for(let q=0;q<4;q++)assert.equal(b2[(y*256+x)*4+q],a[(Math.floor(y/2)*128+Math.floor(x/2))*4+q]);
 await writeFile(join(proof,'yard--pocket-drifting-footbridge-relay.webp'),out);await writeFile(join(proof,'drift-lcd.png'),raw);await picture.page.screenshot({path:join(proof,'drift-ride-390x844.png')});
 await picture.page.locator('#cut').click();await picture.page.clock.runFor(100);assert.equal(await picture.d.val('phase'),3);await findings(picture,1,[]);assert.equal(await picture.page.evaluate(k=>localStorage.getItem(k),saveKey),null);await close(picture);
 const full=await pageFor(1280,800);await full.d.start(0);await layout(full);const first=await full.d.partial();
 await full.d.press(64);await full.d.want('pause',1);await full.d.press(32);await full.d.want('scene','levels');
 const draft=JSON.parse(await full.page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(draft.open,1);assert.equal(draft.best,0);assert.equal(draft.draft.stage,0);assert.deepEqual(draft.scores,Array(8).fill(0));assert.deepEqual(draft.ticks,Array(8).fill(0));assert(draft.draft.commands.length>0);
 const committed=beginBridge(0,0,0);for(const [mask,n] of draft.draft.commands)for(let j=0;j<n;j++)stepBridge(committed,mask);
 assert.equal(committed.attach,1);assert.equal(committed.marks,1);assert.equal(committed.age,first.age);assert.deepEqual(vector(committed),vector(first));
 await full.page.reload({waitUntil:'domcontentloaded'});for(let i=0;i<100&&!await full.d.attr('scene');i++)await full.page.clock.runFor(16);await full.d.start(0);
 const resumed=await full.d.snap();assert(resumed.age>=committed.age&&resumed.age-committed.age<12);for(let j=committed.age;j<resumed.age;j++)stepBridge(committed,0);
 assert.deepEqual(vector(resumed),vector(committed),'restored exact world position, active folding life, carry and front after observed resume ticks');
 await full.d.win('resume');let scores=[],ticks=[];
 for(let stage=0;stage<8;stage++){
  if(stage>0){await full.d.press(16);await full.d.want('scene','field');assert.equal(await full.d.val('stage'),stage);await full.d.win();}
  scores.push(await full.d.val('score'));ticks.push(await full.d.val('activeticks'));
  const r=JSON.parse(await full.page.evaluate(k=>localStorage.getItem(k),saveKey));
  assert.equal(r.open,Math.min(8,stage+2));assert.equal(r.best,Math.max(...scores));assert.deepEqual(r.scores,[...scores,...Array(7-stage).fill(0)]);assert.deepEqual(r.ticks,[...ticks,...Array(7-stage).fill(0)]);assert.equal(r.draft,null);
 }
 await full.d.press(16);await full.d.want('scene','complete');await full.page.screenshot({path:join(proof,'drift-all-eight.png')});await findings(full,0,[]);await close(full);
 console.log('PASS all 8 real short wins and 40 natural no-footing/scroll/mark/sink/after-sink failures, actual carried world-x/opposite landing and buffer, no idle discovery, both 45s safe-pad late paths plus true late loss, actual own/host cut, all eight full active attached save/reopen, actual nearest LCD and silence.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true});}
