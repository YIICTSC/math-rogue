import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {lunarInput,lunarMarks} from './fixtures/ardubuggy-lunar-relay-route.mjs';
const base='/math-rogue/',cabinet=base+'arcade/ardubuggy-lunar-relay/',directory='public/arcade/ardubuggy-lunar-relay/',out=process.env.LUNAR_PROOF;
const assets=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(async x=>[cabinet+x,await readFile(directory+x)])));
if(out)await mkdir(out,{recursive:true});
const app=resolve('src/mini-games/after-school-rush/pocket/ardubuggy/ArduBuggyPilot.tsx'),visual=resolve('src/mini-games/after-school-rush/pocket/ardubuggy/buggyVisual.ts');
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {ArduBuggyPilot} from "+JSON.stringify(app)+";",
 "import {buggyKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!buggyKanaComplete())throw new Error('Incomplete cabinet Kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={starts:0,wins:[],points:[],backs:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[palette,setPalette]=React.useState('original'),[paused,setPause]=React.useState(false);return <>",
 "<nav className='fixture'><button id='lang' onClick={()=>setLang('ENGLISH')}>lang</button><button id='palette' onClick={()=>setPalette('pocket')}>palette</button><button id='pause' onClick={()=>setPause(v=>!v)}>pause</button></nav>",
 "<ArduBuggyPilot getSfxLevel={()=>.28} languageMode={lang} palette={palette} embedded={demo} paused={paused} onBack={()=>window.check.backs++} onScore={n=>window.check.points.push(n)} onPlayable={()=>window.check.starts++} onTrialEnd={demo?(won=>window.check.wins.push(won)):undefined}/></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const bundled=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false,outdir:'/tmp/lunar-standalone-fixture',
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
const storage='learning-rogue:ardubuggy-lunar-relay:v1';
const records=[];
try{
 for(const [width,height,trial,touch,win] of [
  [1280,800,false,false,true],[390,844,true,true,true],[568,320,true,true,true],[320,568,true,true,false],[844,390,false,true,true],
 ]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const p=await context.newPage(),fail=[];
  await p.addInitScript(()=>{
   window.buggyAudio=0;const make=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(...args){window.buggyAudio++;return make.apply(this,args);};
  });
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  p.on('pageerror',e=>fail.push(String(e)));
  await p.goto(address+(trial?'?trial=1':''));
  const root=p.locator('.ardubuggy-lunar-relay'),surface=root.locator('canvas');
  const attr=n=>root.getAttribute('data-ab-'+n),num=async n=>Number(await attr(n));
  const expect=async(k,v)=>{
   for(let i=0;i<180;i++){
    if(await attr(k)===String(v))return;
    await p.clock.runFor(17);
    if(i%24===0)await new Promise(r=>setTimeout(r,8));
   }throw Error(k+' never reached '+v+' actual='+await attr(k)+' layout='+width);
  };
  await root.waitFor();await expect('phase',trial?2:0);
  assert.equal(await root.getAttribute('lang'),'ja');
  const report=await root.evaluate(e=>{
   const {x,width,height}=e.querySelector('canvas').getBoundingClientRect();
   return {x,width,height,docWidth:document.documentElement.scrollWidth,controls:[...e.querySelectorAll('[data-ab-control]')].filter(b=>!b.disabled).map(b=>{
    const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height,b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];
   })};
  });
  assert(Math.abs(report.width/report.height-2)<.012,JSON.stringify(report));
  assert(Math.abs(report.width/2+report.x-width/2)<3,JSON.stringify(report));
  assert(report.docWidth<=width+1,JSON.stringify(report));assert.equal(report.controls.length,4);
  for(const [x,y,w,h,hit] of report.controls)assert(w>=43.5&&h>=43.5&&hit&&x>=0&&x+w<=width+1&&y>=0&&y+h<=height+1,JSON.stringify(report));
  const key={1:'ArrowLeft',2:'ArrowRight',16:'z',32:'x',64:'Escape'},cdp=touch?await context.newCDPSession(p):null;
  async function hold(mask){
   const pressed=Object.keys(key).map(Number).filter(n=>n&mask);
   if(!touch){
    for(const n of pressed)await p.keyboard.down(key[n]);
    return async()=>{for(const n of pressed)await p.keyboard.up(key[n]);};
   }
   const points=[];
   for(const n of pressed){
    const b=await root.locator('[data-ab-control="'+n+'"]').boundingBox();assert(b);
    points.push({id:n,x:b.x+b.width/2,y:b.y+b.height/2});
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function tap(mask,ms=37,rest=33){
   if(!mask){await p.clock.runFor(ms+rest);return;}
   const up=await hold(mask);await p.clock.runFor(ms);await up();await p.clock.runFor(rest);
  }
  async function photo(stage){if(out)await p.screenshot({path:join(out,width+'x'+height+'-'+stage+'.png')});}
  async function drive(){
   let firstMeasure=false,firstBridge=false;
   for(let steps=0;steps<335&&await num('phase')===2;steps++){
    const obs=await root.evaluate(e=>{const d=e.dataset;return [+d.abProgress,+d.abX,+d.abSpeed,+d.abLift,d.abMarks,+d.abSamples,+d.abBridged];});
    const [at,x,speed,lift,markText,samples,bridged]=obs,marks=lunarMarks(markText);
    if(!firstMeasure&&samples){firstMeasure=true;await photo('first-actual-measure');}
    if(!firstBridge&&bridged){firstBridge=true;await photo('actual-first-trench');}
    const input=lunarInput({at,x,speed,lift,marks});
    if(width===568&&lift>9&&!firstBridge&&bridged===0&&steps%6===0){
     await photo('actual-hop-over-dust');
    }
    await tap(input,input&48?36:83,18);
   }
   if(await num('phase')!==4)throw Error('Survey did not clear: '+JSON.stringify(await root.evaluate(e=>e.dataset)));
   assert(firstMeasure&&firstBridge);
  }
  await photo(trial?'trial':'title');await root.focus();
  if(!trial){
   await tap(16);await expect('phase',1);await tap(16);await expect('phase',2);
   if(!touch){
    await tap(64);await expect('phase',3);const at=await attr('progress');await p.clock.runFor(300);assert.equal(await attr('progress'),at);
    await tap(64);await expect('phase',2);
   }
   assert.equal(await attr('finish'),'2350');assert.equal(await attr('goal'),'4');
  }else{assert.equal(await attr('finish'),'1750');assert.equal(await attr('goal'),'3');}
  assert.equal(await attr('qualified'),null);
  if(!win){
   await tap(32,550);await expect('hops',1);await tap(16);await expect('scans',1);
   assert.equal(await attr('qualified'),null,'dry jump and blank scan do not unlock the encyclopedia');
   await p.clock.runFor(22_400);await expect('phase',5);await expect('damage',2);
   assert.equal(await p.evaluate(()=>window.check.starts),0);assert.deepEqual(await p.evaluate(()=>window.check.wins),[false]);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);await photo('unqualified-loss');
  }else{
   if(touch)await tap(1);
   await drive();
   assert.equal(await attr('qualified'),'true');assert((await num('samples'))>=await num('goal'));assert((await num('bridged'))>=await num('need'));
   assert.equal(await num('damage'),0);assert((await p.evaluate(()=>window.buggyAudio))>=8);
   assert.equal(await p.evaluate(()=>window.check.starts),1);assert.equal(await p.evaluate(()=>window.check.points.length),1);
   await photo('clear');
   if(trial){assert.deepEqual(await p.evaluate(()=>window.check.wins),[true]);assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);}
   else{
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),'2');
    const kana=await surface.evaluate(c=>c.toDataURL());
    if(!touch)console.log('LUNAR_LCD '+kana);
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
 console.log('PASS ArduBuggy live Lunar Relay keyboard and touch, scanning gates/trenches, kana and English, real audio, no-input rejection and saved Route 2',JSON.stringify(records));
}finally{await browser.close();server.close();}
