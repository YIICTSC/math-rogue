import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {steerTide} from './fixtures/jelliboi-route.mjs';
const base='/math-rogue/',cabinet=base+'arcade/jelliboi-pilot/',directory='public/arcade/jelliboi-pilot/',out=process.env.JELLI_PROOF;
const assets=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(async x=>[cabinet+x,await readFile(directory+x)])));
if(out)await mkdir(out,{recursive:true});
const app=resolve('src/mini-games/after-school-rush/pocket/jelliboi/JelliBoiPilot.tsx'),visual=resolve('src/mini-games/after-school-rush/pocket/jelliboi/jelliVisual.ts');
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {JelliBoiPilot} from "+JSON.stringify(app)+";",
 "import {jelliKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!jelliKanaComplete())throw new Error('Incomplete cabinet Kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={starts:0,wins:[],points:[],backs:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[palette,setPalette]=React.useState('original'),[paused,setPause]=React.useState(false);return <>",
 "<nav className='fixture'><button id='lang' onClick={()=>setLang('ENGLISH')}>lang</button><button id='palette' onClick={()=>setPalette('pocket')}>palette</button><button id='pause' onClick={()=>setPause(v=>!v)}>pause</button></nav>",
 "<JelliBoiPilot languageMode={lang} palette={palette} embedded={demo} paused={paused} onBack={()=>window.check.backs++} onScore={n=>window.check.points.push(n)} onPlayable={()=>window.check.starts++} onTrialEnd={demo?(won=>window.check.wins.push(won)):undefined}/></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const bundled=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false,outdir:'/tmp/jelli-standalone-fixture',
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
const storage='learning-rogue:jelliboi-lantern-tide:v1';
const records=[];
try{
 for(const [width,height,trial,touch,win] of [
  [1280,800,false,false,true],[390,844,true,true,true],[568,320,true,true,true],[320,568,true,true,false],[844,390,false,true,true],
 ]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const p=await context.newPage(),fail=[];
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
  p.on('pageerror',e=>fail.push(String(e)));
  await p.goto(address+(trial?'?trial=1':''));
  const root=p.locator('.jelliboi-pilot'),surface=root.locator('canvas');
  const attr=n=>root.getAttribute('data-jl-'+n),num=async n=>Number(await attr(n));
  const reach=async(fn,label,max=300)=>{for(let i=0;i<max;i++){
   if(await fn())return;
   await p.clock.runFor(27);
   if(i%15===0)await new Promise(resolve=>setTimeout(resolve,10));
  }throw Error(width+' '+height+' never reached '+label+' phase='+await attr('phase')+' form='+await attr('form'));};
  const expect=(k,v)=>reach(async()=>await attr(k)===String(v),k+'='+v);
  await reach(()=>root.isVisible(),'root');
  await expect('phase',trial?2:0);
  assert.equal(await root.getAttribute('lang'),'ja');
  const moduleResponse=await p.request.get(origin+cabinet+'core.wasm');
  assert.deepEqual(await moduleResponse.body(),assets.get(cabinet+'core.wasm'));
  const report=await root.evaluate(e=>{
   const {x,y,width,height}=e.querySelector('canvas').getBoundingClientRect();
   const controls=Array.from(e.querySelectorAll('[data-jl-control]')).map(b=>{const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height,b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];});
   return {x,y,width,height,controls,docWidth:document.documentElement.scrollWidth};
  });
  assert(Math.abs(report.width/report.height-2)<.012,JSON.stringify(report));
  assert(Math.abs(report.width/2+report.x-width/2)<3,JSON.stringify(report));
  assert(report.docWidth<=width+1,JSON.stringify(report));
  for(const [x,y,w,h,hit] of report.controls)assert(w>=43.5&&h>=43.5&&hit&&x>=0&&x+w<=width+1&&y>=0&&y+h<=height+1,JSON.stringify(report));
  const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  const ch=touch?await context.newCDPSession(p):null;
  async function tap(mask,time=44){
   const buttons=Object.keys(key).map(Number).filter(i=>mask&i);
   if(!touch){for(const i of buttons)await p.keyboard.down(key[i]);}
   else{
    const points=[];
    for(const i of buttons){const b=await root.locator('[data-jl-control="'+i+'"]').boundingBox();assert(b);points.push({id:i,x:b.x+b.width/2,y:b.y+b.height/2});}
    if(points.length)await ch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   }
   await p.clock.runFor(time);
   if(!touch){for(const i of buttons.toReversed())await p.keyboard.up(key[i]);}
   else if(buttons.length)await ch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await p.clock.runFor(40);
  }
  async function photo(stage){if(out)await p.screenshot({path:join(out,width+'x'+height+'-'+stage+'.png')});}
  await photo(trial?'trial':'title');
  if(!trial){
   await root.focus();await tap(16);await expect('phase',1);await tap(16);await expect('phase',2);
   await expect('form',0);await photo('larva');
   await reach(async()=>await num('age')>30,'several sinking frames');
   if(!touch){
    await tap(64);await expect('phase',3);const frozen=await attr('age');await p.clock.runFor(550);
    assert.equal(await attr('age'),frozen);await tap(64);await expect('phase',2);
   }
   await expect('form',1);await photo('polyp');
   await expect('form',2);await reach(async()=>await num('age')>32,'the new bud has finished growing');
  }else{
   await expect('form',2);
  }
  assert.equal(await attr('qualified'),null);
  if(!win){
   await tap(2);assert.equal(await attr('qualified'),null);
   await p.clock.runFor(22_500);await expect('phase',6);
   assert.deepEqual(await p.evaluate(()=>window.check.wins),[false]);assert.equal(await p.evaluate(()=>window.check.starts),0);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);
   await photo('idle-timeout');
  }else{
   await tap(2|32);
   await expect('pulses',1);assert.equal(await p.evaluate(()=>window.check.starts),1);
   await photo('pulse');
   await expect('form',3);
   if(width===568){const img=await surface.evaluate(c=>c.toDataURL());console.log('JELLI_LCD '+img);}
   await photo('medusa');
   if(!trial){
    const y=await num('y');
    await tap(16,64);
    assert(await num('y')>y,'A held actually dives');
   }
   for(let n=0;n<430&&await num('phase')===2;n++){
    const light=(await attr('lights')).split(';').map(s=>s.split(',').map(Number)).map(([x,y,active])=>({x,y,active})).find(it=>it.active);
    const mask=steerTide(await num('x'),await num('y'),await num('burst'),light,await num('goal'));
    await tap(mask);
   }
   await expect('phase',4);assert.equal(await num('pearls'),await num('target'));
   assert.equal(await p.evaluate(()=>window.check.points.length),1);
   await photo('clear');
   if(trial){
    assert.deepEqual(await p.evaluate(()=>window.check.wins),[true]);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);
   }else{
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),'2');
    const kana=await surface.evaluate(x=>x.toDataURL());
    await p.locator('#lang').dispatchEvent('click');await p.locator('#palette').dispatchEvent('click');await p.clock.runFor(120);
    assert.notEqual(await surface.evaluate(x=>x.toDataURL()),kana);
    await photo('english-color');
    for(const f of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
     const found=root.locator('footer a[href$="'+f+'"]');assert.equal(await found.count(),1);
     assert.deepEqual(await (await p.request.get(await found.getAttribute('href'))).body(),assets.get(cabinet+f));
    }
    await p.reload();await expect('phase',0);await root.focus();await tap(16);await expect('phase',1);
    assert.equal(await num('unlocked'),2);await tap(2);await expect('selected',1);await tap(16);await expect('phase',2);await expect('course',1);
    await root.getByRole('button',{name:'もどる',exact:true}).click();
    assert.equal(await p.evaluate(()=>window.check.backs),1);
   }
  }
  assert.deepEqual(fail,[]);
  records.push({width,height,trial,touch,win});
  await ch?.detach();await context.close();
 }
 console.log('PASS JelliBoi Lantern Tide keyboard and touch, lifecycle, qualification, real pearls/gate, idle timeout, persisted second course and exact notices',JSON.stringify(records));
}finally{await browser.close();server.close();}
