import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {cityDriver,cityKeys,citySave,basicPlan,fullPlan} from './fixtures/microcity-campus-grid-driver.mjs';
const sub='/math-rogue/',asset='arcade/microcity-campus-grid/',thumb='lab--pocket-microcity-campus-grid.webp',proof=process.env.CITY_PROOF,engine=process.env.CITY_ENGINE||'chromium';
const source=[
 "import React,{useState,useRef,useLayoutEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {MicroCityCampusGrid} from './src/mini-games/after-school-rush/pocket/microcity-campus-grid/MicroCityCampusGrid';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');window.proof={unlock:0,scores:[],ends:[],audio:0};",
 "if(typeof OscillatorNode!=='undefined'){const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.proof.audio++;return start.apply(this,a)}}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.proof.audio++;return play.apply(this,a)};",
 "function App(){const [lang,setLang]=useState('HIRAGANA'),[color,setColor]=useState(true),[cut,stop]=useState(false),[paused,pause]=useState(false),[inside,show]=useState(true),back=useRef(null);",
 "useLayoutEffect(()=>{back.current?.focus()},[]);useLayoutEffect(()=>{if(short&&!slow){const t=setTimeout(()=>stop(true),24000);return()=>clearTimeout(t)}},[]);",
 "return <><aside><button id='lang' onClick={()=>setLang(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='color' onClick={()=>setColor(!color)}>INK</button><button id='pause' onClick={()=>pause(!paused)}>PAUSE</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside>",
 "<main data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 "{inside&&<MicroCityCampusGrid embedded={short} trialVariant={Number(q.get('variant')||0)} palette={color?'pocket':'original'} languageMode={lang} paused={paused} hostOwnsDeadline={short&&!slow} hostTimedOut={cut} untimedTrial={short&&slow} onPlayable={()=>window.proof.unlock++} onTrialEnd={short?v=>window.proof.ends.push(v):undefined} onScore={n=>window.proof.scores.push(n)}/>}</main></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const out=await build({stdin:{contents:source,loader:'tsx',sourcefile:'city-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])files.set(sub+asset+n,[await readFile(n==='core.wasm'&&process.env.CITY_TEMP_WASM?process.env.CITY_TEMP_WASM:'public/'+asset+n),n.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#1b2436;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html)}const x=files.get(p);if(!x){res.statusCode=404;return res.end()}res.setHeader('Content-Type',x[1]);res.end(x[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+sub;
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});browser=await(engine==='webkit'?webkit:chromium).launch(engine==='chromium'?{args:['--no-sandbox']}:{});
 async function open(w,h,query='',pointer=false){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.microcity-campus-grid'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n);
  const reach=async(pred,label)=>{for(let i=0;i<260;i++){if(await pred())return;await advance(17)}assert.fail(label)};
  await reach(async()=>!!await host.getAttribute('data-city-scene'),'actual native campus grid');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  async function layout(){
   const b=await lcd.boundingBox();assert(b&&Math.abs(b.width/b.height-2)<.025,'LCD 2:1');assert(b.x>=0&&b.y>=0&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'LCD fully visible');
   for(const bit of [1,2,4,8,16,32]){const target=host.locator('[data-city-control="'+bit+'"]'),box=await target.boundingBox();assert(box&&box.width>=43.9&&box.height>=43.9,'44px button '+bit);assert(box.x>=0&&box.y>=0&&box.x+box.width<=w+.5&&box.y+box.height<=h+.5,'visible control '+bit);assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-city-control]')?.getAttribute('data-city-control'),{x:box.x+box.width/2,y:box.y+box.height/2}),String(bit));}
   return b;
  }
  await layout();const point=async bit=>{const b=await host.locator('[data-city-control="'+bit+'"]').boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
  const focus=()=>host.evaluate(el=>el.focus()),receipt=()=>page.evaluate(()=>[window.proof.unlock,window.proof.scores,window.proof.ends,window.proof.audio]);
  const cdp=pointer&&mobile&&engine==='chromium'?await page.context().newCDPSession(page):null;
  const hold=async bit=>{if(cdp){const p=await point(bit);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});return()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   if(pointer){const p=await point(bit);await page.mouse.move(p.x,p.y);await page.mouse.down();return()=>page.mouse.up()}
   await page.keyboard.down(cityKeys[bit]);return()=>page.keyboard.up(cityKeys[bit]);};
  return {page,host,lcd,advance,reach,focus,receipt,errors,layout,point,d:cityDriver({host,hold,advance,reach})};
 }
 // Canonical genuine management screen after connected wires and actual powered fire station were built.
 {
  const x=await open(844,390,'?short&jikkuri&variant=0',true);await x.focus();await x.d.plan(basicPlan,0);await x.d.choose(7);
  await x.d.wait('funds',1);await x.d.wait('poweredhomes',2);await x.d.wait('schoolcovered',1);await x.d.wait('schoolpowered',1);await x.d.wait('year',0);await x.d.wait('population',0);
  const board=await x.d.value('kind'),power=await x.d.value('powered'),fire=await x.d.value('burn');
  const shot=await sharp(Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,thumb),shot);await x.page.screenshot({path:join(proof,'real-campus-grid-connected.png')});}
  if(engine==='chromium'){const old=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e});if(old)assert.deepEqual(shot,old,'genuine canonical campus LCD');else console.log('CITY_WEBP_BASE64='+shot.toString('base64'));}
  for(const lang of ['en','ja','kana']){await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language',lang);assert.equal(await x.d.value('kind'),board);assert.equal(await x.d.value('powered'),power);assert.equal(await x.d.value('burn'),fire);}
  await x.page.locator('#color').evaluate(b=>b.click());await x.d.wait('palette','original');const kanaGuide=await x.host.locator('figcaption').textContent();assert.match(kanaGuide,/しょうぼう/);assert.match(kanaGuide,/8にん/);assert.doesNotMatch(kanaGuide,/[一-龯々]/u);
  await x.page.close();console.log('PASS real powered network and fire station LCD, three languages and monochrome unchanged');
 }
 let variant=0;
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const v=variant++,x=await open(w,h,'?short&jikkuri&variant='+v,w<930);await x.focus();const before=await x.layout();
  await x.d.press(32);assert.deepEqual(await x.receipt(),[0,[],[],0]);await x.d.press(2);assert.deepEqual(await x.receipt(),[0,[],[],0]);
  if(w===390){await x.advance(43500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(50);await x.d.wait('status',0);await x.d.wait('cut',0);}
  await x.d.wait('untimed',1);await x.d.wait('left',-1);
  await x.d.build(18,0,v);await x.d.wait('poweredhomes',0);assert.deepEqual(await x.receipt(),[1,[],[],0]);await x.d.build(19,0,v);await x.d.wait('poweredhomes',2);await x.d.wait('schoolpowered',1);await x.d.wait('schoolcovered',0);
  await x.d.build(10,2,v);await x.d.wait('schoolcovered',1);await x.d.wait('funds',1);const b=await x.layout();assert(Math.abs(b.y-before.y)<.5,'LCD stays fixed after building');
  await x.d.year();await x.d.wait('status',1);await x.d.wait('population',8);await x.d.wait('schoolsafe',1);assert.deepEqual(await x.receipt(),[1,[877],[true],0]);assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS '+engine+' '+w+'x'+h+' actual '+(w<930?(engine==='chromium'?'touch':'pointer on touch viewport'):'keyboard')+' fiscal clear with real power, school safety and residents');
 }
 {
  const x=await open(844,390,'?short&jikkuri',true);await x.advance(43500);await x.d.year();await x.d.wait('schoolhealth',1);await x.d.year();await x.d.wait('status',2);await x.d.wait('reason',1);assert.deepEqual(await x.receipt(),[1,[],[false],0]);await x.page.close();
  const y=await open(844,390,'?short&jikkuri',true);await y.d.build(45,1);await y.d.build(46,1);await y.d.build(47,0);await y.d.wait('funds',0);await y.d.choose(2);await y.d.moveTo(10);const before=await y.d.value('kind');await y.d.press(16);await y.d.wait('message',2);assert.equal(await y.d.value('kind'),before);await y.d.year();await y.d.wait('status',2);await y.d.wait('reason',2);assert.deepEqual(await y.receipt(),[1,[],[false],0]);await y.page.close();
  const z=await open(390,844,'?short&jikkuri',true);await z.d.moveTo(18);const a=await z.point(16);await z.page.touchscreen.tap(a.x,a.y);await z.d.wait('actions',1);await z.d.wait('livewires',1);assert.equal((await z.receipt())[0],1);await z.page.close();
  const d=await open(844,390,'?short&jikkuri',true);await d.d.plan();await d.d.build(19,6);await d.d.wait('poweredhomes',0);await d.d.wait('schoolpowered',0);await d.d.wait('schoolcovered',1);await d.page.close();
  console.log('PASS genuine schooling ruins and bankruptcy, insufficient funds does not mutate board, isolated electrical line cut, real tap and late untimed physical loss');
 }
 {
  const x=await open(320,568,'?short',true);await x.advance(24400);await x.d.wait('status',3);await x.d.wait('untimed',0);await x.d.wait('cut',1);assert.deepEqual(await x.receipt(),[0,[],[],0]);await x.page.close();
  const y=await open(844,390,'?short',true);await y.d.win();assert.deepEqual(await y.receipt(),[1,[877],[true],0]);await y.page.close();console.log('PASS ordinary host cutoff and genuine timely clear');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const x=await open(w,h,'',w<930);await x.focus();await x.d.press(16);await x.d.wait('scene','select');await x.layout();await x.d.press(16);await x.d.wait('scene','field');await x.d.wait('stage',0);await x.layout();await x.d.build(18,0);await x.d.wait('livewires',1);assert.deepEqual(x.errors,[]);await x.page.close();
 }
 {
  const x=await open(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();await x.d.press(16);await x.d.wait('scene','select');await x.d.press(16);await x.d.wait('scene','field');
  await x.d.build(18,0);await x.d.build(19,0);await x.d.choose(2);await x.d.moveTo(10);await x.d.wait('resume',0);
  const read=()=>x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),citySave),before=[await x.d.value('kind'),await x.d.value('powered'),await x.d.n('tool'),await x.d.n('cursor'),await x.d.n('funds')];assert.equal((await read()).draft.stage,0);
  await x.page.reload();await x.d.wait('scene','title');await x.focus();await x.d.press(16);await x.d.wait('selected',0);await x.d.press(16);await x.d.wait('scene','field');await x.d.wait('tool',2);
  assert.deepEqual([await x.d.value('kind'),await x.d.value('powered'),await x.d.n('tool'),await x.d.n('cursor'),await x.d.n('funds')],before);
  await x.d.press(16);await x.d.wait('schoolcovered',1);await x.d.year();await x.d.wait('status',1);await x.d.wait('open',2);
  for(let stage=1;stage<8;stage++){await x.d.press(16);await x.d.wait('stage',stage);await x.d.wait('status',0);await x.d.plan(fullPlan(stage),stage);for(let i=0;i<12&&await x.d.n('status')===0;i++)await x.d.year();await x.d.wait('status',1);assert(await x.d.n('population')>=await x.d.n('target'));await x.d.wait('solved',stage+1);}
  const completed=await read();assert.equal(completed.open,8);assert.equal(completed.scores.filter(Boolean).length,8);assert.equal(completed.draft,null);
  if(proof)await x.page.screenshot({path:join(proof,'real-final-district.png')});
  await x.d.press(32);await x.d.wait('scene','select');await x.d.wait('selected',7);await x.d.press(16);await x.d.wait('stage',7);await x.d.plan(basicPlan,7);
  for(let i=0;i<12&&await x.d.n('status')===0;i++)await x.d.year();await x.d.wait('status',2);await x.d.wait('reason',3);assert.deepEqual((await read()).scores,completed.scores);
  await x.d.press(32);await x.d.wait('scene','select');await x.d.press(2);await x.d.wait('selected',8);await x.d.press(16);await x.d.wait('freemode',1);await x.d.plan(fullPlan(8),8);
  for(let i=0;i<6;i++)await x.d.year();await x.d.wait('year',6);await x.d.wait('status',0);await x.d.wait('freepopulation',24);assert((await read()).freeBest>0);
  const free=await read();await x.page.reload();await x.d.wait('scene','title');await x.focus();await x.d.press(16);await x.d.wait('selected',8);await x.d.press(16);await x.d.wait('freemode',1);await x.d.wait('year',6);assert.deepEqual(await read(),free);
  if(proof)await x.page.screenshot({path:join(proof,'free-development-restored.png')});assert.equal((await x.receipt())[3],0);await x.page.locator('#back').click();await x.advance(50);assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS all eight real yearly goals, exact mid-build resume, full genuine year loss, free development six years/records/reload and Back; no audio');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
