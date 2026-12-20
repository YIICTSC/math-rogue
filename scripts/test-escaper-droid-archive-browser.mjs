import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {archiveRoute} from './fixtures/escaper-droid-archive-route.mjs';
const base='/math-rogue/',cabinet=base+'arcade/escaper-droid-mirror-archive/',directory='public/arcade/escaper-droid-mirror-archive/',out=process.env.ARCHIVE_PROOF;
const assets=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(async x=>[cabinet+x,await readFile(directory+x)])));
if(out)await mkdir(out,{recursive:true});
const app=resolve('src/mini-games/after-school-rush/pocket/escaper-droid/EscaperDroidPilot.tsx'),visual=resolve('src/mini-games/after-school-rush/pocket/escaper-droid/archiveVisual.ts');
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {EscaperDroidPilot} from "+JSON.stringify(app)+";",
 "import {archiveKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!archiveKanaComplete())throw new Error('Incomplete cabinet Kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={starts:0,wins:[],points:[],backs:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[palette,setPalette]=React.useState('original'),[paused,setPause]=React.useState(false);return <>",
 "<nav className='fixture'><button id='lang' onClick={()=>setLang('ENGLISH')}>lang</button><button id='palette' onClick={()=>setPalette('pocket')}>palette</button><button id='pause' onClick={()=>setPause(v=>!v)}>pause</button></nav>",
 "<EscaperDroidPilot getSfxLevel={()=>.28} languageMode={lang} palette={palette} embedded={demo} paused={paused} onBack={()=>window.check.backs++} onScore={n=>window.check.points.push(n)} onPlayable={()=>window.check.starts++} onTrialEnd={demo?(won=>window.check.wins.push(won)):undefined}/></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const bundled=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false,outdir:'/tmp/archive-standalone-fixture',
 logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(base)}});
for(const x of bundled.outputFiles)assets.set(base+(x.path.endsWith('.css')?'main.css':'main.js'),x.contents);
const server=createServer((req,res)=>{
 const uri=new URL(req.url,'http://fixture').pathname;
 if(uri===base){
  res.setHeader('content-type','text/html; charset=utf-8');
  return res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#121b27;font:14px sans-serif}.fixture{opacity:.01;pointer-events:none;position:absolute;left:1px;top:1px;z-index:8}</style><link rel="stylesheet" href="'+base+'main.css"><div id="root"></div><script defer src="'+base+'main.js"></script></html>');
 }
 const content=assets.get(uri);
 if(!content){res.writeHead(404);return res.end();}
 res.setHeader('content-type',uri.endsWith('.wasm')?'application/wasm':uri.endsWith('.js')?'application/javascript':uri.endsWith('.css')?'text/css':'text/plain');
 return res.end(content);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,address=origin+base;
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const storage='learning-rogue:escaper-droid-mirror-archive:v1';
const records=[];
try{
 for(const [width,height,trial,touch,win] of [
  [1280,800,false,false,true],[390,844,true,true,true],[568,320,true,true,true],[320,568,true,true,false],[844,390,false,true,true],
 ]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const p=await context.newPage(),fail=[];
  await p.addInitScript(()=>{
   window.archiveAudio=0;const make=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(...args){window.archiveAudio++;return make.apply(this,args);};
  });
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  p.on('pageerror',e=>fail.push(String(e)));
  await p.goto(address+(trial?'?trial=1':''));
  const root=p.locator('.escaper-droid-mirror-archive'),surface=root.locator('canvas');
  const attr=n=>root.getAttribute('data-ed-'+n),num=async n=>Number(await attr(n));
  const expect=async(k,v)=>{
   for(let i=0;i<150;i++){
    if(await attr(k)===String(v))return;
    await p.clock.runFor(17);if(i%24===0)await new Promise(r=>setTimeout(r,8));
   }throw Error(k+' never reached '+v+' actual='+await attr(k)+' layout='+width);
  };
  await root.waitFor();await expect('phase',trial?2:0);
  assert.equal(await root.getAttribute('lang'),'ja');
  const report=await root.evaluate(e=>{
   const {x,width,height}=e.querySelector('canvas').getBoundingClientRect();
   return {x,width,height,docWidth:document.documentElement.scrollWidth,controls:[...e.querySelectorAll('[data-ed-control]')].map(b=>{
    const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height,b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];
   })};
  });
  assert(Math.abs(report.width/report.height-2)<.012,JSON.stringify(report));assert(Math.abs(report.width/2+report.x-width/2)<3,JSON.stringify(report));
  assert(report.docWidth<=width+1,JSON.stringify(report));assert.equal(report.controls.length,6);
  for(const [x,y,w,h,hit] of report.controls)assert(w>=43.5&&h>=43.5&&hit&&x>=0&&x+w<=width+1&&y>=0&&y+h<=height+1,JSON.stringify(report));
  const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'},cdp=touch?await context.newCDPSession(p):null;
  async function tap(n,ms=36){
   if(!touch)await p.keyboard.down(key[n]);else{
    const b=await root.locator('[data-ed-control="'+n+'"]').boundingBox();assert(b);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:n,x:b.x+b.width/2,y:b.y+b.height/2}]});
   }
   await p.clock.runFor(ms);
   if(!touch)await p.keyboard.up(key[n]);else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await p.clock.runFor(33);
  }
  async function photo(stage){if(out)await p.screenshot({path:join(out,width+'x'+height+'-'+stage+'.png')});}
  async function solve(which='exit'){
   const state=await root.evaluate(e=>{const a=e.dataset;return {grid:a.edGrid.split('/'),x:+a.edX,y:+a.edY,ordinary:+a.edOrdinary,exitKey:+a.edExitKey,ordinaryOpened:+a.edOrdinaryOpened,exitOpened:+a.edExitOpened};});
   for(const n of archiveRoute(state.grid,state,which))await tap(n);
  }
  await photo(trial?'trial':'title');await root.focus();
  if(!trial){
   await tap(16);await expect('phase',1);await tap(16);await expect('phase',2);await expect('width',13);
   if(!touch){
    await tap(64);await expect('phase',3);const frame=await attr('frame');await p.clock.runFor(330);assert.equal(await attr('frame'),frame);
    await tap(64);await expect('phase',2);
   }
  }else await expect('width',11);
  assert.equal(await attr('qualified'),null);
  if(!win){
   await solve('round');await expect('ordinary',1);await tap(16);await expect('inspection',1);
   const frame=await num('frame');await tap(32);await expect('restarts',1);assert((await num('frame'))>frame);
   assert.equal(await attr('qualified'),null);assert.deepEqual(await p.evaluate(()=>window.check.wins),[]);
   await p.clock.runFor(22_300);await expect('phase',5);
   assert.equal(await p.evaluate(()=>window.check.starts),0);assert.deepEqual(await p.evaluate(()=>window.check.wins),[false]);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);await photo('idle-remains-locked');
  }else{
   if(touch)await tap(16); // Unlock real playback with a released touch gesture.
   if(width===568){
    for(const n of [2,2,8,8,2])await tap(n);await expect('blocked',1);await expect('feedback',-1);
    await solve('diamond');await expect('ordinary',0);await expect('exit-key',1);
    if(await num('x')===6)await tap(1);await tap(1);await expect('feedback',-1);await expect('exit-key',1);
    assert.equal(await attr('qualified'),null);assert.equal(await p.evaluate(()=>window.check.starts),0);await photo('wrong-key-rejected');
    await tap(32);await expect('restarts',1);
   }
   await solve('round');await expect('ordinary',1);
   assert.equal(await attr('qualified'),null,'key acquisition is not a completed door');await photo('real-key');
   await solve('door');await expect('ordinary',0);await expect('ordinary-opened',1);await expect('qualified',true);
   assert.equal(await p.evaluate(()=>window.check.starts),1);
   if(width===568)console.log('ARCHIVE_LCD '+await surface.evaluate(c=>c.toDataURL()));
   await photo('real-opened-door');await solve();
   await expect('phase',4);await expect('exit-opened',1);await expect('exit-key',0);
   assert((await p.evaluate(()=>window.archiveAudio))>=7);assert.equal(await p.evaluate(()=>window.check.points.length),1);
   await photo('clear');
   if(trial){assert.deepEqual(await p.evaluate(()=>window.check.wins),[true]);assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);}
   else{
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),'2');
    const kana=await surface.evaluate(c=>c.toDataURL());
    await p.locator('#lang').dispatchEvent('click');await p.locator('#palette').dispatchEvent('click');await p.clock.runFor(120);
    assert.notEqual(await surface.evaluate(c=>c.toDataURL()),kana);await photo('english-color');
    assert.deepEqual(await (await p.request.get(origin+cabinet+'core.wasm')).body(),assets.get(cabinet+'core.wasm'));
    for(const entry of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
     const link=root.locator('footer a[href$="'+entry+'"]');assert.equal(await link.count(),1);
     assert.deepEqual(await (await p.request.get(await link.getAttribute('href'))).body(),assets.get(cabinet+entry));
    }
    await p.reload();await expect('phase',0);await root.focus();await tap(16);await expect('phase',1);await expect('unlocked',2);
    await tap(2);await expect('selected',1);await tap(16);await expect('phase',2);await expect('stage',1);
    await root.getByRole('button',{name:'もどる',exact:true}).click();assert.equal(await p.evaluate(()=>window.check.backs),1);
   }
  }
  assert.deepEqual(fail,[]);records.push({width,height,trial,touch,win});await cdp?.detach();await context.close();
 }
 console.log('PASS Escaper Droid live Mirror Archive keyboard and touch, wrong key refused, gated valid input, matched usage, kana, audio and saved Room 2',JSON.stringify(records));
}finally{await browser.close();server.close();}
