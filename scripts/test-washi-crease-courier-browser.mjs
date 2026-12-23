import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';
import sharp from 'sharp';
import {washiDriver,washiKeys,washiSave} from './fixtures/washi-crease-courier-rush-driver.mjs';

const engine=process.env.WASHI_ENGINE??'chromium',deps=process.env.WASHI_PLAYWRIGHT??'playwright';
const {chromium,webkit}=await import(deps);
const sub='/math-rogue/',path='arcade/washi-crease-courier/',proof=process.env.WASHI_PROOF;
const thumb='lab--pocket-washi-crease-courier.webp';
const src=`
import React,{useState,useLayoutEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {WashiCreaseCourier} from './src/mini-games/after-school-rush/pocket/washi-crease-courier/WashiCreaseCourier';
import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
const q=new URLSearchParams(location.search),short=q.has('short'),jikkuri=q.has('jikkuri');
window.proof={unlocks:0,ends:[],scores:[],osc:[],volume:.57};
const audio=new PocketNativeAudio(()=>({bgm:0,sfx:window.proof.volume}));
const connect=AudioNode.prototype.connect,start=OscillatorNode.prototype.start,buses=[];
AudioNode.prototype.connect=function(target,...rest){if(this instanceof GainNode&&target instanceof AudioDestinationNode)buses.push(this);return connect.call(this,target,...rest)};
OscillatorNode.prototype.start=function(...rest){window.proof.osc.push(buses.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,rest)};
window.setMaster=v=>{window.proof.volume=v;audio.refresh()};
function App(){
 const [ja,lang]=useState(true),[color,ink]=useState(true),[cut,timeout]=useState(false),[inside,show]=useState(true);
 const back=useRef(null);
 useLayoutEffect(()=>{back.current?.focus()},[]);
 useLayoutEffect(()=>{audio.setAudible(inside&&(!cut||jikkuri))},[cut,inside]);
 useLayoutEffect(()=>{if(!short||jikkuri)return;const t=setTimeout(()=>timeout(true),12000);return()=>clearTimeout(t)},[]);
 return <><nav className="qa">
  <button id="lang" onClick={()=>lang(!ja)}>LANG</button><button id="ink" onClick={()=>ink(!color)}>INK</button><button id="cut" onClick={()=>timeout(true)}>CUT</button>
 </nav><div data-asr-full-player>
 {!short&&<button id="back" data-asr-library-back ref={back} onClick={()=>{show(false);back.current?.focus()}}>Back</button>}
 {inside&&<PocketNativeAudioContext.Provider value={audio}><WashiCreaseCourier embedded={short} untimedTrial={short&&jikkuri} hostTimedOut={cut}
  languageMode={ja?'HIRAGANA':'ENGLISH'} palette={color?'pocket':'original'}
  getSfxLevel={()=>window.proof.volume} onPlayable={()=>window.proof.unlocks++}
  onTrialEnd={short?n=>window.proof.ends.push(n):undefined} onScore={s=>window.proof.scores.push(s)}
 /></PocketNativeAudioContext.Provider>}
 </div></>;
}
createRoot(document.getElementById('root')).render(<App/>);
`;
const app=await build({stdin:{contents:src,loader:'tsx',sourcefile:'washi-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'washi.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(app.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const name of ['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'])files.set(sub+path+name,[await readFile('public/'+path+name),name.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=washi.css><style>body{background:#1e2433;color:#ffedbb;margin:0}#root{display:grid;align-content:center;min-height:100dvh;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}.qa{position:absolute;right:0;top:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=washi.js></script>';
const server=createServer((request,response)=>{
 const p=new URL(request.url,'http://localhost').pathname;
 if(p===sub){response.setHeader('Content-Type','text/html');return response.end(html);}
 const file=files.get(p);if(!file){response.statusCode=404;return response.end();}
 response.setHeader('Content-Type',file[1]);return response.end(file[0]);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+sub;
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await (engine==='webkit'?webkit:chromium).launch({executablePath:process.env.WASHI_EXEC,...(engine==='chromium'?{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']}:{})});
 async function load(w,h,q='',touch=false){
  const phone=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:phone,hasTouch:phone}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const date=new Date('2026-12-23T00:00:00Z');await page.clock.install({time:date});await page.clock.pauseAt(new Date(+date+750));await page.goto(base+q);
  const host=page.locator('.washi-crease-courier'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n);
  const reach=async(pred,desc)=>{for(let i=0;i<48;i++){if(await pred())return;await advance(17);}assert.fail(desc);};
  await reach(async()=>!!await host.getAttribute('data-washi-scene'),'wasm booted');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const focus=()=>host.evaluate(e=>e.focus()),spots=new Map();
  for(const n of [1,2,4,8,16,32]){
   const b=await host.locator('[data-washi-control="'+n+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+n+' '+JSON.stringify(b));
   assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=w+.1&&b.y+b.height<=h+.1,'touch inside viewport');
   const point={x:b.x+b.width/2,y:b.y+b.height/2};
   assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-washi-control]')?.getAttribute('data-washi-control'),point),String(n));
   spots.set(n,point);
  }
  const geometry=await lcd.boundingBox();assert.ok(geometry&&Math.abs(geometry.width/geometry.height-2)<.025,'2:1 LCD');
  assert.ok(geometry.x>=0&&geometry.y>=0&&geometry.x+geometry.width<=w+.1&&geometry.y+geometry.height<=h+.1,'LCD inside viewport');
  async function hold(bit){
   if(touch){const {x,y}=spots.get(bit);await page.touchscreen.tap(x,y);return ()=>{};}
   await page.keyboard.down(washiKeys[bit]);return ()=>page.keyboard.up(washiKeys[bit]);
  }
  const d=washiDriver({host,hold,reach,advance});
  return {page,host,lcd,advance,d,focus,errors};
 }
 const receipt=(x,v)=>x.page.evaluate(()=>[window.proof.unlocks,window.proof.ends,window.proof.scores]).then(k=>assert.deepEqual(k,v));
 {
  const x=await load(844,390,'?short&jikkuri');await x.focus();
  for(const bit of [2,2,16,2])await x.d.press(bit);
  await x.d.wait('stamp',1);await x.d.wait('phase',0);await x.d.wait('pos',3);assert.equal(await x.d.n('low'),4);
  const img=await sharp(Buffer.from(await x.lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,thumb),img);await x.page.screenshot({path:join(proof,'washi-short-aperture.png')});}
  if(engine==='chromium'){
   const shipped=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e;});
   if(shipped)assert.deepEqual(img,shipped,'canonical authentic thumbnail');
  }
  await x.page.close();console.log('PASS real stamp-1 fold LCD');
 }
 if(process.env.WASHI_THUMB_ONLY!=='1'){
  if(process.env.WASHI_FULL_ONLY!=='1'){
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
   const x=await load(w,h,'?short&jikkuri',w<930);await x.focus();await x.advance(43500);
   await x.d.wait('phase',0);await x.d.wait('untimed',1);await x.d.press(32);await x.d.wait('guide',1);
   if(w===390){await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(60);await x.d.wait('cut',0);}
   assert.equal((await x.d.play()).score,266);await receipt(x,[1,[true],[266]]);assert.deepEqual(x.errors,[]);
   await x.page.close();console.log('PASS '+engine+' '+w+'x'+h+' 43.5s late actual '+(w<930?'touch':'keyboard')+' win');
  }
  {
   const x=await load(568,320,'?short&jikkuri',true);await x.advance(43500);await x.d.wrongOrder();await receipt(x,[0,[false],[]]);await x.page.close();
   console.log('PASS true wrong-order failure after 43.5s');
  }
  {
   const x=await load(320,568,'?short',true);await x.advance(12300);await x.d.wait('phase',3);await receipt(x,[0,[],[]]);await x.page.close();
   const y=await load(844,390,'?short',true);assert.equal((await y.d.play()).score,266);await receipt(y,[1,[true],[266]]);await y.page.close();
   console.log('PASS regular Rush timeout and true win before deadline');
  }
  }
  {
   const x=await load(1280,800);
   assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();
   const japanese=await x.lcd.evaluate(c=>c.toDataURL());await x.page.locator('#lang').evaluate(b=>b.click());await x.advance(70);
   assert.notEqual(await x.lcd.evaluate(c=>c.toDataURL()),japanese);assert.equal(await x.lcd.getAttribute('aria-label'),'Washi Crease Courier LCD');
   const colored=await x.lcd.evaluate(c=>c.toDataURL());await x.page.locator('#ink').evaluate(b=>b.click());await x.advance(70);
   assert.notEqual(await x.lcd.evaluate(c=>c.toDataURL()),colored);
   await x.d.press(16);await x.d.wait('scene','levels');await x.d.press(16);await x.d.wait('level',0);
   assert.equal((await x.d.play()).score,266);assert.deepEqual(await x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),washiSave),{open:2,best:266});
   const scope=()=>x.page.evaluate(()=>window.proof.osc);
   if(engine==='chromium')assert.ok((await scope()).some(a=>a.some(g=>Math.abs(g-.57)<.0001)));
   await x.page.reload();await x.d.wait('scene','title');await x.focus();await x.d.press(16);await x.d.wait('stage',1);await x.d.press(16);await x.d.wait('level',1);
   if(engine==='chromium'){
    await x.page.evaluate(()=>window.setMaster(0));await x.advance(60);
    await x.d.press(16);assert.equal((await scope()).length,0,'master mute');
    await x.page.evaluate(()=>window.setMaster(.64));await x.d.press(16);
    assert.ok((await scope()).some(a=>a.some(g=>Math.abs(g-.64)<.0001)),'restore scoped volume');
    await x.host.locator('header button[aria-pressed]').evaluate(b=>b.click());const before=(await scope()).length;
    await x.focus();await x.d.press(16);assert.equal((await scope()).length,before,'explicit local mute');
   }
   if(proof)await x.page.screenshot({path:join(proof,'washi-full-stage2.png')});
   const back=await x.page.evaluate(()=>{const b=document.querySelector('#back')?.getBoundingClientRect();return b?{x:b.x+b.width/2,y:b.y+b.height/2}:null;});assert.ok(back);
   await x.page.mouse.click(back.x,back.y);await x.advance(55);assert.equal(await x.host.count(),0);
   assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);await x.page.close();
   console.log('PASS full genuine save/reopen, Back, localized palette, scoped audio');
  }
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
