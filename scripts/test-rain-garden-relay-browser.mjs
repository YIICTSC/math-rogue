import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const proof=process.env.RAIN_PROOF, scratch=await mkdtemp(join(tmpdir(),'pocket-rain-garden-'));
const base='/math-rogue/',bundle=join(scratch,'garden.mjs'),assets='public/arcade/rain-garden-relay/',save='learning-rogue:rain-garden-relay:v1';
const fixture=`
 import React,{useState,useLayoutEffect,useRef} from 'react';
 import {createRoot} from 'react-dom/client';
 import {RainGardenRelay} from './src/mini-games/after-school-rush/pocket/rain-garden-relay/RainGardenRelay';
 import {allRainKana} from './src/mini-games/after-school-rush/pocket/rain-garden-relay/rainVisual';
 import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
 const trial=new URLSearchParams(location.search).has('trial');
 window.garden={kana:allRainKana(),qualified:0,results:[],score:[],notes:[],settings:{enabled:true}};
 const native=new PocketNativeAudio(()=>({bgm:0,sfx:window.garden.settings.enabled ? .42 : 0}));
 const note=OscillatorNode.prototype.start;
 OscillatorNode.prototype.start=function(...args){window.garden.notes.push(this.frequency.value);return note.apply(this,args);};
 function Fixture(){
  const [language,setLang]=useState('HIRAGANA'),[palette,setInk]=useState('pocket'),[paused,setPause]=useState(false);
  const back=useRef(null);
  useLayoutEffect(()=>{native.setAudible(!paused);if(!trial)back.current.focus();},[]);
  useLayoutEffect(()=>native.setAudible(!paused),[paused]);
  return <><div className="test-controls">
   <button id="locale" onClick={()=>setLang(language==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>LANG</button>
   <button id="ink" onClick={()=>setInk(palette==='pocket'?'original':'pocket')}>INK</button>
   <button id="pause" onClick={()=>setPause(!paused)}>FREEZE</button>
   <button id="global-audio" onClick={()=>{window.garden.settings.enabled=!window.garden.settings.enabled;native.refresh();}}>GLOBAL SE</button>
  </div>
  <div data-asr-full-player>
  {!trial&&<button id="back" data-asr-library-back ref={back}>Library</button>}
  <PocketNativeAudioContext.Provider value={native}>
   <RainGardenRelay embedded={trial} paused={paused} palette={palette} languageMode={language} getSfxLevel={()=>window.garden.settings.enabled ? .42 : 0}
    onPlayable={()=>window.garden.qualified++} onTrialEnd={trial?result=>window.garden.results.push(result):undefined}
    onScore={score=>window.garden.score.push(score)} />
  </PocketNativeAudioContext.Provider>
  </div></>;
 }
 createRoot(document.getElementById('root')).render(<Fixture/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'garden.mjs',[bundle,'text/javascript']],[base+'garden.css',[join(scratch,'garden.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/rain-garden-relay/'+f,[assets+f,f.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===base){
  res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#102c32}#root{min-height:100dvh;display:grid;align-content:center}.test-controls{position:absolute;top:0;left:0;z-index:2;opacity:.8}#back{position:absolute;top:0;right:0;z-index:2}</style><link rel="stylesheet" href="garden.css"><div id="root"></div><script type="module" src="garden.mjs"></script>');
  return;
 }
 try{const [file,type]=routes.get(path);res.setHeader('Content-Type',type);res.end(await readFile(file));}
 catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({args:['--no-sandbox']});
 for(const [width,height,mobile,trial,path] of [[1280,800,false,false,'full'],[390,844,true,true,'win'],
  [844,390,true,false,'full'],[568,320,true,true,'one'],[320,568,true,true,'catch']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  const touch=mobile?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:04Z'));
  await page.goto(origin+base+(trial?'?trial=1':''),{waitUntil:'domcontentloaded'});
  const host=page.locator('.rain-garden-relay'),lcd=host.locator('canvas');
  const ctl=n=>host.locator('[data-rain-control="'+n+'"]');
  const attr=n=>host.getAttribute('data-rain-'+n);
  const W=async(predicate,message,n=1100)=>{for(let i=0;i<n;i++){if(await predicate())return;await page.clock.runFor(33);}throw Error('No '+message+': '+width);};
  const is=async(k,wanted)=>await attr(k)===String(wanted);
  const to=(k,wanted,n)=>W(()=>is(k,wanted),k+'='+wanted,n);
  const n=async k=>{const raw=await attr(k);assert(raw!==null&&/^-?\d+$/.test(raw),'expected native readout '+k+': '+raw);return Number(raw);};
  const at=t=>W(async()=>await n('tick')>=t,'native tick '+t);
  const state=()=>page.evaluate(()=>window.garden);
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),save);
  const screen=async name=>{if(proof)await page.screenshot({path:join(proof,name+'-'+width+'x'+height+'.png')});};
  const k={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
  async function tap(button){
   if(touch){
    const target=ctl(button),b=await target.boundingBox();assert(b&&b.width>=44&&b.height>=44,'touch area '+button+' at '+width);
    assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),
     'controls must be physically reachable '+button);
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
    await page.clock.runFor(37);await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await page.keyboard.down(k[button]);await page.clock.runFor(37);await page.keyboard.up(k[button]);
   }
   // Two sampled native releases; avoids replaying held input through a menu transition.
   await page.clock.runFor(75);
  }
  async function go(target){
   let p=await n('lane');
   while(p!==target){await tap(p<target?2:1);const next=await n('lane');assert.notEqual(p,next);p=next;}
  }
  async function collect(lane,count){
   await go(lane);await to('caught',count);assert(await n('water')>0);
  }
  async function water(side,total){
   await go(side===0?0:5);
   await W(async()=>await n(side===0?'gate-west':'gate-east')>7,'ready recipient');await to('edge','ready');
   await tap(16);await to('delivered',total);
  }
  await host.waitFor();
  if(!trial){
   await W(()=>ctl(16).isEnabled(),'real shipped core',450);
   await to('scene','cover');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'back','slow core must not steal Return focus');
   assert.equal(await host.locator('footer a').count(),3);
   for(const file of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const href=await host.locator('footer a[href$="'+file+'"]').getAttribute('href');
    assert(href&&(await page.request.get(href)).ok(),'live credit '+file);
   }
  }else await to('scene','bed',550);
  const info=await lcd.boundingBox();assert(info&&Math.abs(info.width/info.height-2)<.012,'2:1 LCD');
  if(width>height)assert(Math.abs(info.x+info.width/2-width/2)<2,'centered landscape LCD '+width+' '+JSON.stringify(info));
  assert(await lcd.evaluate(c=>c.width===128&&c.height===64&&c.getContext('2d').getImageData(1,1,1,1).data[3]===255));
  assert.deepEqual(await host.locator('[data-rain-control="16"],[data-rain-control="32"]').allTextContents(),['A','B']);
  async function pixels(){return lcd.evaluate(c=>[...c.getContext('2d').getImageData(8,23,67,7).data].join(','));}
  assert((await state()).kana,'every used Japanese LCD glyph present');
  const before=await pixels();
  await page.locator('#ink').click();await page.clock.runFor(50);
  assert.notEqual(await pixels(),before,'pixel-level palette change');
  await page.locator('#ink').click();await page.clock.runFor(50);
  if(!trial){
   await page.locator('#locale').click();await page.clock.runFor(60);assert.equal(await host.getAttribute('lang'),'en');
   assert.notEqual(await pixels(),before,'pixel-level English acknowledgment');
   await page.locator('#locale').click();await page.clock.runFor(50);assert.equal(await pixels(),before);
  }
  await screen('garden-cover-or-trial');
  await host.focus();
  if(!trial){
   await tap(16);await to('scene','select');
   await tap(2);await to('selection',0);assert.equal(await saved(),null,'locked stage cannot be selected');
   await tap(16);await to('scene','bed');
  }
  if(!mobile){
   await page.locator('#pause').click();
   const baseline=await n('tick');await page.clock.runFor(600);assert.equal(await n('tick'),baseline);
   await page.locator('#pause').click();await host.focus();
   await tap(64);await to('pause',1);const fixed=await n('tick');
   await page.clock.runFor(380);assert.equal(await n('tick'),fixed);
   await tap(64);await to('pause',0);
   // Explicit browser gesture and a real active driver, not direct audio method invocation.
   await page.waitForTimeout(120);
  }
  await to('phase',0);assert.equal(await n('trial'),+trial);assert.equal(await n('limit'),trial?750:1320);
  if(!mobile){await page.locator('#global-audio').click();await host.focus();}
  await collect(2,1);
  if(!mobile){
   assert.deepEqual((await state()).notes,[],'global SE off emits no native oscillator even on genuine catch');
   await page.locator('#global-audio').click();await host.focus();await tap(4);await page.waitForTimeout(160);
  }
  assert.equal((await state()).qualified,0,'catch alone does not count');
  await screen('garden-real-catch');
  if(path==='catch'){
   await tap(16);assert.equal(await n('delivered'),0,'dry in-lane input does not water');
   await at(750);await to('phase',2);assert.equal((await state()).qualified,0);assert.deepEqual((await state()).results,[false]);
  }else{
   if(!trial)await collect(3,2);
   await water(0,trial?1:2);await to('edge','done');assert.equal((await state()).qualified,1);
   await screen('garden-true-handoff');
   if(!mobile)await W(async()=> (await state()).notes.some(note=>note===523),'native scoped handoff note',50);
   if(path==='one'){
    await at(750);await to('phase',2);const now=await state();assert.equal(now.qualified,1);assert.deepEqual(now.results,[false]);
    await host.getByText('なえを そだてきれなかった。',{exact:true}).waitFor();
   }else{
    if(trial)await collect(3,2);
    else{
     await collect(2,3);
     await collect(4,4);
    }
    await water(1,trial?2:4);await to('phase',1);await screen('garden-both-beds');
    assert.deepEqual((await state()).score,[trial?28:44]);assert.equal((await state()).qualified,1);
    if(trial){
     assert.deepEqual((await state()).results,[true]);
     await host.getByText('りょうほうの なえが そだった。',{exact:true}).waitFor();
     await page.locator('#locale').click();
     await host.getByText('Both beds are in bloom.',{exact:true}).waitFor();
    }else{
     await host.getByText(/Aで つぎ、Bで えらぶ。/).waitFor();
     assert.deepEqual(await saved(),{unlocked:2,best:44});
     await page.reload({waitUntil:'domcontentloaded'});await to('scene','cover');
     await host.focus();await tap(16);await to('scene','select');
     await tap(2);await to('selection',1);await tap(16);await to('scene','bed');
     await to('stage',1);assert.equal(await n('need-west'),3);await screen('garden-next-after-reload');
    }
   }
  }
  if(trial)assert.equal(await saved(),null,'short mode never writes full progression');
  assert.deepEqual(errors,[]);
  assert(requests.some(url=>url.endsWith(base+'arcade/rain-garden-relay/core.wasm')));
  assert(requests.every(url=>url.startsWith(origin+'/')),'no original media or remote runtime dependency');
  await touch?.detach();await page.close();
  console.log('PASS Rain Garden',width,height,mobile?'touch':'keyboard',path);
 }
}finally{
 await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});
}
