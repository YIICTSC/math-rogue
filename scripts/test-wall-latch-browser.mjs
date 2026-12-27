import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {wallDriver} from './fixtures/wall-latch-driver.mjs';

const tmp=await mkdtemp(join(tmpdir(),'wall-browser-')),proof=process.env.WALL_PROOF??'wall-browser-proof',engine=process.env.WALL_ENGINE??'chromium';
await mkdir(proof,{recursive:true});
const src=[
 "import React,{useState,useLayoutEffect,useRef} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {WallLatchSurvey} from './src/mini-games/after-school-rush/pocket/wall-latch-survey/WallLatchSurvey';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),variant=Number(q.get('variant')??0),untimed=q.has('untimed'),host=q.has('host');",
 "window.wallProof={found:0,ends:[],scores:[],audio:0};const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.wallProof.audio++;return original.apply(this,a)};for(const c of [window.OscillatorNode,window.AudioBufferSourceNode])if(c){const start=c.prototype.start;c.prototype.start=function(...a){window.wallProof.audio++;return start.apply(this,a)}};",
 "function App(){const [lang,L]=useState(0),[pal,P]=useState(false),[pause,S]=useState(false),[cut,C]=useState(false),b=useRef(null);",
 "useLayoutEffect(()=>b.current?.focus(),[]);",
 "return <><div className='qa-tools'><button id='lang' onClick={()=>L((lang+1)%3)}>LANG</button><button id='ink' onClick={()=>P(!pal)}>INK</button><button id='pause' onClick={()=>S(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button ref={b} id='back' data-asr-library-back>Back</button>}<WallLatchSurvey embedded={short} paused={pause} hostOwnsDeadline={host} hostTimedOut={cut} untimedTrial={untimed} trialVariant={variant} palette={pal?'pocket':'original'} languageMode={['JAPANESE','ENGLISH','HIRAGANA'][lang]} onPlayable={()=>window.wallProof.found++} onTrialEnd={short?(x)=>window.wallProof.ends.push(x):undefined} onScore={n=>window.wallProof.scores.push(n)} /></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:join(tmp,'runner.mjs'),platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify('/math-rogue/')},logLevel:'warning'});
const sub='/math-rogue/',folder='public/arcade/wall-latch-survey/';
const files=new Map([[sub+'runner.mjs',[join(tmp,'runner.mjs'),'text/javascript']],[sub+'runner.css',[join(tmp,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/wall-latch-survey/'+n,[(n==='core.wasm'&&process.env.WALL_TEMP_WASM)||folder+n,n==='core.wasm'?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#17212b;color:#e7eee8}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script></html>')}
 const entry=files.get(url.pathname);if(!entry){res.statusCode=404;return res.end('missing')}
 try{res.setHeader('Content-Type',entry[1]);res.end(await readFile(entry[0]))}catch{res.statusCode=404;res.end('missing')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
const saveKey='learning-rogue:wall-latch-survey:v1';
try{
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function pageFor(w,h,flags=''){
  const touch=w<1000,context=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,locale:'ja-JP'});
  const page=await context.newPage(),errs=[];page.on('pageerror',e=>errs.push(e.message));
  const when=new Date('2026-12-25T00:00:00Z');
  await page.clock.install({time:when});await page.clock.pauseAt(new Date(when.getTime()+1000));await page.goto(base+flags);
  const root=page.locator('.wall-latch-survey');
  for(let i=0;i<100&&!await root.getAttribute('data-wall-scene');i++)await page.clock.runFor(16);
  assert(await root.getAttribute('data-wall-scene'),'native scene is mounted');
  await page.evaluate(()=>document.fonts.ready.then(()=>true));if(flags.includes('short'))await root.focus();
  const driver=wallDriver(page,root,{touch});
  return {context,page,root,d:driver,errs,w,h,touch};
 }
 async function layout(t){
  const {root,w,h}=t,lcd=root.locator('canvas'),r=await lcd.boundingBox();
  assert(r&&Math.abs(r.width/r.height-2)<.02&&r.width>=64&&r.x>=-1&&r.y>=-1&&r.x+r.width<=w+1&&r.y+r.height<=h+1,'2:1 real LCD visible '+JSON.stringify(r));
  const fits=await root.locator('figcaption').evaluate(el=>el.scrollHeight<=el.clientHeight+1);assert(fits,'lower guide fits the fixed height');
  const buttons=await root.locator('[data-wall-control]').evaluateAll(bs=>bs.map(b=>{const a=b.getBoundingClientRect();return {bit:b.dataset.wallControl,x:a.x,y:a.y,w:a.width,h:a.height}}));
  assert(buttons.some(b=>b.bit==='16')&&buttons.some(b=>b.bit==='32'));
  for(const b of buttons.filter(x=>x.bit!=='64'))assert(b.w>=44&&b.h>=44&&b.x>=-1&&b.y>=-1&&b.x+b.w<=w+1&&b.y+b.h<=h+1,'real visible minimum target '+JSON.stringify(b));
 }
 async function findings(t,found,ends){assert.deepEqual(await t.page.evaluate(()=>({found:window.wallProof.found,ends:window.wallProof.ends,audio:window.wallProof.audio})),{found,ends,audio:0});assert.deepEqual(t.errs,[])}
 async function close(t){await t.context.close()}

 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 async function canvas(t){return t.root.locator('canvas').evaluate(c=>c.toDataURL('image/png'));}
 for(let i=0;i<sizes.length;i++){
  const [w,h]=sizes[i],t=await pageFor(w,h,'?short&host&variant='+i);await layout(t);await findings(t,0,[]);
  // Moving and observing on the ground do not qualify a trial.
  await t.d.press(16);assert.equal(await t.d.val('reject'),1);assert.equal(await t.d.val('readings'),0);await findings(t,0,[]);
  await t.page.locator('#pause').click();await t.page.clock.runFor(34);
  const age=await t.d.val('age'),ja=await canvas(t);
  await t.page.locator('#lang').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('language'),'en');const en=await canvas(t);assert.notEqual(ja,en);await layout(t);
  await t.page.locator('#lang').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('language'),'kana');const kana=await canvas(t);assert.notEqual(ja,kana);assert.notEqual(en,kana);await layout(t);assert.equal(await t.d.val('age'),age);
  await t.page.locator('#lang').click();await t.page.locator('#ink').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('palette'),'pocket');assert.notEqual(ja,await canvas(t));
  await t.page.locator('#pause').click();await t.page.clock.runFor(34);await t.root.focus();const w0=await t.d.win('near');assert(w0.reject>=2);await findings(t,1,[true]);
  await t.page.screenshot({path:join(proof,'clear-'+w+'x'+h+'.png')});await close(t);
  console.log('PASS actual near-wall negative, stationary latch, opposite departure/flight, distinct readings and landing '+w+'x'+h+' JA/EN/kana/palette');
 }
 for(let v=0;v<8;v++){
  if(v>=5){const t=await pageFor(844,390,'?short&host&variant='+v);await t.d.win();await findings(t,1,[true]);await close(t);}
  const fuel=await pageFor(1280,800,'?short&host&variant='+v);const lost=await fuel.d.lose('fuel');assert.equal(lost.readings,0);assert.equal(lost.latches,0);assert.equal(lost.fuel,0);await findings(fuel,1,[false]);await close(fuel);
  const bad=await pageFor(1280,800,'?short&host&variant='+v);const unsafe=await bad.d.lose('unsafe');assert.equal(unsafe.readings,2);assert.equal(unsafe.safe,0);assert.equal(unsafe.drops,1);await findings(bad,1,[false]);await close(bad);
 }
 const right=await pageFor(1280,800,'?short&host&variant=6');const rr=await right.d.win('right');assert.equal(rr.first,1);await findings(right,1,[true]);await close(right);
 const held=await pageFor(1280,800,'?short&host');await held.root.focus();await held.page.keyboard.down('x');await held.d.frame(6);assert.equal(await held.d.val('mode'),1);assert.equal(await held.d.val('flights'),0);await held.page.keyboard.up('x');await held.d.frame(1);await held.d.press(32);assert.equal(await held.d.val('mode'),2);assert.equal(await held.d.val('flights'),1);await held.d.press(32);assert.equal(await held.d.val('mode'),1);assert.equal(await held.d.val('flights'),1);await findings(held,1,[]);await close(held);
 const drop=await pageFor(390,844,'?short&host&variant=2');const down=await drop.d.lose('drop');assert.equal(down.drops,1);assert.equal(down.departs,0);assert.equal(down.chain,1);assert.equal(down.readings,1);await findings(drop,1,[false]);await close(drop);
 const early=await pageFor(390,844,'?short&host');await early.d.press(16);await early.d.press(2);await early.d.press(4);assert.equal(await early.d.val('qual'),0);assert.equal(await early.d.val('readings'),0);await early.page.locator('#cut').click();await early.page.clock.runFor(100);assert.equal(await early.d.val('phase'),3);await findings(early,0,[]);await close(early);
 const long=await pageFor(390,844,'?short&host&untimed');await long.page.locator('#cut').click();await long.page.clock.runFor(34);assert.equal(await long.d.val('cut'),0);await long.d.frame(2700);assert.equal(await long.d.val('fuel'),await long.d.val('maxfuel'));await findings(long,0,[]);await long.d.win();await findings(long,1,[true]);assert(await long.d.val('age')>2700);await close(long);
 const longLoss=await pageFor(1280,800,'?short&host&untimed&variant=5');await longLoss.d.frame(2700);await longLoss.d.lose('fuel');await findings(longLoss,1,[false]);await close(longLoss);
 const own=await pageFor(390,844,'?short');await own.d.frame(1810);assert.equal(await own.d.val('phase'),3);assert.equal(await own.d.val('reason'),4);await findings(own,0,[]);await close(own);
 // True canonical frame: actual first recorded circle and rover physically stationary on left wall.
 const picture=await pageFor(390,844,'?short&host');await picture.page.locator('#ink').click();await picture.page.clock.runFor(34);await picture.root.focus();
 const p=await picture.d.partial();assert.equal(p.x,(p.lw+3)*8);assert(p.y>=p.ltop*8&&p.y<=p.lbottom*8);assert.equal(p.mode,3);assert.equal(p.readmask,1);assert.equal(p.readings,1);assert.equal(p.dup,1);assert.equal(p.vx,0);assert.equal(p.vy,0);
 console.log('THUMB_WITNESS '+JSON.stringify({age:p.age,mode:p.mode,x:p.x,y:p.y,wall:p.wall,readmask:p.readmask,fuel:p.fuel,latches:p.latches,dup:p.dup,crawl:p.crawl}));
 const raw=Buffer.from((await canvas(picture)).split(',')[1],'base64'),md=await sharp(raw).metadata();assert.equal(md.width,128);assert.equal(md.height,64);
 const out=await sharp(raw).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer(),a=await sharp(raw).ensureAlpha().raw().toBuffer(),b=await sharp(out).ensureAlpha().raw().toBuffer();
 for(let y=0;y<128;y++)for(let x=0;x<256;x++)for(let q=0;q<4;q++)assert.equal(b[(y*256+x)*4+q],a[(Math.floor(y/2)*128+Math.floor(x/2))*4+q]);
 await writeFile(join(proof,'yard--pocket-wall-latch-survey.webp'),out);await writeFile(join(proof,'wall-lcd.png'),raw);await picture.page.screenshot({path:join(proof,'wall-latched-390x844.png')});
 await picture.page.locator('#cut').click();await picture.page.clock.runFor(100);assert.equal(await picture.d.val('phase'),3);await findings(picture,1,[]);assert.equal(await picture.page.evaluate(k=>localStorage.getItem(k),saveKey),null);await close(picture);
 const full=await pageFor(1280,800);await full.d.start(0);await layout(full);const first=await full.d.partial();
 await full.d.press(64);await full.d.want('pause',1);await full.d.press(32);await full.d.want('scene','levels');
 const draft=JSON.parse(await full.page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(draft.open,1);assert.equal(draft.best,0);assert.equal(draft.draft.stage,0);assert.deepEqual(draft.scores,Array(8).fill(0));assert.deepEqual(draft.fuels,Array(8).fill(0));assert(draft.draft.commands.length>0);
 await full.page.reload({waitUntil:'domcontentloaded'});for(let i=0;i<100&&!await full.d.attr('scene');i++)await full.page.clock.runFor(16);await full.d.start(0);
 const resumed=await full.d.snap();for(const k of ['readings','readmask','mode','wall','x','y','fuel','latches','dup','chain'])assert.equal(resumed[k],first[k],'retained actual '+k);
 await full.d.win('resume');let scores=[],fuels=[];
 for(let stage=0;stage<8;stage++){
  if(stage>0){await full.d.press(16);await full.d.want('scene','field');assert.equal(await full.d.val('stage'),stage);await full.d.win();}
  scores.push(await full.d.val('score'));fuels.push(await full.d.val('fuel'));
  const r=JSON.parse(await full.page.evaluate(k=>localStorage.getItem(k),saveKey));
  assert.equal(r.open,Math.min(8,stage+2));assert.equal(r.best,Math.max(...scores));assert.deepEqual(r.scores,[...scores,...Array(7-stage).fill(0)]);assert.deepEqual(r.fuels,[...fuels,...Array(7-stage).fill(0)]);assert.equal(r.draft,null);
 }
 await full.d.press(16);await full.d.want('scene','complete');await full.page.screenshot({path:join(proof,'wall-all-eight.png')});await findings(full,0,[]);await close(full);
 console.log('PASS all 8 native short wins, eight unmarked-flight fuel losses, eight two-reading unsafe losses, touch drop, no-crawl/duplicate/near/idle protection, 45s untimed actual win & loss, true cutoff, full8/save exact attached state/reopen, canonical actual LCD and silence.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true});}
