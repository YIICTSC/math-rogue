import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {starDriver,starSave,controls,shortWin,shortLoss,shortDraw,fullWin} from './fixtures/single-ennead-starcard-driver.mjs';
const sub='/math-rogue/',root='arcade/single-ennead-starcard/',thumb='yard--pocket-single-ennead-starcard.webp',proof=process.env.STAR_PROOF,engine=process.env.STAR_ENGINE||'chromium';
const src=[
 "import React,{useState,useRef,useLayoutEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {StarcardCourt} from './src/mini-games/after-school-rush/pocket/single-ennead-starcard/StarcardCourt';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');",
 "window.proof={unlock:0,score:[],end:[],audio:0};",
 "const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.proof.audio++;return start.apply(this,a)};",
 "function App(){const [lang,setLang]=useState(q.has('en')?'ENGLISH':'HIRAGANA'),[color,setColor]=useState(true),[cut,stop]=useState(false),[inside,show]=useState(true),back=useRef(null);",
 "useLayoutEffect(()=>{back.current?.focus()},[]);useLayoutEffect(()=>{if(short&&!slow){const t=setTimeout(()=>stop(true),16000);return()=>clearTimeout(t)}},[]);",
 "return <><aside><button id='lang' onClick={()=>setLang(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='color' onClick={()=>setColor(!color)}>INK</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside>",
 "<main data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 "{inside&&<StarcardCourt embedded={short} palette={color?'pocket':'original'} languageMode={lang} hostTimedOut={cut} untimedTrial={short&&slow}",
 "onPlayable={()=>window.proof.unlock++} onTrialEnd={short?v=>window.proof.end.push(v):undefined} onScore={n=>window.proof.score.push(n)}/>}</main></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const out=await build({stdin:{contents:src,loader:'tsx',sourcefile:'star-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])files.set(sub+root+n,[await readFile(n==='core.wasm'&&process.env.STAR_TEMP_WASM?process.env.STAR_TEMP_WASM:'public/'+root+n),n.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#1b2436;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html)}
 const x=files.get(p);if(!x){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type',x[1]);return res.end(x[0]);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+sub;
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await(engine==='webkit'?webkit:chromium).launch({...(engine==='chromium'?{args:['--no-sandbox']}: {})});
 async function open(w,h,query='',touch=false){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.starcard-court'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n);
  const reach=async(pred,label)=>{for(let i=0;i<110;i++){if(await pred())return;await advance(17)}assert.fail(label)};
  await reach(async()=>!!await host.getAttribute('data-star-scene'),'WASM cabinet visible');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const bounds=await lcd.boundingBox();assert(bounds&&Math.abs(bounds.width/bounds.height-2)<.025,'2:1');
  assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=w+.5&&bounds.y+bounds.height<=h+.5,'LCD inside viewport');
  const points=new Map();
  for(const bit of [1,2,4,8,16,32]){
    const locator=host.locator('[data-star-control="'+bit+'"]'),b=await locator.boundingBox();
    assert(b&&b.width>=43.9&&b.height>=43.9,'44px target '+bit+' '+JSON.stringify(b));
    assert(b.x>=0&&b.y>=0&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'visible target '+bit);
    const pt={x:b.x+b.width/2,y:b.y+b.height/2};points.set(bit,pt);
    assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-star-control]')?.getAttribute('data-star-control'),pt),String(bit));
  }
  const hold=async bit=>{if(touch){const p=points.get(bit);await page.touchscreen.tap(p.x,p.y);return ()=>{}}
    await page.keyboard.down(controls[bit]);return ()=>page.keyboard.up(controls[bit])};
  const focus=()=>host.evaluate(el=>el.focus()),receipt=()=>page.evaluate(()=>[window.proof.unlock,window.proof.end,window.proof.score,window.proof.audio]);
  return {page,host,lcd,advance,focus,receipt,errors,d:starDriver({host,hold,advance,reach})};
 }
 {
   const x=await open(844,390,'?short&jikkuri',true);await x.focus();
   await x.d.wait('placed',6);assert.match(await x.host.locator('.star-rule').textContent(),/おおきい へんが つよい/);assert.match(await x.host.locator('.star-reader').textContent(),/うえ [1-9] \/ みぎ [1-9]/);await x.d.place(...shortWin[0]);await x.d.wait('placed',8);await x.d.wait('phase',0);
   assert.equal((await x.d.value('cells')).split(',').filter(x=>x==='0').length,1);
   const live=await sharp(Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   if(proof){await writeFile(join(proof,thumb),live);await x.page.screenshot({path:join(proof,'real-edge-response.png')})}
   if(engine==='chromium'){
     const shipped=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e});
     if(shipped)assert.deepEqual(live,shipped,'canonical actual LCD');
     else console.log('STARCARD_WEBP_BASE64='+live.toString('base64'));
   }
   const old=await x.d.value('cells'),oldOwners=await x.d.value('owners');
   for(const language of ['en','ja','kana']){
     await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language',language);
     assert.equal(await x.d.value('cells'),old);assert.equal(await x.d.value('owners'),oldOwners);
   }
   await x.page.locator('#color').evaluate(b=>b.click());await x.d.wait('palette','original');
   await x.page.close();console.log('PASS genuine card placement/AI response LCD, live three-language and monochrome state');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
   const x=await open(w,h,'?short&jikkuri',w<930);await x.focus();
   const box=await x.lcd.boundingBox();
   if(w===390){await x.advance(43500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(60);await x.d.wait('phase',0)}
   if(w===568){
     await x.d.press(16);await x.d.wait('mode',1);await x.d.press(1);await x.d.press(16);await x.d.wait('invalid',1);await x.d.wait('placed',6);
     await x.d.press(32);await x.d.wait('mode',0);
   }
   await x.d.place(...shortWin[0]);await x.d.wait('placed',8);const mid=await x.lcd.boundingBox();
   assert(box&&mid&&Math.abs(box.y-mid.y)<.3,'layout stays fixed across turns');
   await x.d.place(...shortWin[1]);await x.d.wait('phase',1);
   const point=await x.d.n('score');assert(point>=240);assert.deepEqual(await x.receipt(),[1,[true],[point],0]);assert.deepEqual(x.errors,[]);
   await x.page.close();console.log('PASS '+engine+' '+w+'x'+h+' actual '+(w<930?'touch':'keyboard')+' court majority win');
 }
 {
   const x=await open(844,390,'?short&jikkuri',true);await x.advance(43500);
   await x.d.play(shortLoss);await x.d.wait('phase',2);assert((await x.d.n('player'))<(await x.d.n('rival')));assert.deepEqual(await x.receipt(),[0,[false],[],0]);
   await x.page.close();console.log('PASS genuine endgame defeat after 43.5 seconds, no unlock');
 }
 {
   const draw=await open(844,390,'?short&jikkuri',true);await draw.d.play(shortDraw);await draw.d.wait('phase',2);await draw.d.wait('player',5);await draw.d.wait('rival',5);assert.deepEqual(await draw.receipt(),[0,[false],[],0]);await draw.page.close();
   const x=await open(320,568,'?short',true);await x.advance(16400);await x.d.wait('phase',3);assert.deepEqual(await x.receipt(),[0,[],[],0]);await x.page.close();
   const y=await open(844,390,'?short',true);await y.d.play(shortWin);await y.d.wait('phase',1);await y.page.close();
   console.log('PASS ordinary host timed expiry and real short win before 16 seconds');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
   const t=await open(w,h,'',w<930);await t.focus();await t.d.press(16);await t.d.wait('scene','levels');await t.d.press(16);await t.d.wait('level',0);
   const box=await t.lcd.boundingBox();assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=w+.5&&box.y+box.height<=h+.5);
   for(const b of [1,2,4,8,16,32]){const r=await t.host.locator('[data-star-control="'+b+'"]').boundingBox();assert(r&&r.width>=43.9&&r.height>=43.9&&r.x>=0&&r.y>=0&&r.x+r.width<=w+.5&&r.y+r.height<=h+.5)}
   assert.deepEqual(t.errors,[]);await t.page.close();
 }
 console.log('PASS five full-version field layouts, all physical buttons and LCD');
 {
   const t=await open(844,390,'',true);
   await t.page.evaluate(k=>localStorage.setItem(k,JSON.stringify({open:8,best:240})),starSave);
   await t.page.reload();await t.d.wait('scene','title');await t.focus();await t.d.press(16);await t.d.wait('stage',7);await t.d.press(16);await t.d.wait('rule',2);
   assert.match(await t.host.locator('.star-rule').textContent(),/1は9にも かつ/);
   await t.page.reload();await t.d.wait('scene','title');await t.focus();await t.d.press(16);await t.d.press(1);await t.d.press(1);await t.d.press(1);await t.d.wait('stage',4);
   await t.d.press(16);await t.d.wait('rule',1);assert.match(await t.host.locator('.star-rule').textContent(),/おなじ かずでも とる/);await t.page.close();
   console.log('PASS full progression rule notices for equal edges and 1 versus 9');
 }
 {
   const x=await open(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();
   await x.d.press(16);await x.d.wait('scene','levels');await x.d.press(16);await x.d.wait('level',0);
   await x.d.press(64);await x.d.press(16);await x.d.wait('mode',0);
   await x.d.play(fullWin);await x.d.wait('phase',1);await x.d.wait('placed',9);
   const p=await x.d.n('score'),save=()=>x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),starSave);
   assert.deepEqual(await save(),{open:2,best:p});
   await x.page.reload();await x.d.wait('scene','title');await x.focus();await x.d.press(16);await x.d.wait('stage',1);await x.d.press(16);await x.d.wait('level',1);await x.d.wait('placed',0);
   assert.deepEqual(await save(),{open:2,best:p});if(proof)await x.page.screenshot({path:join(proof,'full-match-reopened.png')});
   const pt=await x.page.evaluate(()=>{const r=document.querySelector('#back').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
   await x.page.mouse.click(pt.x,pt.y);await x.advance(50);assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');
   assert.deepEqual(x.errors,[]);await x.page.close();console.log('PASS full nine-card match, save/reload, pause, Back, and no generated audio');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
