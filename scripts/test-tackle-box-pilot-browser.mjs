import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const base='/math-rogue/',cabinet=base+'arcade/tackle-box-pilot/',directory='public/arcade/tackle-box-pilot/',out=process.env.TACKLE_PROOF;
const assets=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(async x=>[cabinet+x,await readFile(directory+x)])));
if(out)await mkdir(out,{recursive:true});
const app=resolve('src/mini-games/after-school-rush/pocket/tackle-box/TackleBoxPilot.tsx'),visual=resolve('src/mini-games/after-school-rush/pocket/tackle-box/tackleVisual.ts');
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {TackleBoxPilot} from "+JSON.stringify(app)+";",
 "import {tackleKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!tackleKanaComplete())throw new Error('Incomplete cabinet Kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={starts:0,wins:[],points:[],backs:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[palette,setPalette]=React.useState('original'),[paused,setPause]=React.useState(false);return <>",
 "<nav className='fixture'><button id='lang' onClick={()=>setLang('ENGLISH')}>lang</button><button id='palette' onClick={()=>setPalette('pocket')}>palette</button><button id='pause' onClick={()=>setPause(v=>!v)}>pause</button></nav>",
 "<TackleBoxPilot languageMode={lang} palette={palette} embedded={demo} paused={paused} seed={2026} onBack={()=>window.check.backs++} onScore={n=>window.check.points.push(n)} onPlayable={()=>window.check.starts++} onTrialEnd={demo?(won=>window.check.wins.push(won)):undefined}/></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const bundled=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false,outdir:'/tmp/tackle-standalone-fixture',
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
const storage='learning-rogue:tackle-box-moonwake:v1';
const records=[];
try{
 for(const [width,height,trial,touch,win] of [
  [1280,800,false,false,true],[390,844,true,true,true],[568,320,true,true,true],[320,568,true,true,false],[844,390,false,true,true]
 ]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const p=await context.newPage(),fail=[];
  p.on('pageerror',e=>fail.push(String(e)));
  await p.goto(address+(trial?'?trial=1':''));
  const root=p.locator('.tackle-box-pilot'),surface=root.locator('canvas');
  const phase=async n=>p.waitForFunction(n=>document.querySelector('.tackle-box-pilot')?.getAttribute('data-tk-phase')===String(n),n);
  const attr=async n=>Number(await root.getAttribute('data-tk-'+n));
  await phase(trial?1:0);
  assert.equal(await root.getAttribute('lang'),'ja');
  const moduleResponse=await p.request.get(origin+cabinet+'core.wasm');
  assert.deepEqual(await moduleResponse.body(),assets.get(cabinet+'core.wasm'));
  const report=await root.evaluate(e=>{
   const {x,y,width,height}=e.querySelector('canvas').getBoundingClientRect();
   const controls=Array.from(e.querySelectorAll('[data-tk-control]')).map(b=>{const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height,b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];});
   return {x,y,width,height,controls,docWidth:document.documentElement.scrollWidth};
  });
  assert(Math.abs(report.width/report.height-2)<.012,JSON.stringify(report));
  assert(Math.abs(report.width/2+report.x-width/2)<3,JSON.stringify(report));
  assert(report.docWidth<=width+1,JSON.stringify(report));
  for(const [x,y,w,h,hit] of report.controls)assert(w>=43.5&&h>=43.5&&hit&&x>=0&&x+w<=width+1&&y>=0&&y+h<=height+1,JSON.stringify(report));
  const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  const ch=touch?await context.newCDPSession(p):null,held=new Map();
  async function input(which,down){
   if(!touch){await p.keyboard[down?'down':'up'](key[which]);return;}
   if(down){
    const b=await root.locator('[data-tk-control="'+which+'"]').boundingBox();assert(b);
    held.set(which,{id:[1,2,4,8,16,32].indexOf(which),x:b.x+b.width/2,y:b.y+b.height/2});
   }else held.delete(which);
   const points=[...held.values()];
   await ch.send('Input.dispatchTouchEvent',{type:down?'touchStart':points.length?'touchMove':'touchEnd',touchPoints:points});
  }
  async function tap(b){await input(b,true);await p.waitForTimeout(42);await input(b,false);await p.waitForTimeout(42);}
  async function photo(stage){if(out)await p.screenshot({path:join(out,width+'x'+height+'-'+stage+'.png')});}
  await photo(trial?'trial-dock':'title');
  if(!trial){
   await tap(16);await phase(1);
  }
  await input(16,true);await phase(2);
  await input(2,true);
  await p.waitForFunction(()=>document.querySelector('.tackle-box-pilot')?.getAttribute('data-tk-depth')==='2');
  // Release D-pad then drop A, one real multi-contact aiming sequence.
  await input(2,false);await p.waitForTimeout(38);await input(16,false);
  await phase(3);await phase(4);
  assert.equal(await attr('meter'),64);
  await photo('bite');
  if(width===568){const img=await surface.evaluate(c=>c.toDataURL());console.log('TACKLE_LCD '+img);}
  if(!win){
   await phase(6);
   await root.getByText('さかなが にげた。',{exact:true}).waitFor();
   assert.deepEqual(await p.evaluate(()=>window.check.wins),[false]);
   assert.equal(await p.evaluate(()=>window.check.starts),0);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);
  }else{
   if(!trial&&width===1280){
    await p.locator('#pause').dispatchEvent('click');
    const before=await attr('meter');await p.waitForTimeout(650);assert.equal(await attr('meter'),before);
    await p.locator('#pause').dispatchEvent('click');await root.focus();
   }
   for(let i=0;i<25&&await attr('phase')===4;i++)await tap(16);
   await phase(5);assert.equal(await attr('meter'),126);
   assert.equal(await p.evaluate(()=>window.check.starts),1);
   assert.equal(await p.evaluate(()=>window.check.points.length),1);
   if(trial){
    await root.getByText('さかなが つれた！',{exact:true}).waitFor();
    assert.deepEqual(await p.evaluate(()=>window.check.wins),[true]);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);
   }else{
    const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),storage);
    assert.equal(s.unlocked,2);assert.equal(s.mask,1);assert(s.records[0]>0);
    await root.getByText(/Aで つづける、Bで ずかん。/).waitFor();
    await tap(32);await phase(7);await photo('journal');
    const kana=await surface.evaluate(x=>x.toDataURL());
    await p.locator('#lang').dispatchEvent('click');await p.locator('#palette').dispatchEvent('click');
    await p.waitForFunction(k=>document.querySelector('canvas').toDataURL()!==k,kana);
    await photo('english-pocket');
    for(const f of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
     const found=root.locator('footer a[href$="'+f+'"]');assert.equal(await found.count(),1);
     const href=await found.getAttribute('href');
     assert.deepEqual(await (await p.request.get(href)).body(),assets.get(cabinet+f));
    }
    await p.reload();await phase(0);await tap(16);await phase(1);
    assert.equal(await attr('mask'),1);assert.equal(await attr('unlocked'),2);
    await tap(2);assert.equal(await attr('water'),1);
    assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),storage),s);
    await root.getByRole('button',{name:'もどる',exact:true}).click();
    assert.equal(await p.evaluate(()=>window.check.backs),1);
   }
  }
  await photo(win?'result':'line-escape');
  assert.deepEqual(fail,[]);
  records.push({width,height,trial,touch,win});
  await context.close();
 }
 console.log('PASS actual Moonwake Pier native cabinets, held-A cast and repeated-reel input, pause, catch save and license links',JSON.stringify(records));
}finally{await browser.close();server.close();}
