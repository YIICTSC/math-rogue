import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {glimmerDriver} from './fixtures/hidden-glimmer-driver.mjs';

const tmp=await mkdtemp(join(tmpdir(),'glimmer-browser-')),proof=process.env.GLIMMER_PROOF??'glimmer-browser-proof',engine=process.env.GLIMMER_ENGINE??'chromium';
await mkdir(proof,{recursive:true});
const src=[
 "import React,{useState,useLayoutEffect,useRef} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {HiddenGlimmerSurvey} from './src/mini-games/after-school-rush/pocket/hidden-glimmer-survey/HiddenGlimmerSurvey';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),variant=Number(q.get('variant')??0),untimed=q.has('untimed'),host=q.has('host');",
 "window.glimmerProof={found:0,ends:[],scores:[],audio:0};const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.glimmerProof.audio++;return original.apply(this,a)};for(const c of [window.OscillatorNode,window.AudioBufferSourceNode])if(c){const start=c.prototype.start;c.prototype.start=function(...a){window.glimmerProof.audio++;return start.apply(this,a)}};",
 "function App(){const [lang,L]=useState(0),[pal,P]=useState(false),[pause,S]=useState(false),[cut,C]=useState(false),b=useRef(null);",
 "useLayoutEffect(()=>b.current?.focus(),[]);",
 "return <><div className='qa-tools'><button id='lang' onClick={()=>L((lang+1)%3)}>LANG</button><button id='ink' onClick={()=>P(!pal)}>INK</button><button id='pause' onClick={()=>S(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button ref={b} id='back' data-asr-library-back>Back</button>}<HiddenGlimmerSurvey embedded={short} paused={pause} hostOwnsDeadline={host} hostTimedOut={cut} untimedTrial={untimed} trialVariant={variant} palette={pal?'pocket':'original'} languageMode={['JAPANESE','ENGLISH','HIRAGANA'][lang]} onPlayable={()=>window.glimmerProof.found++} onTrialEnd={short?(x)=>window.glimmerProof.ends.push(x):undefined} onScore={n=>window.glimmerProof.scores.push(n)} /></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:join(tmp,'runner.mjs'),platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify('/math-rogue/')},logLevel:'warning'});
const sub='/math-rogue/',folder='public/arcade/hidden-glimmer-survey/';
const files=new Map([[sub+'runner.mjs',[join(tmp,'runner.mjs'),'text/javascript']],[sub+'runner.css',[join(tmp,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/hidden-glimmer-survey/'+n,[(n==='core.wasm'&&process.env.GLIMMER_TEMP_WASM)||folder+n,n==='core.wasm'?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#17212b;color:#e7eee8}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script></html>')}
 const entry=files.get(url.pathname);if(!entry){res.statusCode=404;return res.end('missing')}
 try{res.setHeader('Content-Type',entry[1]);res.end(await readFile(entry[0]))}catch{res.statusCode=404;res.end('missing')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
const saveKey='learning-rogue:hidden-glimmer-survey:v1';
try{
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function pageFor(w,h,flags=''){
  const touch=w<1000,context=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,locale:'ja-JP'});
  const page=await context.newPage(),errs=[];page.on('pageerror',e=>errs.push(e.message));
  const when=new Date('2026-12-25T00:00:00Z');
  await page.clock.install({time:when});await page.clock.pauseAt(new Date(when.getTime()+1000));await page.goto(base+flags);
  const root=page.locator('.hidden-glimmer-survey');
  for(let i=0;i<100&&!await root.getAttribute('data-glimmer-scene');i++)await page.clock.runFor(16);
  assert(await root.getAttribute('data-glimmer-scene'),'native scene is mounted');
  await page.evaluate(()=>document.fonts.ready.then(()=>true));if(flags.includes('short'))await root.focus();
  const driver=glimmerDriver(page,root,{touch});
  return {context,page,root,d:driver,errs,w,h,touch};
 }
 async function layout(t){
  const {root,w,h}=t,lcd=root.locator('canvas'),r=await lcd.boundingBox();
  assert(r&&Math.abs(r.width/r.height-2)<.02&&r.width>=64&&r.x>=-1&&r.y>=-1&&r.x+r.width<=w+1&&r.y+r.height<=h+1,'2:1 real LCD visible '+JSON.stringify(r));
  const fits=await root.locator('figcaption').evaluate(el=>el.scrollHeight<=el.clientHeight+1);assert(fits,'lower guide fits the fixed height');
  const buttons=await root.locator('[data-glimmer-control]').evaluateAll(bs=>bs.map(b=>{const a=b.getBoundingClientRect();return {bit:b.dataset.glimmerControl,x:a.x,y:a.y,w:a.width,h:a.height}}));
  assert(buttons.some(b=>b.bit==='16')&&buttons.some(b=>b.bit==='32'));
  for(const b of buttons.filter(x=>x.bit!=='64'))assert(b.w>=44&&b.h>=44&&b.x>=-1&&b.y>=-1&&b.x+b.w<=w+1&&b.y+b.h<=h+1,'real visible minimum target '+JSON.stringify(b));
 }
 async function findings(t,found,ends){assert.deepEqual(await t.page.evaluate(()=>({found:window.glimmerProof.found,ends:window.glimmerProof.ends,audio:window.glimmerProof.audio})),{found,ends,audio:0});assert.deepEqual(t.errs,[])}
 async function close(t){await t.context.close()}
 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 async function canvas(t){return t.root.locator('canvas').evaluate(c=>c.toDataURL('image/png'));}
 async function noLeak(t){for(const k of ['row0','row1','row2','row3','mark0','mark1','mark2','mark3','pendingid'])assert.equal(await t.d.attr(k),null,'private token mapping must not leak into DOM');}
 for(let i=0;i<sizes.length;i++){
  const [w,h]=sizes[i],t=await pageFor(w,h,'?short&host&variant='+i);await layout(t);await noLeak(t);
  await t.d.press(32);await findings(t,0,[]);assert.equal(await t.d.val('left'),-1);
  await t.page.locator('#pause').click();await t.page.clock.runFor(34);const age=await t.d.val('age'),ja=await canvas(t);
  await t.page.locator('#lang').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('language'),'en');const en=await canvas(t);assert.notEqual(ja,en);await layout(t);
  await t.page.locator('#lang').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('language'),'kana');const kana=await canvas(t);assert.notEqual(ja,kana);assert.notEqual(en,kana);await layout(t);assert.equal(await t.d.val('age'),age);
  await t.page.locator('#lang').click();await t.page.locator('#ink').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('palette'),'pocket');assert.notEqual(ja,await canvas(t));
  await t.page.locator('#pause').click();await t.page.clock.runFor(34);await t.root.focus();await t.d.win();await findings(t,1,[true]);
  await t.page.screenshot({path:join(proof,'clear-'+w+'x'+h+'.png')});await close(t);console.log('PASS real observed-clue win in three languages, both palettes, common cabinet '+w+'x'+h);
 }
 for(let v=0;v<8;v++){
  if(v>=5){const t=await pageFor(844,390,'?short&host&variant='+v);await t.d.win();await findings(t,1,[true]);await close(t);}
  const t=await pageFor(844,390,'?short&host&variant='+v);await t.d.lose();await findings(t,1,[false]);assert.equal(await t.d.val('reason'),1);await close(t);
 }
 const stale=await pageFor(390,844,'?short&host&variant=2');await stale.d.stale();assert.equal(await stale.d.val('epoch'),2);assert.equal(await stale.d.val('seals'),1);await stale.d.win();await findings(stale,1,[true]);await close(stale);
 const dup=await pageFor(390,844,'?short&host&variant=3');await dup.d.duplicate();assert.equal(await dup.d.val('records'),1);await dup.d.win();await findings(dup,1,[true]);await close(dup);
 const early=await pageFor(1280,800,'?short&host');await early.d.press(2);await early.d.press(8);await early.d.press(32);assert.equal(await early.d.val('accepted'),0);await noLeak(early);
 await early.page.locator('#cut').click();await early.page.clock.runFor(100);assert.equal(await early.d.val('phase'),3);await findings(early,0,[]);await close(early);
 const rapid=await pageFor(844,390,'?short&host');
 for(let k=0;k<3;k++){await rapid.d.press(2);await rapid.d.press(16);for(let j=0;j<4&&await rapid.d.val('pending');j++)await rapid.d.press(16);await rapid.d.settle();}
 assert.equal(await rapid.d.val('phase'),2);assert.equal(await rapid.d.val('records'),0);assert.equal(await rapid.d.val('accepted'),3);await findings(rapid,1,[false]);await close(rapid);
 const long=await pageFor(390,844,'?short&host&untimed');await long.page.locator('#cut').click();await long.page.clock.runFor(34);assert.equal(await long.d.val('cut'),0);await long.d.frame(2700);await findings(long,0,[]);assert.equal(await long.d.val('phase'),0);await long.d.win();await findings(long,1,[true]);assert(await long.d.val('age')>2700);await close(long);
 const longLoss=await pageFor(844,390,'?short&host&untimed&variant=5');await longLoss.d.frame(2700);await longLoss.d.lose();await findings(longLoss,1,[false]);await close(longLoss);
 const own=await pageFor(390,844,'?short');await own.d.frame(1810);assert.equal(await own.d.val('phase'),3);assert.equal(await own.d.val('reason'),3);await findings(own,0,[]);await close(own);
 // Canonical real half-clue after one independent successful registration. 
 const picture=await pageFor(390,844,'?short&host');await picture.page.locator('#ink').click();await picture.page.clock.runFor(34);await picture.root.focus();
 const p1=await picture.d.record(),p2=await picture.d.observed();await picture.d.choose(p2.row,p2.mark);assert.equal(await picture.d.val('records'),1);assert.equal(await picture.d.val('kind'),2);assert.equal(await picture.d.val('clue-row'),-1);assert.equal(await picture.d.val('clue-mark'),p2.mark);assert.notEqual(p1.mark,p2.mark);await noLeak(picture);
 console.log('THUMB_WITNESS '+JSON.stringify({age:await picture.d.val('age'),records:1,recorded:p1.mark,next:p2.mark,row:p2.row,clueKind:2,pending:0}));
 const raw=Buffer.from((await canvas(picture)).split(',')[1],'base64'),md=await sharp(raw).metadata();assert.equal(md.width,128);assert.equal(md.height,64);
 const out=await sharp(raw).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer(),a=await sharp(raw).ensureAlpha().raw().toBuffer(),b=await sharp(out).ensureAlpha().raw().toBuffer();
 for(let y=0;y<128;y++)for(let x=0;x<256;x++)for(let q=0;q<4;q++)assert.equal(b[(y*256+x)*4+q],a[(Math.floor(y/2)*128+Math.floor(x/2))*4+q]);
 await writeFile(join(proof,'lab--pocket-hidden-glimmer-survey.webp'),out);await writeFile(join(proof,'glimmer-lcd.png'),raw);await picture.page.screenshot({path:join(proof,'glimmer-observe-390x844.png')});
 await picture.page.locator('#cut').click();await picture.page.clock.runFor(100);assert.equal(await picture.d.val('phase'),3);await findings(picture,1,[]);assert.equal(await picture.page.evaluate(k=>localStorage.getItem(k),saveKey),null);await close(picture);
 const full=await pageFor(844,390);await full.d.start(0);await layout(full);await full.d.mistake();await full.d.record();const oldAge=await full.d.val('age'),oldCount=await full.d.val('records');
 await full.d.press(64);await full.d.want('pause',1);await full.d.press(32);await full.d.want('scene','levels');const draft=JSON.parse(await full.page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(draft.draft.stage,0);assert.equal(draft.open,1);assert.equal(draft.best,0);assert.deepEqual(draft.accuracy,Array(8).fill(0));assert(draft.draft.commands.length);
 await full.page.reload({waitUntil:'domcontentloaded'});for(let i=0;i<100&&!await full.d.attr('scene');i++)await full.page.clock.runFor(16);await full.d.start(0);assert.equal(await full.d.val('records'),oldCount);assert.equal(await full.d.val('misses'),1);assert(await full.d.val('age')>=oldAge);await full.d.win();
 const first=JSON.parse(await full.page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(first.accuracy[0],75);assert.equal(first.best,await full.d.val('score'));
 await full.d.press(32);await full.d.want('scene','levels');await full.d.press(16);await full.d.want('scene','field');await full.d.win();
 const better=JSON.parse(await full.page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(better.accuracy[0],100);assert(better.best>first.best);
 let scores=[];for(let stage=0;stage<8;stage++){
  if(stage>0){await full.d.press(16);await full.d.want('scene','field');assert.equal(await full.d.val('stage'),stage);await full.d.win();}
  scores.push(await full.d.val('score'));const r=JSON.parse(await full.page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(r.open,Math.min(8,stage+2));assert.equal(r.best,Math.max(...scores));assert.deepEqual(r.scores,[...scores,...Array(7-stage).fill(0)]);assert.deepEqual(r.accuracy,[...Array(stage+1).fill(100),...Array(7-stage).fill(0)]);assert.equal(await full.d.val('best-accuracy'),100);assert.equal(r.draft,null);
 }
 await full.d.press(16);await full.d.want('scene','complete');await full.page.screenshot({path:join(proof,'glimmer-all-eight.png')});await findings(full,0,[]);await close(full);
 console.log('PASS all 8 true short clears and seal losses, changed hidden rows/stale clue, exclusive pending, duplicate prevention, no idle qualification, untimed late win/loss, host and own cut, full 8 save/reopen, actual nearest 2x thumbnail and silence.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true});}
