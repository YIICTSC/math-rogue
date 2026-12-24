import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {boards,start,move,rand,directions,tresDriver,tresKeys,tresSave,shortWin,shortLoss,fullWin} from './fixtures/tres-number-tile-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'tres-tiles-browser-')),out=join(work,'runner.mjs'),proof=process.env.QA_OUTPUT;
const sub='/math-rogue/',basePublic='public/arcade/tres-number-tile-merge/';
const testEntry=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {TresNumberTileMerge} from './src/mini-games/after-school-rush/pocket/tres-number-tile-merge/TresNumberTileMerge';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),untimed=q.has('untimed');",
 "window.tileProof={found:0,end:[],score:[],osc:0,media:0};",
 "const oa=AudioContext.prototype.createOscillator,mp=HTMLMediaElement.prototype.play;AudioContext.prototype.createOscillator=function(){window.tileProof.osc++;return oa.call(this)};HTMLMediaElement.prototype.play=function(){window.tileProof.media++;return mp.call(this)};",
 "function App(){const [gone,G]=useState(false),[lang,E]=useState(q.has('en')?1:2),[mono,M]=useState(q.has('mono')),[paused,P]=useState(false),[cut,C]=useState(false);const back=useRef(null);",
 "useLayoutEffect(()=>{if(gone)back.current?.focus();},[gone]);",
 "return <><aside><button id='lang' onClick={()=>E((lang+1)%3)}>LANG</button><button id='ink' onClick={()=>M(!mono)}>INK</button><button id='pause' onClick={()=>P(!paused)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></aside>",
 "{gone?<button ref={back} id='reopen' onClick={()=>G(false)}>REOPEN</button>:<div data-asr-full-player>{!short&&<button id='library-back' data-asr-library-back onClick={()=>G(true)}>BACK</button>}<TresNumberTileMerge embedded={short} paused={paused} hostOwnsDeadline={q.has('host')||untimed} hostTimedOut={cut} untimedTrial={untimed} palette={mono?'original':'pocket'} languageMode={lang===1?'ENGLISH':lang===2?'HIRAGANA':'JAPANESE'} onPlayable={()=>window.tileProof.found++} onTrialEnd={short?n=>window.tileProof.end.push(n):undefined} onScore={n=>window.tileProof.score.push(n)}/></div>}</>;}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:testEntry,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,format:'esm',platform:'browser',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/tres-number-tile-merge/'+n,[(n==='core.wasm'&&process.env.TRES_TEMP_WASM)||basePublic+n,n==='core.wasm'?'application/wasm':'text/plain']])]);
const appHtml='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>*{box-sizing:border-box}body{margin:0;background:#1a2434;color:white;min-height:100dvh}#root{min-height:100dvh;display:grid;align-content:center;justify-items:center;grid-template-columns:minmax(0,1fr);padding:0 5px}aside{position:fixed;right:0;top:0;z-index:3}#library-back{position:absolute;left:0;top:0}#root>div{min-width:0;width:100%}#reopen{min-height:44px}</style><link rel="stylesheet" href=runner.css><div id=root></div><script type=module src=runner.mjs></script>';
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(appHtml);}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+sub;
const engine=process.env.TRES_ENGINE??'chromium';const browser=engine==='webkit'?await webkit.launch():await chromium.launch({args:['--no-sandbox']});
const digest=b=>createHash('sha256').update(b).digest('hex');
const short=boards[8];
try{
 if(proof)await mkdir(proof,{recursive:true});
 async function open(width,height,flags,realTouch=false){
  const mobile=width<1000,page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});const errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes(sub)&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
  const at=new Date('2026-12-18T00:00:00Z');await page.clock.install({time:at});await page.clock.pauseAt(new Date(+at+1000));await page.goto(url+flags);
  const root=page.locator('.tres-number-tile-merge'),advance=n=>page.clock.runFor(n);
  const reach=async(fn,msg)=>{for(let i=0;i<130;i++){if(await fn())return;await advance(20);}throw Error(msg);};
  await reach(()=>root.getAttribute('data-tres-scene').then(Boolean),'native board ready');
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const lcd=root.locator('canvas');
  const hold=async mask=>{
   if(realTouch){const b=await root.locator('[data-tres-control="'+mask+'"]').boundingBox();assert(b&&b.width>=43.9&&b.height>=43.9);await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);return async()=>{};}
   await root.focus();await page.keyboard.down(tresKeys[mask]);return ()=>page.keyboard.up(tresKeys[mask]);
  };
  const g=tresDriver({host:root,hold,advance,reach});
  const state=()=>page.evaluate(()=>window.tileProof);
  const png=async()=>Buffer.from((await lcd.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
  const shot=(name)=>proof?page.screenshot({path:join(proof,name+'.png')}):Promise.resolve();
  const close=async()=>{assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.equal((await state()).osc,0);assert.equal((await state()).media,0);await page.close();};
  return {page,root,lcd,g,advance,reach,state,png,shot,close,width,height};
 }
 async function geometry(a){
  const b=await a.lcd.boundingBox();assert(b&&b.width>=62&&Math.abs(b.width/b.height-2)<.04,'2:1 real visible LCD '+JSON.stringify(b));assert(b.x>=-1&&b.y>=-1&&b.x+b.width<=a.width+1&&b.y+b.height<=a.height+1);
  if(a.width>a.height)assert(Math.abs(b.x+b.width/2-a.width/2)<2,'landscape centered');
  for(const k of [1,2,4,8,16,32]){
   const el=a.root.locator('[data-tres-control="'+k+'"]'),r=await el.boundingBox();assert(r&&r.width>=43.9&&r.height>=43.9,'touch target '+k+' '+JSON.stringify(r));
   assert(r.x>=-1&&r.y>=-1&&r.x+r.width<=a.width+1&&r.y+r.height<=a.height+1,'all controls within display');
   assert(await el.evaluate(b=>{const x=b.getBoundingClientRect();return b.contains(document.elementFromPoint(x.x+x.width/2,x.y+x.height/2));}));
  }
  const nativeSize=await a.lcd.evaluate(c=>[c.width,c.height]);assert.deepEqual(nativeSize,[128,64]);
 }
 for(const [w,h]of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
  const a=await open(w,h,'?short&host',w===320);await geometry(a);await a.g.want('phase',0);await a.g.want('left',-1);await a.g.want('level',9);
  const before=await a.g.read('board'),next=await a.g.n('next');await a.g.press(16);await a.g.want('help',1);await a.g.press(32);await a.g.want('help',0);await a.g.want('moves',0);assert.equal(await a.g.read('board'),before);
  await a.g.route(shortWin.slice(0,1));await a.g.want('lastspawn',next);await a.g.want('phase',0);
  await a.g.route(shortWin.slice(1));await a.g.want('phase',1);await a.g.want('max',5);
  const got=await a.state();assert.deepEqual([got.found,got.end],[1,[true]]);assert.equal(got.score.length,1);assert(got.score[0]>0);
  assert.equal(await a.page.evaluate(k=>localStorage.getItem(k),tresSave),null);
  await geometry(a);await a.shot(engine+'-clear-'+w+'x'+h);await a.close();
 }
 {
  const a=await open(390,844,'?short&host',engine==='chromium');await a.g.route(shortLoss);await a.g.want('phase',2);await a.g.want('legal',0);assert((await a.g.n('max'))<5);const got=await a.state();assert.deepEqual([got.found,got.end,got.score],[0,[false],[]]);await a.shot(engine+'-actual-jam');await a.close();
 }
 {
  const a=await open(390,844,'?short&untimed',engine==='chromium');await a.g.route(shortWin.slice(0,2));await a.advance(44_000);await a.g.want('phase',0);await a.g.want('left',-1);await a.g.want('untimed',1);assert((await a.g.n('age'))>1250);
  await a.g.route(shortWin.slice(2));await a.g.want('phase',1);assert.deepEqual((await a.state()).end,[true]);await a.shot(engine+'-actual-delayed-win');await a.close();
  const b=await open(844,390,'?short&host');await b.advance(19_000);await b.g.want('phase',0);await b.page.locator('#cut').click();await b.advance(45);await b.g.want('phase',3);await b.g.want('cut',1);assert.deepEqual((await b.state()).end,[]);await b.close();
  const c=await open(844,390,'?short');await c.advance(18_400);await c.g.want('phase',3);await c.g.want('cut',0);assert.deepEqual((await c.state()).end,[false]);await c.close();
 }
 // Genuine real LCD: two legal single-square shifts, no completed target, fresh trailing-edge tile.
 {
  const a=await open(844,390,'?short&host');await a.g.route(shortWin.slice(0,2));await a.g.want('phase',0);await a.g.want('moves',2);assert((await a.g.n('max'))<5);
  const state=shortWin.slice(0,2).reduce((o,k)=>move(o,k),start(short));
  await a.g.want('board',state.board.join(','));await a.g.want('spawn',state.spawn);await a.g.want('lastspawn',state.lastSpawn);
  const kana=await a.png(),image=await sharp(kana).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  const meta=await sharp(image).metadata();assert.deepEqual([meta.width,meta.height],[256,128]);
  const released=await readFile('public/sprites/after-school-rush/gameplay-thumbs/lab--pocket-tres-number-tile-merge.webp').catch(e=>{if(e.code==='ENOENT')return null;throw e});
  if(released){const boardPixels=b=>sharp(b).extract({left:0,top:0,width:128,height:128}).removeAlpha().raw().toBuffer();assert.deepEqual(await boardPixels(image),await boardPixels(released),'actual numeric board pixels match');if(engine==='chromium')assert.deepEqual(image,released,'exact Chromium pixels and WebP');}
  await a.page.locator('#lang').click();await a.advance(45);await a.g.want('language','JAPANESE');const ja=await a.png();assert.notEqual(digest(kana),digest(ja),'kanji and kana actually change the LCD');
  await a.page.locator('#lang').click();await a.advance(45);await a.g.want('language','ENGLISH');const en=await a.png();assert.notEqual(digest(ja),digest(en),'English actually changes the LCD');
  await a.page.locator('#ink').click();await a.advance(45);await a.g.want('palette','original');assert.notEqual(digest(en),digest(await a.png()),'distinct monochrome LCD');
  if(proof){await writeFile(join(proof,'lab--pocket-tres-number-tile-merge.webp'),image);await a.shot(engine+'-actual-partial');}
  console.log('Actual two-slide WebP '+image.length+' bytes SHA256 '+digest(image)+' at '+JSON.stringify({board:state.board,spawn:state.spawn,moves:state.moves,max:Math.max(...state.board)}));
  await a.close();
 }
 {
  const a=await open(844,390,'?en');await a.g.want('scene','title');await geometry(a);await a.g.press(16);await a.g.want('scene','levels');await a.g.want('stage',0);await a.g.press(16);await a.g.want('scene','field');
  await a.g.press(64);await a.g.want('pause',1);const before=await a.g.n('age');await a.advance(750);assert.equal(await a.g.n('age'),before);await a.g.press(64);await a.g.want('pause',0);
  await a.g.route(fullWin);await a.g.want('phase',1);const score=await a.g.n('score');assert(score>0);
  const stored=()=>a.page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),tresSave);const record=await stored();assert.deepEqual(record,{open:2,best:score,cleared:1,endlessBest:0,endlessRuns:0});assert.equal((await a.state()).score[0],score);
  await a.page.locator('#library-back').click();await a.page.locator('#reopen').waitFor();assert.equal(await a.page.evaluate(()=>document.activeElement?.id),'reopen');await a.page.locator('#reopen').click();await a.g.want('scene','title');await a.g.want('open',2);
  await a.page.reload();await a.g.want('scene','title');await a.g.want('open',2);await a.g.press(16);await a.g.want('stage',1);await a.g.press(16);await a.g.want('scene','field');
  await a.g.route(boards[1].loss);await a.g.want('phase',2);assert.deepEqual(await stored(),record,'failed challenge cannot inflate score or unlock');
  await a.g.press(32);await a.g.want('scene','levels');await a.g.press(2);await a.g.want('stage',8);await a.g.press(16);await a.g.want('scene','field');await a.g.want('target',0);await a.g.want('empty',7);
  const firstEndless=await a.g.read('board');let rng=150784;
  for(let i=0;i<250&&(await a.g.n('phase'))===0;i++){
   const mask=await a.g.n('legal'),choices=directions.filter(k=>k&mask);assert(choices.length);rng=rand(rng);await a.g.press(choices[rng%choices.length]);}
  await a.g.want('phase',2);await a.g.want('legal',0);const endless=await a.g.n('score'),after=await stored();assert(endless>0);assert.deepEqual(after,{...record,best:Math.max(record.best,endless),endlessBest:endless,endlessRuns:1});
  await a.g.press(16);await a.g.want('phase',0);assert.notEqual(await a.g.read('board'),firstEndless,'different deterministic endless deal after completion');
  await a.shot(engine+'-actual-endless-replay');await a.close();
 }
 console.log('PASS '+engine+': five displays and actual controls, 12 tile versus true jam, no-clock late clear, two clocks, 3-language numeric LCD, mono/pocket, full challenge win, reopen and loss isolation, complete endless and new deal, original silence.');
}finally{await browser.close();server.close();await rm(work,{recursive:true,force:true});}
