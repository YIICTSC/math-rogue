import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';
import sharp from 'sharp';
import {shelfDriver,controls as keys,shelfSave,tapTarget,fullTarget,imperfect,lossRows} from './fixtures/display-shelf-rush-driver.mjs';
const engine=process.env.SHELF_ENGINE??'chromium',deps=process.env.SHELF_PLAYWRIGHT??'playwright';
const {chromium,webkit}=await import(deps);
const sub='/math-rogue/',root='arcade/display-shelf/',proof=process.env.SHELF_PROOF;
const thumb='lab--pocket-display-shelf.webp';
const src=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {DisplayShelf} from './src/mini-games/after-school-rush/pocket/display-shelf/DisplayShelf';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');",
 "window.proof={unlock:0,end:[],score:[],effects:[],level:.53};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.proof.level})), buses=[];",
 "const connect=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(target,...rest){if(this instanceof GainNode&&target instanceof AudioDestinationNode)buses.push(this);return connect.call(this,target,...rest)};",
 "OscillatorNode.prototype.start=function(...rest){window.proof.effects.push(buses.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,rest)};",
 "window.setMaster=n=>{window.proof.level=n;scope.refresh()};",
 "function App(){",
 " const [en,lang]=useState(q.has('en')),[color,ink]=useState(true),[cut,stop]=useState(false),[inside,show]=useState(true);const back=useRef(null);",
 " useLayoutEffect(()=>{back.current?.focus()},[]);",
 " useLayoutEffect(()=>{scope.setAudible(inside&&(!cut||slow))},[inside,cut]);",
 " useLayoutEffect(()=>{if(short&&!slow){const t=setTimeout(()=>stop(true),16000);return()=>clearTimeout(t);}},[]);",
 " return <><aside><button id='lang' onClick={()=>lang(!en)}>LANG</button><button id='color' onClick={()=>ink(!color)}>INK</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside><main data-asr-full-player>",
 " {!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 " {inside&&<PocketNativeAudioContext.Provider value={scope}><DisplayShelf embedded={short} palette={color?'pocket':'original'} languageMode={en?'ENGLISH':'HIRAGANA'} hostTimedOut={cut} untimedTrial={short&&slow}",
 "  getSfxLevel={()=>window.proof.level} onPlayable={()=>window.proof.unlock++} onTrialEnd={short?n=>window.proof.end.push(n):undefined} onScore={n=>window.proof.score.push(n)}",
 " /></PocketNativeAudioContext.Provider>}</main></>;",
 "}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const out=await build({stdin:{contents:src,loader:'tsx',sourcefile:'word-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])files.set(sub+root+n,[await readFile('public/'+root+n),n.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#1b2436;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end(html);}
 const item=files.get(path);if(!item){res.statusCode=404;return res.end();}
 res.setHeader('Content-Type',item[1]);return res.end(item[0]);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+sub;
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await(engine==='webkit'?webkit:chromium).launch({executablePath:process.env.SHELF_EXEC,...(engine==='chromium'?{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']}:{})});
 async function open(w,h,query='',useTouch=false){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-12-23T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.display-shelf'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n);
  const reach=async(pred,label)=>{for(let i=0;i<55;i++){if(await pred())return;await advance(17);}assert.fail(label);};
  await reach(async()=>!!await host.getAttribute('data-shelf-scene'),'WASM cabinet visible');
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const bounds=await lcd.boundingBox();assert.ok(bounds&&Math.abs(bounds.width/bounds.height-2)<.025);
  assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=w+.5&&bounds.y+bounds.height<=h+.5,'LCD inside visual viewport');
  const centers=new Map();
  for(const n of [1,2,4,8,16,32]){
   const b=await host.locator('[data-shelf-control="'+n+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'touch target '+n+' '+JSON.stringify(b));
   assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'visible control '+n);
   const pt={x:b.x+b.width/2,y:b.y+b.height/2};centers.set(n,pt);
   assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-shelf-control]')?.getAttribute('data-shelf-control'),pt),String(n));
  }
  const hold=async bit=>{
   if(useTouch){const pt=centers.get(bit);await page.touchscreen.tap(pt.x,pt.y);return ()=>{};}
   await page.keyboard.down(keys[bit]);return ()=>page.keyboard.up(keys[bit]);
  };
  const focus=()=>host.evaluate(e=>e.focus());
  const receipt=()=>page.evaluate(()=>[window.proof.unlock,window.proof.end,window.proof.score]);
  return {host,lcd,page,advance,focus,receipt,errors,d:shelfDriver({host,hold,advance,reach})};
 }
 {
  const x=await open(844,390,'?short&jikkuri');await x.focus();
  await x.d.wait('rows','134:1,2|123:0,2');
  await x.d.inspect(imperfect);await x.d.wait('tries',1);await x.d.wait('exact',1);await x.d.wait('shifted',1);
  await x.d.press(2);await x.d.press(4);await x.d.press(4);await x.d.wait('draft','324');await x.d.wait('phase',0);
  const live=await sharp(Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,thumb),live);await x.page.screenshot({path:join(proof,'shelf-real-check.png')});}
  if(engine==='chromium'){const shipped=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e;});if(shipped)assert.deepEqual(live,shipped,'Authentic canonical shelf proof');}
  await x.page.close();console.log('PASS real LCD: visible starter rows, exact 1 + moved 1 from an actual submitted shelf, partial next draft');
 }
 {
  const x=await open(844,390,'?short&jikkuri',true);
  await x.d.inspect(imperfect);await x.d.wait('tries',1);
  assert.match(await x.host.locator('.shelf-reader').textContent(),/ここも しるしも おなじ 1 \/ しるしだけ おなじ 1/);
  const shown=await x.d.value('rows'),order=await x.d.value('draft');
  await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language','en');
  await x.d.wait('rows',shown);await x.d.wait('draft',order);await x.d.wait('tries',1);
  assert.match(await x.host.locator('.shelf-reader').textContent(),/Same place 1 \/ Same mark elsewhere 1/);
  await x.page.close();console.log('PASS live language change retains entered row and both spoken counts');
 }
 if(process.env.SHELF_THUMB_ONLY!=='1'){
  if(process.env.SHELF_FULL_ONLY!=='1'){
   for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
    const x=await open(w,h,'?short&jikkuri',w<930);await x.focus();
    if(w===390){await x.advance(43500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(60);await x.d.wait('phase',0);}
    if(w===568){await x.d.inspect(imperfect);await x.d.wait('exact',1);await x.d.wait('shifted',1);}
    const points=w===568?280:300;assert.equal(await x.d.solve(tapTarget),points);
    assert.deepEqual(await x.receipt(),[1,[true],[points]]);assert.deepEqual(x.errors,[]);await x.page.close();
    console.log('PASS '+engine+' '+w+'x'+h+' actual '+(w<930?'touch':'keyboard')+' shelf clear');
   }
   {
    const y=await open(568,320,'?short&jikkuri',true);await y.advance(43500);
    await y.d.inspect(lossRows[0]);await y.d.inspect(lossRows[0]);await y.d.wait('tries',1);
    await y.d.inspect([2,2,4]);await y.d.wait('tries',1);
    await y.d.inspect(lossRows[1]);await y.d.press(32);await y.d.wait('page',1);await y.d.press(32);await y.d.wait('page',0);
    await y.d.inspect(lossRows[2]);await y.d.inspect(lossRows[3]);await y.d.wait('phase',2);await y.d.wait('tries',4);
    assert.deepEqual(await y.receipt(),[0,[false],[]]);await y.page.close();
    console.log('PASS true four-attempt loss after 43.5s, duplicate and invalid shapes do not cost a try, B reviews earlier reports');
   }
   {
    const x=await open(320,568,'?short',true);await x.advance(16300);await x.d.wait('phase',3);assert.deepEqual(await x.receipt(),[0,[],[]]);await x.page.close();
    const y=await open(844,390,'?short',true);assert.equal(await y.d.solve(tapTarget),300);await y.page.close();
    console.log('PASS ordinary timeout and true physical clear before 16s');
   }
  }
  {
   const x=await open(1280,800);
   assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();
   const japanese=await x.lcd.evaluate(c=>c.toDataURL());await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language','en');
   assert.notEqual(await x.lcd.evaluate(c=>c.toDataURL()),japanese);assert.equal(await x.lcd.getAttribute('aria-label'),'Display Shelf LCD');
   const colored=await x.lcd.evaluate(c=>c.toDataURL());await x.page.locator('#color').evaluate(b=>b.click());await x.d.wait('palette','original');
   assert.notEqual(await x.lcd.evaluate(c=>c.toDataURL()),colored);
   await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language','ja');await x.focus();
   await x.d.press(16);await x.d.wait('scene','levels');await x.d.press(16);await x.d.wait('level',0);
   const saved=()=>x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),shelfSave);
   assert.equal(await x.d.solve(fullTarget),300);assert.deepEqual(await saved(),{open:2,best:300});
   const sounds=()=>x.page.evaluate(()=>window.proof.effects);
   if(engine==='chromium')assert.ok((await sounds()).some(g=>g.some(v=>Math.abs(v-.53)<.0001)));
   await x.page.reload();await x.d.wait('scene','title');await x.focus();await x.d.press(16);await x.d.wait('stage',1);await x.d.press(16);await x.d.wait('level',1);
   if(engine==='chromium'){
    await x.page.evaluate(()=>window.setMaster(0));await x.advance(60);
    await x.d.press(32);assert.equal((await sounds()).length,0,'master mute');
    await x.page.evaluate(()=>window.setMaster(.66));await x.advance(60);await x.d.press(32);
    assert.ok((await sounds()).some(g=>g.some(v=>Math.abs(v-.66)<.0001)));
    await x.host.locator('header button[aria-pressed]').evaluate(b=>b.click());
    const count=(await sounds()).length;await x.focus();await x.d.press(32);assert.equal((await sounds()).length,count);
   }
   if(proof)await x.page.screenshot({path:join(proof,'shelf-reopen.png')});
   const pt=await x.page.evaluate(()=>{const r=document.querySelector('#back')?.getBoundingClientRect();return r&&{x:r.x+r.width/2,y:r.y+r.height/2};});
   assert.ok(pt);await x.page.mouse.click(pt.x,pt.y);await x.advance(50);
   assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);await x.page.close();
   console.log('PASS full actual save/reentry, locale and palette, Back, and scoped sound');
  }
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
