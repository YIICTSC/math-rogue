import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {boards,lewordDriver,lewordKeys,lewordSave,wordsFor,solutionIndex} from './fixtures/leword-vocabulary-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'leword-browser-')),out=join(work,'runner.mjs'),proof=process.env.QA_OUTPUT;
const sub='/math-rogue/',basePublic='public/arcade/leword-vocabulary/';
const testEntry=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {LewordVocabulary} from './src/mini-games/after-school-rush/pocket/leword-vocabulary/LewordVocabulary';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),untimed=q.has('untimed');",
 "window.wordProof={found:0,end:[],score:[],osc:0,media:0};",
 "const oa=AudioContext.prototype.createOscillator,mp=HTMLMediaElement.prototype.play;AudioContext.prototype.createOscillator=function(){window.wordProof.osc++;return oa.call(this)};HTMLMediaElement.prototype.play=function(){window.wordProof.media++;return mp.call(this)};",
 "function App(){const [gone,G]=useState(false),[lang,E]=useState(q.has('en')?1:2),[mono,M]=useState(q.has('mono')),[paused,P]=useState(false),[cut,C]=useState(false);const back=useRef(null);",
 "useLayoutEffect(()=>{if(gone)back.current?.focus();},[gone]);",
 "return <><aside><button id='lang' onClick={()=>E((lang+1)%3)}>LANG</button><button id='ink' onClick={()=>M(!mono)}>INK</button><button id='pause' onClick={()=>P(!paused)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></aside>",
 "{gone?<button ref={back} id='reopen' onClick={()=>G(false)}>REOPEN</button>:<div data-asr-full-player>{!short&&<button id='library-back' data-asr-library-back onClick={()=>G(true)}>BACK</button>}<LewordVocabulary embedded={short} paused={paused} hostOwnsDeadline={q.has('host')||untimed} hostTimedOut={cut} trialSeed={1} untimedTrial={untimed} palette={mono?'original':'pocket'} languageMode={lang===1?'ENGLISH':lang===2?'HIRAGANA':'JAPANESE'} onPlayable={()=>window.wordProof.found++} onTrialEnd={short?n=>window.wordProof.end.push(n):undefined} onScore={n=>window.wordProof.score.push(n)}/></div>}</>;}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:testEntry,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,format:'esm',platform:'browser',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/leword-vocabulary/'+n,[(n==='core.wasm'&&process.env.LEWORD_TEMP_WASM)||basePublic+n,n==='core.wasm'?'application/wasm':'text/plain']])]);
const appHtml='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>*{box-sizing:border-box}body{margin:0;background:#1a2434;color:white;min-height:100dvh}#root{min-height:100dvh;display:grid;align-content:center;justify-items:center;grid-template-columns:minmax(0,1fr);padding:0 5px}aside{position:fixed;right:0;top:0;z-index:3}#library-back{position:absolute;left:0;top:0}#root>div{min-width:0;width:100%}#reopen{min-height:44px}</style><link rel="stylesheet" href=runner.css><div id=root></div><script type=module src=runner.mjs></script>';
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(appHtml);}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+sub;
const engine=process.env.LEWORD_ENGINE??'chromium';const browser=engine==='webkit'?await webkit.launch():await chromium.launch({args:['--no-sandbox']});
const digest=b=>createHash('sha256').update(b).digest('hex');
const short=wordsFor(8,false),target=solutionIndex(8,1);
try{
 if(proof)await mkdir(proof,{recursive:true});
 async function open(width,height,flags,realTouch=false){
  const mobile=width<1000,page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});const errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes(sub)&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
  const at=new Date('2026-12-18T00:00:00Z');await page.clock.install({time:at});await page.clock.pauseAt(new Date(+at+1000));await page.goto(url+flags);
  const root=page.locator('.leword-vocabulary'),advance=n=>page.clock.runFor(n);
  const reach=async(fn,msg)=>{for(let i=0;i<130;i++){if(await fn())return;await advance(20);}throw Error(msg);};
  await reach(async()=>await root.isVisible()&&(await root.getAttribute('data-leword-scene'))!==null,'native board ready');
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const lcd=root.locator('canvas');
  const hold=async mask=>{
   if(realTouch){const b=await root.locator('[data-leword-control="'+mask+'"]').boundingBox();assert(b&&b.width>=43.9&&b.height>=43.9);await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);return async()=>{};}
   await root.focus();const key=lewordKeys[mask]??'p';await page.keyboard.down(key);return ()=>page.keyboard.up(key);
  };
  const g=lewordDriver({host:root,hold,advance,reach});
  const state=()=>page.evaluate(()=>window.wordProof);
  const png=async()=>Buffer.from((await lcd.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
  const shot=(name)=>proof?page.screenshot({path:join(proof,name+'.png')}):Promise.resolve();
  const close=async()=>{assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.equal((await state()).osc,0);assert.equal((await state()).media,0);await page.close();};
  return {page,root,lcd,g,advance,reach,state,png,shot,close,width,height};
 }
 async function geometry(a){
  const b=await a.lcd.boundingBox();assert(b&&b.width>=62&&Math.abs(b.width/b.height-2)<.04,'2:1 real visible LCD '+JSON.stringify(b));assert(b.x>=-1&&b.y>=-1&&b.x+b.width<=a.width+1&&b.y+b.height<=a.height+1);
  if(a.width>a.height)assert(Math.abs(b.x+b.width/2-a.width/2)<2,'landscape centered');
  for(const k of [1,2,4,8,16,32]){
   const el=a.root.locator('[data-leword-control="'+k+'"]'),r=await el.boundingBox();assert(r&&r.width>=43.9&&r.height>=43.9,'touch target '+k+' '+JSON.stringify(r));
   assert(r.x>=-1&&r.y>=-1&&r.x+r.width<=a.width+1&&r.y+r.height<=a.height+1,'all controls within display');
   assert(await el.evaluate(b=>{const x=b.getBoundingClientRect();return b.contains(document.elementFromPoint(x.x+x.width/2,x.y+x.height/2));}));
  }
  const nativeSize=await a.lcd.evaluate(c=>[c.width,c.height]);assert.deepEqual(nativeSize,[128,64]);
 }
 for(const [w,h]of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
  const a=await open(w,h,'?short&host',w===320);await geometry(a);await a.g.want('phase',0);await a.g.want('left',-1);await a.g.want('level',8);await a.g.want('english',0);
  await a.g.press(32);await a.g.want('help',1);await a.g.press(16);await a.g.want('help',0);await a.g.want('accepted',0);
  await a.g.win();const got=await a.state();assert.deepEqual([got.found,got.end],[1,[true]]);assert.equal(got.score.length,1);assert(got.score[0]>0);await a.g.want('turn',2);
  assert.equal(await a.page.evaluate(k=>localStorage.getItem(k),lewordSave),null);
  await geometry(a);await a.shot(engine+'-clear-'+w+'x'+h);await a.close();
 }
 {
  const a=await open(390,844,'?short&host',engine==='chromium');const bad=String.fromCodePoint(Number((await a.g.read('keys')).split(',')[0])).repeat(5);
  await a.g.guess(bad);await a.g.want('invalid',1);await a.g.want('turn',0);assert.equal((await a.state()).found,0);
  for(let i=0;i<5;i++)await a.g.press(32);await a.g.want('len',0);await a.g.lose();await a.g.want('phase',2);await a.g.want('turn',3);
  const got=await a.state();assert.deepEqual([got.found,got.end,got.score],[1,[false],[]]);await a.shot(engine+'-actual-attempts-loss');await a.close();
 }
 {
  const a=await open(390,844,'?short&untimed',engine==='chromium');await a.g.guess(short[(target+1)%6]);await a.g.want('turn',1);const before=await a.g.read('history');
  await a.advance(45_000);await a.g.want('phase',0);await a.g.want('left',-1);await a.g.want('untimed',1);assert.equal(await a.g.read('history'),before);
  await a.g.guess(short[target]);await a.g.want('phase',1);assert.deepEqual((await a.state()).end,[true]);await a.shot(engine+'-actual-delayed-win');await a.close();
  const b=await open(844,390,'?short&host');await b.g.type(short[target].slice(0,3));await b.g.want('len',3);await b.page.locator('#cut').click();await b.advance(45);await b.g.want('phase',3);await b.g.want('cut',1);assert.deepEqual((await b.state()).end,[]);assert.equal((await b.state()).found,0);await b.close();
 }
 // Genuine partial entry and a prior real non-winning guess with exact + displaced marks.
 {
  const a=await open(844,390,'?short&host');await a.g.guess(short[(target+1)%6]);await a.g.want('turn',1);await a.g.type(short[target].slice(0,2));await a.g.want('len',2);await a.g.want('phase',0);
  const marks=(await a.g.read('marks')).split(',').map(Number);assert(marks.slice(0,5).includes(2)&&marks.slice(0,5).includes(1));assert.equal(await a.g.n('score'),0);assert.equal((await a.state()).end.length,0);
  const kana=await a.png(),image=await sharp(kana).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer(),meta=await sharp(image).metadata();assert.deepEqual([meta.width,meta.height],[256,128]);
  const released=await readFile('public/sprites/after-school-rush/gameplay-thumbs/lab--pocket-leword-vocabulary.webp').catch(e=>{if(e.code==='ENOENT')return null;throw e});
  if(released){if(engine==='chromium')assert.deepEqual(image,released,'exact Chromium actual LCD');
   else{const a=await sharp(image).removeAlpha().raw().toBuffer(),b=await sharp(released).removeAlpha().raw().toBuffer();let same=0;for(let i=0;i<a.length;i+=3)if(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2])same++;assert(same/(a.length/3)>.70,'WebKit preserves the real board despite font rasterization');}}
  await a.page.locator('#lang').click();await a.advance(45);await a.g.want('language','JAPANESE');const ja=await a.png();assert.notEqual(digest(kana),digest(ja));
  await a.page.locator('#ink').click();await a.advance(45);await a.g.want('palette','original');assert.notEqual(digest(ja),digest(await a.png()));
  if(proof){await writeFile(join(proof,'lab--pocket-leword-vocabulary.webp'),image);await a.shot(engine+'-actual-partial');}
  console.log('Actual lexical WebP '+image.length+' bytes SHA256 '+digest(image)+'; marks '+marks.slice(0,5).join(',')+'; active partial state');
  await a.close();
 }
 {
  const a=await open(844,390,'?en');await a.g.want('scene','title');await geometry(a);await a.g.press(16);await a.g.want('scene','levels');await a.g.want('stage',0);await a.g.press(16);await a.g.want('scene','field');await a.g.want('english',1);
  assert((await a.g.read('keys')).split(',').every(x=>Number(x)>=97&&Number(x)<=122));
  await a.g.press(64);await a.g.want('pause',1);const before=await a.g.read('current');await a.g.press(16);assert.equal(await a.g.read('current'),before);await a.g.press(64);await a.g.want('pause',0);
  const stored=()=>a.page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),lewordSave);
  await a.g.win(0,true,1);const score=await a.g.n('score');await a.g.want('phase',1);const record=await stored();assert.deepEqual(record,{open:2,best:score,cleared:1,plays:1});assert.equal((await a.state()).score[0],score);
  await a.page.locator('#library-back').click();await a.page.locator('#reopen').waitFor();assert.equal(await a.page.evaluate(()=>document.activeElement?.id),'reopen');await a.page.locator('#reopen').click();await a.g.want('scene','title');await a.g.want('open',2);
  await a.page.reload();await a.g.want('scene','title');await a.g.want('open',2);await a.g.press(16);await a.g.want('stage',1);await a.g.press(16);await a.g.want('scene','field');
  await a.g.lose(1,true,2);await a.g.want('phase',2);assert.deepEqual(await stored(),{...record,plays:2},'genuine failed round must not unlock or inflate best');
  await a.g.press(16);await a.g.want('scene','field');await a.g.win(1,true,3);await a.g.want('phase',1);assert.equal((await stored()).open,3);await a.shot(engine+'-full-progress');await a.close();
 }
 console.log('PASS '+engine+' real letter entry, exact/displaced/absent clues, duplicate accounting, invalid words, native exhaustion, timed host cut / delayed untimed, full save and Return, all three language modes, 5 responsive 2:1 cabinets, intentional silence.');
}finally{await browser.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
