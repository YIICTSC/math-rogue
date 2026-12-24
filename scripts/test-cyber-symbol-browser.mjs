import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {boards,solve,driver,cyberKeys,cyberSave,cyberThumbInputs} from './fixtures/cyber-grid-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'cyber-grid-browser-')),out=join(work,'runner.mjs'),proof=process.env.QA_OUTPUT;
const sub='/math-rogue/',basePublic='public/arcade/cyber-symbol-grid/';
const testEntry=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {CyberSymbolGrid} from './src/mini-games/after-school-rush/pocket/cyber-symbol-grid/CyberSymbolGrid';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),untimed=q.has('untimed');",
 "window.gridProof={found:0,end:[],score:[],osc:0,media:0};",
 "const oa=AudioContext.prototype.createOscillator,mp=HTMLMediaElement.prototype.play;AudioContext.prototype.createOscillator=function(){window.gridProof.osc++;return oa.call(this)};HTMLMediaElement.prototype.play=function(){window.gridProof.media++;return mp.call(this)};",
 "function App(){const [gone,G]=useState(false),[en,E]=useState(q.has('en')),[mono,M]=useState(q.has('mono')),[paused,P]=useState(false),[cut,C]=useState(false);const back=useRef(null);",
 "useLayoutEffect(()=>{if(gone)back.current?.focus();},[gone]);",
 "return <><aside><button id='lang' onClick={()=>E(!en)}>LANG</button><button id='ink' onClick={()=>M(!mono)}>INK</button><button id='pause' onClick={()=>P(!paused)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></aside>",
 "{gone?<button ref={back} id='reopen' onClick={()=>G(false)}>REOPEN</button>:<div data-asr-full-player>{!short&&<button id='library-back' data-asr-library-back onClick={()=>G(true)}>BACK</button>}<CyberSymbolGrid embedded={short} paused={paused} hostOwnsDeadline={q.has('host')||untimed} hostTimedOut={cut} untimedTrial={untimed} palette={mono?'original':'pocket'} languageMode={en?'ENGLISH':'HIRAGANA'} onPlayable={()=>window.gridProof.found++} onTrialEnd={short?n=>window.gridProof.end.push(n):undefined} onScore={n=>window.gridProof.score.push(n)}/></div>}</>;}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:testEntry,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,format:'esm',platform:'browser',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/cyber-symbol-grid/'+n,[(n==='core.wasm'&&process.env.CYBER_TEMP_WASM)||basePublic+n,n==='core.wasm'?'application/wasm':'text/plain']])]);
const appHtml='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>*{box-sizing:border-box}body{margin:0;background:#1a2434;color:white;min-height:100dvh}#root{min-height:100dvh;display:grid;align-content:center;justify-items:center;grid-template-columns:minmax(0,1fr);padding:0 5px}aside{position:fixed;right:0;top:0;z-index:3}#library-back{position:absolute;left:0;top:0}#root>div{min-width:0;width:100%}#reopen{min-height:44px}</style><link rel="stylesheet" href=runner.css><div id=root></div><script type=module src=runner.mjs></script>';
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(appHtml);}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+sub;
const engine=process.env.CYBER_ENGINE??'chromium';const browser=engine==='webkit'?await webkit.launch():await chromium.launch({args:['--no-sandbox']});
const digest=b=>createHash('sha256').update(b).digest('hex');
const short=boards[10];
try{
 if(proof)await mkdir(proof,{recursive:true});
 async function open(width,height,flags,realTouch=false){
  const mobile=width<1000,page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});const errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes(sub)&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
  const at=new Date('2026-12-18T00:00:00Z');await page.clock.install({time:at});await page.clock.pauseAt(new Date(+at+1000));await page.goto(url+flags);
  const root=page.locator('.cyber-symbol-grid'),advance=n=>page.clock.runFor(n);
  const reach=async(fn,msg)=>{for(let i=0;i<130;i++){if(await fn())return;await advance(20);}throw Error(msg);};
  await reach(()=>root.getAttribute('data-cyber-scene').then(Boolean),'native board ready');
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const lcd=root.locator('canvas');
  const hold=async mask=>{
   if(realTouch){const b=await root.locator('[data-cyber-control="'+mask+'"]').boundingBox();assert(b&&b.width>=43.9&&b.height>=43.9);await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);return async()=>{};}
   await root.focus();await page.keyboard.down(cyberKeys[mask]);return ()=>page.keyboard.up(cyberKeys[mask]);
  };
  const g=driver({host:root,hold,advance,reach});
  const state=()=>page.evaluate(()=>window.gridProof);
  const png=async()=>Buffer.from((await lcd.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
  const shot=(name)=>proof?page.screenshot({path:join(proof,name+'.png')}):Promise.resolve();
  const close=async()=>{assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.equal((await state()).osc,0);assert.equal((await state()).media,0);await page.close();};
  return {page,root,lcd,g,advance,reach,state,png,shot,close,width,height};
 }
 async function geometry(a){
  const b=await a.lcd.boundingBox();assert(b&&b.width>=62&&Math.abs(b.width/b.height-2)<.04,'2:1 real visible LCD '+JSON.stringify(b));assert(b.x>=-1&&b.y>=-1&&b.x+b.width<=a.width+1&&b.y+b.height<=a.height+1);
  if(a.width>a.height)assert(Math.abs(b.x+b.width/2-a.width/2)<2,'landscape centered');
  for(const k of [1,2,4,8,16,32]){
   const el=a.root.locator('[data-cyber-control="'+k+'"]'),r=await el.boundingBox();assert(r&&r.width>=43.9&&r.height>=43.9,'touch target '+k+' '+JSON.stringify(r));
   assert(r.x>=-1&&r.y>=-1&&r.x+r.width<=a.width+1&&r.y+r.height<=a.height+1,'all controls within display');
   assert(await el.evaluate(b=>{const x=b.getBoundingClientRect();return b.contains(document.elementFromPoint(x.x+x.width/2,x.y+x.height/2));}));
  }
  const nativeSize=await a.lcd.evaluate(c=>[c.width,c.height]);assert.deepEqual(nativeSize,[128,64]);
 }
 for(const [w,h]of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
  const a=await open(w,h,'?short&host',w===320);await geometry(a);await a.g.want('phase',0);await a.g.want('left',-1);await a.g.want('axis',0);
  await a.g.press(32);await a.g.want('review',1);await a.g.press(16);await a.g.want('count',0);await a.g.press(32);await a.g.want('review',0);
  await a.g.route(solve(short));await a.g.want('phase',1);await a.g.want('mask',3);assert((await a.g.n('score'))>=180);
  const got=await a.state();assert.deepEqual([got.found,got.end],[1,[true]]);assert.equal(got.score.length,1);
  assert.equal(await a.page.evaluate(k=>localStorage.getItem(k),cyberSave),null);
  await a.shot(engine+'-clear-'+w+'x'+h);await a.close();
 }
 {
  const a=await open(390,844,'?short&host',engine==='chromium');await a.g.route(solve(short,'loss'));await a.g.want('phase',2);assert((await a.g.n('matched'))<180);const got=await a.state();assert.deepEqual([got.found,got.end,got.score],[0,[false],[]]);await a.shot(engine+'-actual-loss');await a.close();
 }
 {
  const a=await open(390,844,'?short&untimed',engine==='chromium');await a.advance(44_000);await a.g.want('phase',0);await a.g.want('left',-1);await a.g.want('untimed',1);assert((await a.g.n('age'))>1250);
  await a.g.route(short.witness);await a.g.want('phase',1);assert.deepEqual((await a.state()).end,[true]);await a.shot(engine+'-actual-delayed-win');await a.close();
  const b=await open(844,390,'?short&host');await b.advance(27_000);await b.g.want('phase',0);await b.page.locator('#cut').click();await b.advance(45);await b.g.want('phase',3);await b.g.want('cut',1);assert.deepEqual((await b.state()).end,[]);await b.close();
  const c=await open(844,390,'?short');await c.advance(26_400);await c.g.want('phase',3);await c.g.want('cut',0);assert.deepEqual((await c.state()).end,[false]);await c.close();
 }
 // Real LCD sample: target 1 completed, no second reward; actual buffer has first four symbols.
 {
  const a=await open(844,390,'?short&host');for(const bit of cyberThumbInputs)await a.g.press(bit);await a.g.want('phase',0);await a.g.want('count',4);await a.g.want('mask',1);await a.g.want('matched',90);
  await a.g.want('buffer',short.witness.slice(0,4).map(i=>short.cells[i]).join('')+'00');
  const png=await a.png();const image=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  const meta=await sharp(image).metadata();assert.equal(meta.width,256);assert.equal(meta.height,128);
  const ja=await a.png();await a.page.locator('#lang').click();await a.advance(40);await a.g.want('language','ENGLISH');const en=await a.png();assert.notEqual(digest(ja),digest(en),'LCD language—not just menu—changes');
  await a.page.locator('#ink').click();await a.advance(40);await a.g.want('palette','original');assert.notEqual(digest(en),digest(await a.png()),'distinct monochrome LCD');
  if(proof){await a.shot(engine+'-partial-clue-review');await writeFile(join(proof,'lab--pocket-cyber-symbol-grid.webp'),image);}
  if(engine==='chromium'&&process.env.CYBER_VERIFY_THUMB==='1')assert.deepEqual(image,await readFile('public/sprites/after-school-rush/gameplay-thumbs/lab--pocket-cyber-symbol-grid.webp'));
  console.log('Actual partial route WebP '+image.length+' bytes SHA256 '+digest(image));
  await a.close();
 }
 {
  const a=await open(844,390,'?en');await a.g.want('scene','title');await a.g.press(16);await a.g.want('scene','levels');await a.g.want('stage',0);await a.g.press(16);await a.g.want('scene','field');
  await a.g.press(64);const before=await a.g.n('age');await a.advance(750);assert.equal(await a.g.n('age'),before);await a.g.press(64);
  await a.g.route(solve(boards[0]));await a.g.want('phase',1);const score=await a.g.n('score');assert(score>=100);
  const stored=()=>a.page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),cyberSave);const record=await stored();assert.deepEqual(record,{open:2,best:score,cleared:1});assert.equal((await a.state()).score[0],score);
  await a.page.locator('#library-back').click();await a.page.locator('#reopen').waitFor();assert.equal(await a.page.evaluate(()=>document.activeElement?.id),'reopen');await a.page.locator('#reopen').click();await a.g.want('scene','title');await a.g.want('open',2);
  await a.page.reload();await a.g.want('scene','title');await a.g.want('open',2);await a.g.press(16);await a.g.want('stage',1);await a.g.press(16);await a.g.want('scene','field');
  await a.g.route(solve(boards[1],'loss'));await a.g.want('phase',2);assert.deepEqual(await stored(),record,'failed full attempt cannot inflate score or unlock');
  await a.g.press(16);await a.g.want('phase',0);await a.g.want('count',0);
  await a.shot(engine+'-actual-reopen');await a.close();
 }
 console.log('PASS '+engine+': 5 displays, real touch & keyboard, alternating legal routes, real win/loss, no-reuse, late Jikkuri, native/host clocks, language/palette, persisted score/reentry, no emitted sounds, real thumbnail.');
}finally{await browser.close();server.close();await rm(work,{recursive:true,force:true});}
