import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const base='/math-rogue/',cabinet=base+'arcade/pixelportal-pilot/',directory='public/arcade/pixelportal-pilot/',out=process.env.PIXEL_PROOF;
const assets=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(async x=>[cabinet+x,await readFile(directory+x)])));
if(out)await mkdir(out,{recursive:true});
const app=resolve('src/mini-games/after-school-rush/pocket/pixelportal/PixelPortalPilot.tsx'),visual=resolve('src/mini-games/after-school-rush/pocket/pixelportal/archVisual.ts');
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {PixelPortalPilot} from "+JSON.stringify(app)+";",
 "import {archKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!archKanaComplete())throw new Error('Incomplete cabinet Kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={starts:0,wins:[],points:[],backs:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[palette,setPalette]=React.useState('original'),[paused,setPause]=React.useState(false);return <>",
 "<nav className='fixture'><button id='lang' onClick={()=>setLang('ENGLISH')}>lang</button><button id='palette' onClick={()=>setPalette('pocket')}>palette</button><button id='pause' onClick={()=>setPause(v=>!v)}>pause</button></nav>",
 "<PixelPortalPilot getSfxLevel={()=>.28} languageMode={lang} palette={palette} embedded={demo} paused={paused} onBack={()=>window.check.backs++} onScore={n=>window.check.points.push(n)} onPlayable={()=>window.check.starts++} onTrialEnd={demo?(won=>window.check.wins.push(won)):undefined}/></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const bundled=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false,outdir:'/tmp/pixel-standalone-fixture',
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
const storage='learning-rogue:pixelportal-tidal-arches:v1';
const records=[];
try{
 for(const [width,height,trial,touch,win] of [
  [1280,800,false,false,true],[390,844,true,true,true],[568,320,true,true,true],[320,568,true,true,false],[844,390,false,true,true],
 ]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const p=await context.newPage(),fail=[];
  await p.addInitScript(()=>{
   window.archAudio=0;const make=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(...args){window.archAudio++;return make.apply(this,args);};
  });
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
  p.on('pageerror',e=>fail.push(String(e)));
  await p.goto(address+(trial?'?trial=1':''));
  const root=p.locator('.pixelportal-pilot'),surface=root.locator('canvas');
  const attr=n=>root.getAttribute('data-pa-'+n),num=async n=>Number(await attr(n));
  const reach=async(fn,label,max=320,delta=17)=>{for(let i=0;i<max;i++){
   if(await fn())return;await p.clock.runFor(delta);
   if(i%20===0)await new Promise(resolve=>setTimeout(resolve,9));
  }throw Error(width+'×'+height+' never reached '+label+' phase='+await attr('phase')+' x='+await attr('x')+' y='+await attr('y'));};
  const expect=(k,v)=>reach(async()=>await attr(k)===String(v),k+'='+v);
  await reach(()=>root.isVisible(),'root');await expect('phase',trial?2:0);
  assert.equal(await root.getAttribute('lang'),'ja');
  assert.deepEqual(await (await p.request.get(origin+cabinet+'core.wasm')).body(),assets.get(cabinet+'core.wasm'));
  const report=await root.evaluate(e=>{
   const {x,y,width,height}=e.querySelector('canvas').getBoundingClientRect();
   return {x,y,width,height,docWidth:document.documentElement.scrollWidth,controls:[...e.querySelectorAll('[data-pa-control]')].map(b=>{
    const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height,b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];
   })};
  });
  assert(Math.abs(report.width/report.height-2)<.012,JSON.stringify(report));
  assert(Math.abs(report.width/2+report.x-width/2)<3,JSON.stringify(report));
  assert(report.docWidth<=width+1,JSON.stringify(report));
  for(const [x,y,w,h,hit] of report.controls)assert(w>=43.5&&h>=43.5&&hit&&x>=0&&x+w<=width+1&&y>=0&&y+h<=height+1,JSON.stringify(report));
  const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  const ch=touch?await context.newCDPSession(p):null;
  async function hold(mask){
   const buttons=Object.keys(key).map(Number).filter(i=>mask&i);
   if(!touch){for(const i of buttons)await p.keyboard.down(key[i]);return async()=>{for(const i of buttons.toReversed())await p.keyboard.up(key[i]);};}
   const points=[];
   for(const i of buttons){const b=await root.locator('[data-pa-control="'+i+'"]').boundingBox();assert(b);points.push({id:i,x:b.x+b.width/2,y:b.y+b.height/2});}
   await ch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   return ()=>ch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function tap(mask,time=45){const lift=await hold(mask);await p.clock.runFor(time);await lift();await p.clock.runFor(40);}
  async function photo(stage){if(out)await p.screenshot({path:join(out,width+'x'+height+'-'+stage+'.png')});}
  await photo(trial?'trial':'title');
  await root.focus();
  if(!trial){
   await tap(16);await expect('phase',1);await tap(16);await expect('phase',2);
   if(!touch){await tap(64);await expect('phase',3);const clock=await attr('frame');await p.clock.runFor(350);assert.equal(await attr('frame'),clock);await tap(64);await expect('phase',2);}
  }
  assert.equal(await attr('qualified'),null);
  if(!win){
   const x0=await num('x');await tap(2,95);assert(await num('x')>x0);
   await tap(32);await expect('resets',1);
   assert.equal(await attr('qualified'),null);
   await p.clock.runFor(22_500);await expect('phase',6);
   assert.deepEqual(await p.evaluate(()=>window.check.wins),[false]);assert.equal(await p.evaluate(()=>window.check.starts),0);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);assert.equal(await p.evaluate(()=>window.archAudio),0);await photo('idle-timeout');
  }else{
   if(touch)await tap(8); // a released real touch unlocks Web Audio even in a fresh profile
   const lift=await hold(2);
   await new Promise(resolve=>setTimeout(resolve,90)); // the gesture authorizes the actual audio engine
   await expect('crosses',1);await expect('kind',2);
   assert((await num('before'))>0);assert.equal(await num('after'),-(await num('before')));
   assert((await num('cool'))>0);assert.equal(await p.evaluate(()=>window.check.starts),1);
   await photo('inverted-real-gate');
   if(width===568){const data=await surface.evaluate(c=>c.toDataURL());console.log('PIXEL_LCD '+data);}
   await expect('chip',true);
   await reach(async()=>await num('x')>=await num('door-x')-6,'slow near lit exit');
   await lift();await expect('phase',4);await photo('clear');
   assert.equal(await p.evaluate(()=>window.check.points.length),1);
   assert((await p.evaluate(()=>window.archAudio))>=7,'the genuine gate/light/result generated custom separate sound cues');
   if(trial){
    assert.deepEqual(await p.evaluate(()=>window.check.wins),[true]);assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);
   }else{
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),'2');
    const kana=await surface.evaluate(x=>x.toDataURL());
    await p.locator('#lang').dispatchEvent('click');await p.locator('#palette').dispatchEvent('click');await p.clock.runFor(120);
    assert.notEqual(await surface.evaluate(x=>x.toDataURL()),kana);await photo('english-color');
    for(const f of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
     const found=root.locator('footer a[href$="'+f+'"]');assert.equal(await found.count(),1);
     assert.deepEqual(await (await p.request.get(await found.getAttribute('href'))).body(),assets.get(cabinet+f));
    }
    await p.reload();await expect('phase',0);await root.focus();await tap(16);await expect('phase',1);await expect('unlocked',2);
    await tap(2);await expect('selected',1);await tap(16);await expect('phase',2);await expect('stage',1);
    if(!touch){
     const go=await hold(2);await reach(async()=>await num('x')>=24,'launch from the marked position',420,8);
     assert(await num('x')<=25.9);await tap(16,32);
     await expect('crosses',1);await expect('kind',1);assert((await num('before'))<0);assert.equal(await num('after'),await num('before'));
     await photo('normal-carry');
     await expect('chip',true);await reach(async()=>await num('x')>=await num('door-x')-6,'brake above the second exit',320,8);
     await go();await expect('phase',4);assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),'3');
    }
    await root.getByRole('button',{name:'もどる',exact:true}).click();assert.equal(await p.evaluate(()=>window.check.backs),1);
   }
  }
  assert.deepEqual(fail,[]);
  records.push({width,height,trial,touch,win});await ch?.detach();await context.close();
 }
 console.log('PASS PixelPortal Tidal Arches keyboard and touch, real inverted and normal momentum, chip/gate, separate trial, idle/restart no discovery, actual original audio and persisted rooms',JSON.stringify(records));
}finally{await browser.close();server.close();}
