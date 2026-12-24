import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {pipeDriver,pipeKeys,pipeSave,boards,shortRoutes} from './fixtures/pipes-starlight-conduit-driver.mjs';
const sub='/math-rogue/',asset='arcade/pipes-starlight-conduit/',thumb='lab--pocket-pipes-starlight-conduit.webp',proof=process.env.PIPES_PROOF,engine=process.env.PIPES_ENGINE||'chromium';
const source=[
 "import React,{useState,useRef,useLayoutEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {PipesStarlightConduit} from './src/mini-games/after-school-rush/pocket/pipes-starlight-conduit/PipesStarlightConduit';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');window.proof={unlock:0,scores:[],ends:[],audio:0};",
 "if(typeof OscillatorNode!=='undefined'){const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.proof.audio++;return start.apply(this,a)}}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.proof.audio++;return play.apply(this,a)};",
 "function App(){const [lang,setLang]=useState('HIRAGANA'),[color,setColor]=useState(true),[cut,stop]=useState(false),[paused,pause]=useState(false),[inside,show]=useState(true),back=useRef(null);",
 "useLayoutEffect(()=>{back.current?.focus()},[]);useLayoutEffect(()=>{if(short&&!slow){const t=setTimeout(()=>stop(true),20000);return()=>clearTimeout(t)}},[]);",
 "return <><aside><button id='lang' onClick={()=>setLang(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='color' onClick={()=>setColor(!color)}>INK</button><button id='pause' onClick={()=>pause(!paused)}>PAUSE</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside>",
 "<main data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 "{inside&&<PipesStarlightConduit embedded={short} trialVariant={Number(q.get('variant')||0)} palette={color?'pocket':'original'} languageMode={lang} paused={paused} hostOwnsDeadline={short&&!slow} hostTimedOut={cut} untimedTrial={short&&slow} onPlayable={()=>window.proof.unlock++} onTrialEnd={short?v=>window.proof.ends.push(v):undefined} onScore={n=>window.proof.scores.push(n)}/>}</main></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const out=await build({stdin:{contents:source,loader:'tsx',sourcefile:'pipes-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])files.set(sub+asset+n,[await readFile(n==='core.wasm'&&process.env.PIPES_TEMP_WASM?process.env.PIPES_TEMP_WASM:'public/'+asset+n),n.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#1b2436;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html)}const x=files.get(p);if(!x){res.statusCode=404;return res.end()}res.setHeader('Content-Type',x[1]);res.end(x[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+sub;
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await(engine==='webkit'?webkit:chromium).launch(engine==='chromium'?{args:['--no-sandbox']}:{});
 async function open(w,h,query='',pointer=false,persist=null){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(persist)await page.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[pipeSave,JSON.stringify(persist)]);
  const start=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.pipes-starlight-conduit'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n);
  const reach=async(pred,label)=>{for(let i=0;i<260;i++){if(await pred())return;await advance(17)}assert.fail(label)};
  await reach(async()=>!!await host.getAttribute('data-pipe-scene'),'actual active pipe core cabinet');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  async function layout(){
   const b=await lcd.boundingBox();assert(b&&Math.abs(b.width/b.height-2)<.025,'LCD 2:1');assert(b.x>=0&&b.y>=0&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'LCD fully visible');
   for(const bit of [1,2,4,8,16,32]){const target=host.locator('[data-pipe-control="'+bit+'"]'),box=await target.boundingBox();assert(box&&box.width>=43.9&&box.height>=43.9,'44px button '+bit);assert(box.x>=0&&box.y>=0&&box.x+box.width<=w+.5&&box.y+box.height<=h+.5,'visible control '+bit);assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-pipe-control]')?.getAttribute('data-pipe-control'),{x:box.x+box.width/2,y:box.y+box.height/2}),String(bit));}
   return b;
  }
  await layout();const point=async bit=>{const b=await host.locator('[data-pipe-control="'+bit+'"]').boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
  const focus=()=>host.evaluate(el=>el.focus()),receipt=()=>page.evaluate(()=>[window.proof.unlock,window.proof.scores,window.proof.ends,window.proof.audio]);
  const cdp=pointer&&mobile&&engine==='chromium'?await page.context().newCDPSession(page):null;
  const hold=async bit=>{if(cdp){const p=await point(bit);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});return()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   if(pointer){const p=await point(bit);await page.mouse.move(p.x,p.y);await page.mouse.down();return()=>page.mouse.up()}
   await page.keyboard.down(pipeKeys[bit]);return()=>page.keyboard.up(pipeKeys[bit]);};
  return {page,host,lcd,advance,reach,focus,receipt,errors,layout,point,d:pipeDriver({host,hold,advance,reach})};
 }
 // Canonical actual gameplay: one matched pair and a second route with a visible elbow.
 {
  const x=await open(844,390,'?short&jikkuri',true);await x.focus();const route=shortRoutes(0);await x.d.route(route[0]);await x.d.route(route[1],6);
  await x.d.wait('connected',1);await x.d.wait('active',2);await x.d.wait('cursor',23);await x.d.wait('laid',9);await x.d.wait('status',0);
  const owner=await x.d.value('owner'),links=await x.d.value('links'),ends=await x.d.value('endpoint');
  const shot=await sharp(Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,thumb),shot);await x.page.screenshot({path:join(proof,'real-conduit-bend.png')});}
  if(engine==='chromium'){const old=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e});if(old)assert.deepEqual(shot,old,'genuine canonical conduit LCD');else console.log('PIPES_WEBP_BASE64='+shot.toString('base64'));}
  for(const lang of ['en','ja','kana']){await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language',lang);assert.equal(await x.d.value('owner'),owner);assert.equal(await x.d.value('links'),links);assert.equal(await x.d.value('endpoint'),ends);}
  await x.page.locator('#color').evaluate(b=>b.click());await x.d.wait('palette','original');assert.match(await x.host.locator('figcaption').textContent(),/おなじ しるし/);
  await x.page.close();console.log('PASS real in-progress conduit LCD with two shape-coded paths, three languages and monochrome unchanged');
 }
 let variant=0;
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const v=variant++,x=await open(w,h,'?short&jikkuri&variant='+v,w<930);await x.focus();const before=await x.layout(),routes=shortRoutes(v);
  await x.d.select(routes[0][0]);assert.deepEqual(await x.receipt(),[0,[],[],0]);await x.d.press(32);await x.d.wait('active',0);assert.deepEqual(await x.receipt(),[0,[],[],0]);
  if(w===390){await x.advance(43500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(50);await x.d.wait('status',0);await x.d.wait('cut',0);}
  await x.d.wait('untimed',1);await x.d.wait('left',-1);await x.d.route(routes[0]);await x.d.wait('connected',1);assert.deepEqual(await x.receipt(),[1,[],[],0]);const b=await x.layout();assert(Math.abs(b.y-before.y)<.5,'LCD steady after route');
  await x.d.route(routes[1]);await x.d.wait('status',1);assert.equal(await x.d.n('connected'),2);assert.deepEqual(await x.receipt(),[1,[350],[true],0]);assert.deepEqual(x.errors,[]);
  await x.page.close();console.log('PASS '+engine+' '+w+'x'+h+' actual '+(w<930?(engine==='chromium'?'touch':'pointer on touch viewport'):'keyboard')+' all pairs linked');
 }
 {
  const x=await open(844,390,'?short&jikkuri',true);await x.advance(43500);await x.d.fail(0);await x.d.wait('faults',3);assert.deepEqual(await x.receipt(),[1,[],[false],0]);await x.page.close();
  const y=await open(844,390,'?short&jikkuri',true);const routes=shortRoutes(0);await y.d.route(routes[0],3);await y.d.stepTo(1);await y.d.stepTo(0);await y.d.wait('active',0);assert.equal((await y.d.value('owner'))[1],'0');
  await y.d.route(routes[0]);await y.d.select(4);await y.d.stepTo(3);const own=await y.d.value('owner'),link=await y.d.value('links');await y.d.press(1);await y.d.wait('faults',1);await y.d.wait('cursor',3);assert.equal(await y.d.value('owner'),own);assert.equal(await y.d.value('links'),link);
  await y.d.press(32);await y.d.wait('active',0);await y.d.route(routes[1]);await y.d.wait('status',1);assert.deepEqual(await y.receipt(),[1,[300],[true],0]);await y.page.close();
  const z=await open(390,844,'?short&jikkuri',true);const a=await z.point(16);await z.page.touchscreen.tap(a.x,a.y);await z.d.wait('active',1);await z.d.stepTo(1);assert.equal((await z.receipt())[0],1);await z.page.close();
  console.log('PASS true wrong-endpoint loss, crossing blocked without state mutation, backtracking, B erase, real touch tap and late play');
 }
 {
   const x=await open(320,568,'?short',true);await x.advance(20400);await x.d.wait('status',3);await x.d.wait('untimed',0);await x.d.wait('cut',1);assert.deepEqual(await x.receipt(),[0,[],[],0]);await x.page.close();
   const y=await open(844,390,'?short',true);await y.d.solve(shortRoutes(0));assert.deepEqual(await y.receipt(),[1,[350],[true],0]);await y.page.close();console.log('PASS host timeout and ordinary timely genuine clear');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const x=await open(w,h,'',w<930);await x.focus();await x.d.press(16);await x.d.wait('scene','select');await x.layout();await x.d.press(16);await x.d.wait('scene','field');await x.d.wait('n',5);await x.layout();await x.d.route(boards[0].routes[0],2);await x.d.wait('laid',1);assert.deepEqual(x.errors,[]);await x.page.close();
 }
 let completedSave;
 {
  const x=await open(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();await x.d.press(16);await x.d.wait('scene','select');await x.d.press(16);await x.d.wait('scene','field');
  const r=boards[0].routes[0];await x.d.route(r,4);const before=[await x.d.value('owner'),await x.d.value('links'),await x.d.n('cursor'),await x.d.n('laid')];await x.d.wait('resume',0);
  const read=()=>x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),pipeSave);
  assert.equal((await read()).draft.stage,0);await x.page.reload();await x.d.wait('scene','title');await x.focus();await x.d.press(16);await x.d.wait('selected',0);await x.d.press(16);await x.d.wait('scene','field');await x.d.wait('active',1);
  assert.deepEqual([await x.d.value('owner'),await x.d.value('links'),await x.d.n('cursor'),await x.d.n('laid')],before);
  for(const cell of r.slice(4))await x.d.stepTo(cell);
  for(const route of boards[0].routes.slice(1))await x.d.route(route);
  await x.d.wait('status',1);await x.d.wait('open',2);assert.equal((await read()).scores[0],550);assert.equal((await read()).draft,null);
  for(let level=1;level<8;level++){await x.d.press(16);await x.d.wait('stage',level);await x.d.wait('status',0);assert.equal(await x.d.n('n'),boards[level].n);await x.layout();await x.d.solve(boards[level].routes);await x.d.wait('solved',level+1);assert.equal((await read()).scores[level],boards[level].routes.length*100+250);}
  completedSave=await read();assert.equal(completedSave.open,8);assert.equal(completedSave.best,850);assert.equal(completedSave.scores.filter(Boolean).length,8);assert.equal(completedSave.draft,null);
  if(proof)await x.page.screenshot({path:join(proof,'full-nine-by-nine-clear.png')});
  await x.d.press(32);await x.d.wait('scene','select');await x.d.press(2);await x.d.wait('selected',0);await x.d.press(16);await x.d.wait('stage',0);await x.d.wait('status',0);
  await x.d.select(0);await x.d.stepTo(5);for(let i=0;i<5;i++)await x.d.press(2);await x.d.wait('status',2);await x.d.wait('faults',5);assert.deepEqual(await read(),completedSave);await x.d.press(16);await x.d.wait('status',0);
  await x.page.reload();await x.d.wait('scene','title');await x.d.wait('solved',8);assert.deepEqual(await read(),completedSave);
  assert.equal((await x.receipt())[3],0);await x.page.locator('#back').click();await x.advance(50);assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);
  await x.page.close();console.log('PASS genuine eight full clears through 9×9, actual in-progress save/resume, true full loss/retry, records/opening persistence and Back');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const x=await open(w,h,'',w<930,completedSave);await x.focus();await x.d.press(16);await x.d.wait('scene','select');await x.d.press(1);await x.d.wait('selected',7);await x.d.press(16);await x.d.wait('n',9);await x.d.wait('pairs',6);await x.layout();await x.d.route(boards[7].routes[0],4);await x.d.wait('laid',3);assert.deepEqual(x.errors,[]);await x.page.close();
 }
 console.log('PASS 9×9 actual route and same responsive cabinet in five viewports; no new or copied audio');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
