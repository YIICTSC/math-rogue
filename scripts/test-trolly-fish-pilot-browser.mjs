import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {steerCourier,parseCourier} from './fixtures/trolly-fish-route.mjs';
const base='/math-rogue/',cabinet=base+'arcade/trolly-fish-pilot/',directory='public/arcade/trolly-fish-pilot/',out=process.env.TROLLY_PROOF;
const assets=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(async x=>[cabinet+x,await readFile(directory+x)])));
if(out)await mkdir(out,{recursive:true});
const app=resolve('src/mini-games/after-school-rush/pocket/trolly-fish/TrollyFishPilot.tsx'),visual=resolve('src/mini-games/after-school-rush/pocket/trolly-fish/courierVisual.ts');
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {TrollyFishPilot} from "+JSON.stringify(app)+";",
 "import {courierKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!courierKanaComplete())throw new Error('Incomplete cabinet Kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={starts:0,wins:[],points:[],backs:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[palette,setPalette]=React.useState('original'),[paused,setPause]=React.useState(false);return <>",
 "<nav className='fixture'><button id='lang' onClick={()=>setLang('ENGLISH')}>lang</button><button id='palette' onClick={()=>setPalette('pocket')}>palette</button><button id='pause' onClick={()=>setPause(v=>!v)}>pause</button></nav>",
 "<TrollyFishPilot getSfxLevel={()=>.28} languageMode={lang} palette={palette} embedded={demo} paused={paused} onBack={()=>window.check.backs++} onScore={n=>window.check.points.push(n)} onPlayable={()=>window.check.starts++} onTrialEnd={demo?(won=>window.check.wins.push(won)):undefined}/></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const bundled=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false,outdir:'/tmp/trolly-standalone-fixture',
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
const storage='learning-rogue:trolly-fish-lantern-current:v1';
const records=[];
try{
 for(const [width,height,trial,touch,win] of [
  [1280,800,false,false,true],[390,844,true,true,true],[568,320,true,true,true],[320,568,true,true,false],[844,390,false,true,true],
 ]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const p=await context.newPage(),fail=[];
  await p.addInitScript(()=>{
   window.courierAudio=0;const make=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(...args){window.courierAudio++;return make.apply(this,args);};
  });
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
  p.on('pageerror',e=>fail.push(String(e)));
  await p.goto(address+(trial?'?trial=1':''));
  const root=p.locator('.trolly-fish-pilot'),surface=root.locator('canvas');
  const attr=n=>root.getAttribute('data-tf-'+n),num=async n=>Number(await attr(n));
  const reach=async(fn,label,max=340,delta=17)=>{for(let i=0;i<max;i++){
   if(await fn())return;await p.clock.runFor(delta);
   if(i%20===0)await new Promise(resolve=>setTimeout(resolve,8));
  }throw Error(width+'×'+height+' never reached '+label+' phase='+await attr('phase')+' delivered='+await attr('hits'));};
  const expect=(k,v)=>reach(async()=>await attr(k)===String(v),k+'='+v);
  await reach(()=>root.isVisible(),'root');await expect('phase',trial?2:0);
  assert.equal(await root.getAttribute('lang'),'ja');
  assert.deepEqual(await (await p.request.get(origin+cabinet+'core.wasm')).body(),assets.get(cabinet+'core.wasm'));
  const report=await root.evaluate(e=>{
   const {x,y,width,height}=e.querySelector('canvas').getBoundingClientRect();
   return {x,y,width,height,docWidth:document.documentElement.scrollWidth,controls:[...e.querySelectorAll('[data-tf-control]')].map(b=>{
    const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height,b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];
   })};
  });
  assert(Math.abs(report.width/report.height-2)<.012,JSON.stringify(report));
  assert(Math.abs(report.width/2+report.x-width/2)<3,JSON.stringify(report));
  assert(report.docWidth<=width+1,JSON.stringify(report));
  for(const [x,y,w,h,hit] of report.controls)assert(w>=43.5&&h>=43.5&&hit&&x>=0&&x+w<=width+1&&y>=0&&y+h<=height+1,JSON.stringify(report));
  const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  const ch=touch?await context.newCDPSession(p):null;
  async function hold(i){
   if(!touch){await p.keyboard.down(key[i]);return async()=>p.keyboard.up(key[i]);}
   const b=await root.locator('[data-tf-control="'+i+'"]').boundingBox();assert(b);
   await ch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:i,x:b.x+b.width/2,y:b.y+b.height/2}]});
   return ()=>ch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function tap(i,time=45,rest=40){const lift=await hold(i);await p.clock.runFor(time);await lift();await p.clock.runFor(rest);}
  async function photo(stage){if(out)await p.screenshot({path:join(out,width+'x'+height+'-'+stage+'.png')});}
  async function collect(until){
   for(let n=0;n<460&&await num('phase')===2&&!await until();n++){
    const y=await num('y'),marks=parseCourier(await attr('objects')),dir=steerCourier(y,marks);
    if(!dir){await p.clock.runFor(50);continue;}
    const t=marks.filter(o=>o.kind===0&&o.x>=18).sort((a,b)=>a.x-b.x)[0];
    const frames=Math.min(4,Math.max(1,Math.floor((Math.abs(t.y-y)-1)/1.5)));
    await tap(dir,Math.ceil(frames*1000/60),17);
   }
  }
  await photo(trial?'trial':'title');await root.focus();
  if(!trial){
   await tap(16);await expect('phase',1);await tap(16);await expect('phase',2);
   if(!touch){await tap(64);await expect('phase',3);const clock=await attr('frame');await p.clock.runFor(350);assert.equal(await attr('frame'),clock);await tap(64);await expect('phase',2);}
  }
  assert.equal(await attr('qualified'),null);
  if(!win){
   const y0=await num('y');await tap(4,26,19);assert(await num('y')<y0);
   await tap(32);await expect('powers',1);assert.equal(await attr('qualified'),null,'activation cannot grant discovery');
   await p.clock.runFor(22_400);await expect('phase',6);
   assert.equal(await attr('hits'),'0');assert.deepEqual(await p.evaluate(()=>window.check.wins),[false]);
   assert.equal(await p.evaluate(()=>window.check.starts),0);assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);
   await photo('unchanged-timeout');
  }else{
   if(touch)await tap(1); // the real released touch authorizes sound before the first catch
   if(width===568){
    await tap(32);await expect('powers',1);assert((await attr('timers')).split(',')[0]>0);
    assert.equal(await attr('qualified'),null);await photo('genuine-ability');
   }
   await collect(async()=>await num('hits')===1);await expect('hits',1);await expect('chain',1);
   assert.equal(await p.evaluate(()=>window.check.starts),1);
   if(width===568){
    const data=await surface.evaluate(c=>c.toDataURL());console.log('TROLLY_LCD '+data);
   }
   await photo('actual-first-catch');
   if(!touch&&!trial){
    await reach(async()=>await num('misses')===1,'an actually passed parcel');
    assert.equal(await num('hits'),1);assert.equal(await num('chain'),0,'a miss immediately resets the current streak');
   }
   await collect(()=>false);await expect('phase',4);assert(await num('hits')>=await num('goal'));assert(await num('chain-best')>=await num('chain-goal'));
   assert((await p.evaluate(()=>window.courierAudio))>=6,'real cargo and clear sounds were played through the actual audio engine');
   if(width===568)assert.equal(await num('expired'),1,'temporary ability expired during ordinary play');
   assert.equal(await p.evaluate(()=>window.check.points.length),1);await photo('clear');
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
    await root.getByRole('button',{name:'もどる',exact:true}).click();assert.equal(await p.evaluate(()=>window.check.backs),1);
   }
  }
  assert.deepEqual(fail,[]);records.push({width,height,trial,touch,win});await ch?.detach();await context.close();
 }
 console.log('PASS Trolly Fish Lantern Current keyboard and touch, real streak/reset, genuine ability activation and expiry, live audio, locked idle and saved next route',JSON.stringify(records));
}finally{await browser.close();server.close();}
