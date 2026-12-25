import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {reaperDriver,reaperKeys,reaperSave} from './fixtures/banana-reaper-orchard-bell-driver.mjs';
const sub='/math-rogue/',asset='arcade/banana-reaper-orchard-bell/',thumb='yard--pocket-banana-reaper-orchard-bell.webp',proof=process.env.REAPER_PROOF,engine=process.env.REAPER_ENGINE||'chromium';
const source=[
 "import React,{useState,useRef,useLayoutEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {BananaReaperOrchardBell} from './src/mini-games/after-school-rush/pocket/banana-reaper-orchard-bell/BananaReaperOrchardBell';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');window.proof={unlock:0,scores:[],ends:[],audio:0};",
 "if(typeof OscillatorNode!=='undefined'){const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.proof.audio++;return start.apply(this,a)}}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.proof.audio++;return play.apply(this,a)};",
 "function App(){const [lang,setLang]=useState(q.has('en')?'ENGLISH':'HIRAGANA'),[color,setColor]=useState(true),[cut,stop]=useState(false),[paused,pause]=useState(q.has('manual')),[inside,show]=useState(true),back=useRef(null);",
 "useLayoutEffect(()=>{back.current?.focus()},[]);useLayoutEffect(()=>{if(short&&!slow){const t=setTimeout(()=>stop(true),20000);return()=>clearTimeout(t)}},[]);",
 "return <><aside><button id='lang' onClick={()=>setLang(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='color' onClick={()=>setColor(!color)}>INK</button><button id='pause' onClick={()=>pause(!paused)}>PAUSE</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside>",
 "<main data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 "{inside&&<BananaReaperOrchardBell embedded={short} trialVariant={Number(q.get('variant')||0)} palette={color?'pocket':'original'} languageMode={lang} paused={paused} hostOwnsDeadline={short&&!slow} hostTimedOut={cut} untimedTrial={short&&slow} onPlayable={()=>window.proof.unlock++} onTrialEnd={short?v=>window.proof.ends.push(v):undefined} onScore={n=>window.proof.scores.push(n)}/>}</main></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const out=await build({stdin:{contents:source,loader:'tsx',sourcefile:'reaper-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])files.set(sub+asset+n,[await readFile(n==='core.wasm'&&process.env.REAPER_TEMP_WASM?process.env.REAPER_TEMP_WASM:'public/'+asset+n),n.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#1b2436;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html)}const x=files.get(p);if(!x){res.statusCode=404;return res.end()}res.setHeader('Content-Type',x[1]);res.end(x[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+sub;
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});browser=await(engine==='webkit'?webkit:chromium).launch(engine==='chromium'?{args:['--no-sandbox'],executablePath:process.env.CHROMIUM_PATH}:{});
 async function open(w,h,query='',pointer=false){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.banana-reaper-orchard-bell'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n);
  const reach=async(pred,label)=>{for(let i=0;i<340;i++){if(await pred())return;await advance(17)}assert.fail(label)};
  await reach(async()=>!!await host.getAttribute('data-reaper-scene'),'actual native banana orchard');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  async function layout(){
   const b=await lcd.boundingBox();assert(b&&Math.abs(b.width/b.height-2)<.025,'LCD 2:1');assert(b.x>=0&&b.y>=0&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'LCD fully visible');
   for(const bit of [1,2,4,8,16,32]){const target=host.locator('[data-reaper-control="'+bit+'"]'),box=await target.boundingBox();assert(box&&box.width>=43.9&&box.height>=43.9,'44px button '+bit);assert(box.x>=0&&box.y>=0&&box.x+box.width<=w+.5&&box.y+box.height<=h+.5,'visible control '+bit);assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-reaper-control]')?.getAttribute('data-reaper-control'),{x:box.x+box.width/2,y:box.y+box.height/2}),String(bit));}
   return b;
  }
  await layout();const point=async bit=>{const b=await host.locator('[data-reaper-control="'+bit+'"]').boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
  const focus=()=>host.evaluate(el=>el.focus()),receipt=()=>page.evaluate(()=>[window.proof.unlock,window.proof.scores,window.proof.ends,window.proof.audio]);
  const cdp=pointer&&mobile&&engine==='chromium'?await page.context().newCDPSession(page):null;
  const hold=async bit=>{if(cdp){const p=await point(bit);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});return()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   if(pointer){const p=await point(bit);await page.mouse.move(p.x,p.y);await page.mouse.down();return()=>page.mouse.up()}
   await page.keyboard.down(reaperKeys[bit]);return()=>page.keyboard.up(reaperKeys[bit]);};
  const d=reaperDriver({host,hold,advance,reach});
  const atAge=async v=>{for(let i=0;i<2500&&await d.n('age')<v;i++)await advance(1);assert.equal(await d.n('age'),v,'deterministic true frame');};
  return {page,host,lcd,advance,reach,focus,receipt,errors,layout,point,hold,d,atAge};
 }
 // Real touch and keyboard timeline matches the deterministic native thumbnail receipt exactly.
 {
  const x=await open(844,390,'?short&jikkuri&variant=0&manual&en',true);
  await x.d.wait('age',0);await x.page.locator('#pause').evaluate(b=>b.click());await x.focus();await x.atAge(0);
  const pulse=async(bit,age)=>{const release=await x.hold(bit);await x.atAge(age);await release();await x.atAge(age+1);};
  await pulse(16,1);await pulse(8,3);await pulse(16,5);await x.atAge(106);await pulse(4,107);await pulse(2,109);
  await x.d.wait('age',110);await x.d.wait('cursor',1);await x.d.wait('score',6);await x.d.wait('ripe',2);await x.d.wait('early',0);
  const pl=await x.d.plots();assert.equal(pl[1][0],2);assert(pl.some(p=>p[0]===1));
  const capture=Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64');
  const shot=await sharp(capture).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  const old=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb);
  const pixels=async b=>sharp(b).ensureAlpha().raw().toBuffer();assert.deepEqual(await pixels(shot),await pixels(old),'actual native/Canvas orchard pixel receipt');
  if(proof){await writeFile(join(proof,thumb),shot);await x.page.screenshot({path:join(proof,'real-ripe-harvest.png')});}
  await x.page.locator('#pause').evaluate(b=>b.click());await x.advance(34);
  const state=[await x.d.n('age'),await x.d.n('score'),await x.d.value('plots')];
  const before=await x.lcd.evaluate(el=>el.toDataURL());
  for(const lang of ['ja','kana','en']){await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language',lang);assert.deepEqual([await x.d.n('age'),await x.d.n('score'),await x.d.value('plots')],state);if(lang!=='en')assert.notEqual(await x.lcd.evaluate(el=>el.toDataURL()),before);}
  await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language','ja');await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language','kana');
  const guide=await x.host.locator('figcaption').textContent();assert.match(guide,/たべごろ/);assert.doesNotMatch(guide,/[一-龯々]/u);
  await x.page.locator('#color').evaluate(b=>b.click());await x.d.wait('palette','original');assert.notEqual(await x.lcd.evaluate(el=>el.toDataURL()),before);
  assert.deepEqual(x.errors,[]);await x.page.close();console.log('PASS exact actual 110th-frame ripe harvest thumbnail; same raster as local native witness, gameplay language and mono palette');
 }
 for(const [i,[w,h]] of [[320,568],[568,320],[390,844],[844,390],[1280,800]].entries()){
  const x=await open(w,h,'?short&jikkuri&variant='+i,w<930);await x.focus();const before=await x.layout();
  assert.deepEqual(await x.receipt(),[0,[],[],0]);await x.d.wait('untimed',1);await x.d.wait('left',-1);
  if(i===2){await x.advance(43500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(50);await x.d.wait('status',0);await x.d.wait('cut',0);assert(await x.d.n('missed')>0);}
  await x.d.press(32);await x.d.wait('inspect',1);await x.d.press(32);await x.d.wait('inspect',0);
  await x.d.win();await x.d.wait('ripe',5);await x.d.wait('score',15);assert.deepEqual(await x.receipt(),[1,[15],[true],0]);
  const b=await x.layout();assert(Math.abs(b.y-before.y)<.5,'steady LCD');assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS '+engine+' '+w+'x'+h+' actual '+(w<930?(engine==='chromium'?'touch':'pointer'):'keyboard')+' crop timing, real clear');
 }
 {
  const x=await open(844,390,'?short&jikkuri',true);await x.advance(43500);await x.d.lose();await x.d.wait('early',3);await x.d.wait('score',-6);assert.deepEqual(await x.receipt(),[1,[],[false],0]);await x.page.close();
  const y=await open(844,390,'?short&jikkuri',true);await y.d.harvest(1);await y.d.win();await y.d.wait('score',16);await y.d.wait('ripe',6);assert.deepEqual(await y.receipt(),[1,[16],[true],0]);await y.page.close();
  const z=await open(390,844,'?short&jikkuri',true);await z.d.aim(0);const a=await z.point(16);await z.page.touchscreen.tap(a.x,a.y);await z.d.wait('ripe',1);assert.equal((await z.receipt())[0],1);await z.page.close();
  console.log('PASS true early-pick failure, recovery from one early mistake, actual touch harvest and no audio');
 }
 {
  const x=await open(320,568,'?short',true);await x.advance(20400);await x.d.wait('status',3);await x.d.wait('untimed',0);await x.d.wait('cut',1);assert.deepEqual(await x.receipt(),[0,[],[],0]);await x.page.close();
  const y=await open(844,390,'?short',true);await y.d.win();assert.deepEqual(await y.receipt(),[1,[15],[true],0]);await y.page.close();console.log('PASS ordinary external deadline and real timely clear');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const x=await open(w,h,'',w<930);await x.focus();await x.d.press(16);await x.d.wait('scene','select');await x.layout();await x.d.press(16);await x.d.wait('scene','field');await x.d.wait('stage',0);await x.d.harvest(2);await x.layout();
  assert.deepEqual(x.errors,[]);await x.page.close();
 }
 {
  const x=await open(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();await x.d.press(16);await x.d.wait('scene','select');await x.d.press(16);await x.d.wait('scene','field');
  await x.d.harvest(2);const read=()=>x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),reaperSave);
  await x.d.press(32);await x.page.locator('#pause').evaluate(b=>b.click());await x.advance(34);
  const old=[await x.d.n('cursor'),await x.d.n('ripe'),await x.d.n('score'),await x.d.n('inspect')];assert.equal((await read()).draft.stage,0);assert((await read()).draft.commands.length>0);
  await x.page.reload();await x.d.wait('scene','title');await x.focus();await x.d.press(16);await x.d.wait('selected',0);await x.d.press(16);await x.d.wait('scene','field');assert.deepEqual([await x.d.n('cursor'),await x.d.n('ripe'),await x.d.n('score'),await x.d.n('inspect')],old);
  await x.d.win();await x.d.wait('open',2);
  for(let s=1;s<8;s++){await x.d.press(16);await x.d.wait('stage',s);await x.d.wait('status',0);await x.d.win();await x.d.wait('solved',s+1);}
  const result=await read();assert.equal(result.open,8);assert.equal(result.scores.filter(Boolean).length,8);assert.equal(result.draft,null);
  await x.d.press(32);await x.d.wait('scene','select');await x.d.press(2);await x.d.wait('selected',0);await x.d.press(16);await x.d.wait('stage',0);
  await x.d.harvest(2);await x.d.press(64);await x.d.wait('scene','select');await x.d.wait('resume',0);await x.d.press(16);await x.d.wait('scene','field');
  await x.d.lose();await x.d.wait('status',2);assert.deepEqual((await read()).scores,result.scores);
  await x.d.press(16);await x.d.wait('status',0);await x.d.wait('early',0);await x.d.wait('ripe',0);
  assert.equal((await x.receipt())[3],0);await x.page.locator('#back').click();await x.advance(50);assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);await x.page.close();
  console.log('PASS all eight true full orchards, record and draft recovery, MENU return, genuine retry/failure, Back focus, silent');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
