import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const dest=process.env.ARC_PROOF,scratch=await mkdtemp(join(tmpdir(),'clockwork-arc-browser-'));
const root='/math-rogue/',folder='public/arcade/clockwork-arc-lab/',bundle=join(scratch,'arc.mjs');
const storage='learning-rogue:clockwork-arc-lab:v1';
const fixture=`
 import React,{useLayoutEffect,useRef,useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {ClockworkArcLab} from './src/mini-games/after-school-rush/pocket/clockwork-arc-lab/ClockworkArcLab';
 import {arcKanaComplete} from './src/mini-games/after-school-rush/pocket/clockwork-arc-lab/arcVisual';
 import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
 const trial=new URLSearchParams(location.search).has('trial');
 window.lab={kana:arcKanaComplete(),qualified:0,verdicts:[],scores:[],notes:[],sound:true};
 const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.lab.sound ? .38 : 0}));
 const orig=OscillatorNode.prototype.start;
 OscillatorNode.prototype.start=function(...args){window.lab.notes.push(this.frequency.value);return orig.apply(this,args);};
 function Fixture(){
  const [locale,L]=useState('HIRAGANA'),[palette,I]=useState('pocket'),[pause,P]=useState(false);
  const back=useRef(null);
  useLayoutEffect(()=>{if(!trial)back.current.focus();},[]);
  useLayoutEffect(()=>scope.setAudible(!pause),[pause]);
  return <><div className="fixture-tools">
   <button id="lang" onClick={()=>L(locale==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>LANG</button>
   <button id="palette" onClick={()=>I(palette==='pocket'?'original':'pocket')}>INK</button>
   <button id="freeze" onClick={()=>P(!pause)}>FREEZE</button>
   <button id="se" onClick={()=>{window.lab.sound=!window.lab.sound;scope.refresh();}}>SE</button>
  </div><div data-asr-full-player>
   {!trial&&<button id="return" data-asr-library-back ref={back}>Library</button>}
   <PocketNativeAudioContext.Provider value={scope}><ClockworkArcLab embedded={trial} paused={pause} languageMode={locale} palette={palette}
    getSfxLevel={()=>window.lab.sound ? .38 : 0} onPlayable={()=>window.lab.qualified++}
    onTrialEnd={trial?result=>window.lab.verdicts.push(result):undefined} onScore={n=>window.lab.scores.push(n)} /></PocketNativeAudioContext.Provider>
  </div></>;
 }
 createRoot(document.getElementById('root')).render(<Fixture/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const files=new Map([[root+'arc.mjs',[bundle,'text/javascript']],[root+'arc.css',[join(scratch,'arc.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/clockwork-arc-lab/'+n,[folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const http=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===root){res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#142338}#root{min-height:100dvh;display:grid;align-content:center}#return{position:absolute;top:0;right:0;z-index:2}.fixture-tools{position:absolute;top:0;left:0;z-index:2}</style><link rel="stylesheet" href="arc.css"><div id="root"></div><script type="module" src="arc.mjs"></script>');return;}
 try{const [file,mime]=files.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(file));}
 catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>http.listen(0,'127.0.0.1',r));
let browser;
try{
 if(dest)await mkdir(dest,{recursive:true});
 const local='http://127.0.0.1:'+http.address().port;
 browser=await chromium.launch({args:['--no-sandbox']});
 for(const [width,height,touch,trial,kind] of [[1280,800,false,false,'full'],[844,390,true,false,'full-mute'],[568,320,true,true,'short-win'],
  [390,844,true,true,'idle'],[320,568,true,true,'walk-only'],[414,896,true,true,'dry-jump'],[720,405,true,true,'one-then-time']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(12000);
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:04Z'));
  await page.goto(local+root+(trial?'?trial=1':''),{waitUntil:'domcontentloaded'});
  const host=page.locator('.clockwork-arc-lab'),canvas=host.locator('canvas');
  const control=n=>host.locator('[data-arc-control="'+n+'"]'),attr=n=>host.getAttribute('data-arc-'+n);
  const info=async k=>{const a=await attr(k);assert(a!==null&&/^-?\d+$/.test(a),kind+' real rendered native field '+k+': '+a);return Number(a);};
  async function until(probe,what,n=1000){
   for(let i=0;i<n;i++){if(await probe())return;await page.clock.runFor(26);}
   throw Error(kind+' ('+width+'): '+what+' was not observed');
  }
  const want=(k,v,n)=>until(async()=>await attr(k)===String(v),k+'='+v,n);
  const at=n=>until(async()=>await info('tick')>=n,'native tick '+n);
  const lab=()=>page.evaluate(()=>window.lab);
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),storage);
  const shot=async name=>{if(dest)await host.screenshot({path:join(dest,name+'-'+kind+'-'+width+'x'+height+'.png')});};
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
  async function hold(mask){
   if(!cdp){await page.keyboard.down(keys[mask]);return ()=>page.keyboard.up(keys[mask]);}
   const target=control(mask),r=await target.boundingBox();
   assert(r&&r.width>=44&&r.height>=44,'actual ≥44px action '+mask+' at '+width);
   assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),kind+' visible action '+mask);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:mask}]});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function tap(mask){
   const release=await hold(mask);
   try{await page.clock.runFor(67);}finally{await release();}
   await page.clock.runFor(75);
  }
  async function ground(){await want('air',0,140);}
  async function walk(x){
   await ground();const from=await info('x')/256;
   if(Math.abs(x-from)>2){
    const release=await hold(x>from?2:1);
    try{await until(async()=>Math.abs(await info('x')/256-x)<2.15,'stood under sample '+x,135);}
    finally{await release();}
   }
   await page.clock.runFor(48);
   assert(Math.abs(await info('x')/256-x)<3.7);
  }
  async function jump(){
   const j=await info('jumps'), release=await hold(16);
   try{await want('jumps',j+1,80);}
   finally{await release();}
   const liveTarget=await info('tick')+2;
   await until(async()=>await info('tick')>=liveTarget||await info('phase')!==0,'jump visibly advanced');
   assert(await info('air')>=2,'native feet actually above the floor');
  }
  async function sample(count){
   const x=await info('gx');await walk(x);
   assert.equal(await info('got'),count-1,'standing alone cannot claim the sample');
   await jump();await want('got',count,135);
   assert(await info('air')>=3,'real in-air sample');
  }
  await host.waitFor();
  await until(()=>control(16).isEnabled(),'compiled source core loaded',480);
  await want('scene',trial?'course':'cover');
  const lcd=await canvas.boundingBox();
  assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.015,'native 128x64 frame is 2:1');
  if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<2,'the LCD remains centered');
  assert.equal(await canvas.evaluate(c=>c.getContext('2d').getImageData(1,1,1,1).data[3]),255);
  assert.deepEqual(await host.locator('[data-arc-control="16"],[data-arc-control="32"]').allTextContents(),['A','B']);
  assert((await lab()).kana,'all gameplay kana explicitly draw on the LCD');
  if(!trial){
   assert.equal(await page.evaluate(()=>document.activeElement.id),'return','native async cabinet must preserve shared Return focus');
   for(const name of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const h=await host.locator('a[href$="'+name+'"]').getAttribute('href');
    assert(h&&(await page.request.get(h)).ok(),'clickable provenance at production subpath');
   }
   const cover=()=>canvas.evaluate(c=>[...c.getContext('2d').getImageData(8,19,73,7).data].join(','));
   const japanese=await cover();
   await page.locator('#lang').click();await page.clock.runFor(60);
   assert.equal(await host.getAttribute('lang'),'en');assert.notEqual(await cover(),japanese,'LCD renders English, not just wrapper');
   await page.locator('#lang').click();await page.clock.runFor(60);assert.equal(await cover(),japanese);
  }
  const rgba=()=>canvas.evaluate(c=>[...c.getContext('2d').getImageData(1,1,1,1).data].join(','));
  const original=await rgba();
  await page.locator('#palette').click();await page.clock.runFor(60);assert.notEqual(await rgba(),original);
  await page.locator('#palette').click();await page.clock.runFor(60);assert.equal(await rgba(),original);
  await shot('entry');await host.focus();
  if(!trial){
   await tap(16);await want('scene','select');
   await tap(2);await want('selection',0);
   await tap(16);await want('scene','course');
  }
  const caption=()=>host.locator('figcaption').innerText();
  const shortTimeText=()=>until(async()=>await caption()==='じかんぎれ。','short timeout never advertises full-edition buttons');
  await want('phase',0);assert.equal(await info('limit'),trial?660:1470);
  assert.equal(await info('trial'),+trial);
  if(!touch){
   const tip=await info('tip-x');await page.clock.runFor(230);assert.notEqual(await info('tip-x'),tip,'actual pendulum moves');
   await page.locator('#freeze').click();const timer=await info('tick');await page.clock.runFor(860);assert.equal(await info('tick'),timer);
   await page.locator('#freeze').click();await host.focus();
   await tap(64);await want('pause',1);const localTimer=await info('tick');await page.clock.runFor(480);assert.equal(await info('tick'),localTimer);
   await tap(64);await want('pause',0);
   await page.locator('#se').click();await host.focus();
   await jump();await ground();assert.deepEqual((await lab()).notes,[],'global SE disabled at true jump makes no native oscillator');
   await page.locator('#se').click();await host.focus();await tap(4);await page.waitForTimeout(140);
  }
  if(kind==='full-mute'){
   const toggle=host.locator('header button[aria-pressed]');assert.equal(await toggle.getAttribute('aria-pressed'),'true');
   await toggle.click();await host.focus();await jump();await ground();assert.deepEqual((await lab()).notes,[],'local mute suppresses genuine jump');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k+':sound'),storage),'0');
   await toggle.click();await host.focus();
  }
  if(kind==='idle'||kind==='walk-only'||kind==='dry-jump'){
   if(kind==='walk-only'){await walk(await info('gx'));await want('jumps',0);await shot('under-sample');}
   if(kind==='dry-jump'){await jump();await tap(32);await want('braces',1);await ground();await shot('dry-brake');}
   await at(660);await want('phase',3);await want('got',0);await shortTimeText();
   assert.equal((await lab()).qualified,0);assert.deepEqual((await lab()).verdicts,[false]);
  }else if(kind==='one-then-time'){
   await sample(1);assert.equal((await lab()).qualified,1);await shot('one-real-sample');
   await at(660);await want('phase',3);await want('got',1);await shortTimeText();assert.deepEqual((await lab()).verdicts,[false]);
  }else{
   await sample(1);assert.equal((await lab()).qualified,1);await shot('true-airborne-claim');
   if(!touch)await until(async()=> (await lab()).notes.includes(784),'the scoped actual pickup note',80);
   for(let i=2;i<=(trial?2:3);i++)await sample(i);
   await want('phase',1);const points=await info('score');assert(points>=20);
   assert.equal((await lab()).qualified,1);assert.deepEqual((await lab()).scores,[points]);await shot('clear');
   if(trial){
    await until(async()=>await caption()==='かけらを 2つ あつめた！','short clear does not promise another lab or select actions');
    assert.deepEqual((await lab()).verdicts,[true]);
   }else{
    await until(async()=>/Aで つぎ、Bで/.test(await caption()),'full result still announces usable next and selection inputs');
    assert.deepEqual(await read(),{unlocked:2,best:points});
    await page.reload({waitUntil:'domcontentloaded'});await want('scene','cover');await want('unlocked',2);
    await host.focus();await tap(16);await want('scene','select');
    await tap(2);await want('selection',1);await tap(16);await want('scene','course');await want('stage',1);
    await want('gx',93);assert.deepEqual(await read(),{unlocked:2,best:points});
    await shot('second-lab-reopened');
   }
  }
  if(trial)assert.equal(await read(),null,'short round never writes full campaign');
  assert(requests.some(u=>u.endsWith(root+'arcade/clockwork-arc-lab/core.wasm')));
  assert(requests.every(u=>u.startsWith(local+'/')),'no external asset or ROM during actual play');
  assert.deepEqual(errors,[]);
  await cdp?.detach();await page.close();
  console.log('PASS Clockwork Arc',width,height,touch?'real touch':'real keyboard',kind);
 }
}finally{await browser?.close();await new Promise(r=>http.close(r));await rm(scratch,{recursive:true,force:true});}
