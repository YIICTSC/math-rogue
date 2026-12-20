import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const base='/math-rogue/',cabinet=base+'arcade/octet-night-pilot/',directory='public/arcade/octet-night-pilot/',out=process.env.OCTET_PROOF;
const assets=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(async x=>[cabinet+x,await readFile(directory+x)])));
if(out)await mkdir(out,{recursive:true});
const app=resolve('src/mini-games/after-school-rush/pocket/octet-night/OctetNightPilot.tsx'),visual=resolve('src/mini-games/after-school-rush/pocket/octet-night/octetVisual.ts');
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {OctetNightPilot} from "+JSON.stringify(app)+";",
 "import {octetKanaComplete} from "+JSON.stringify(visual)+";",
 "if(!octetKanaComplete())throw new Error('Incomplete cabinet Kana');",
 "const demo=new URLSearchParams(location.search).has('trial');window.check={starts:0,wins:[],points:[],backs:0};",
 "function App(){const [lang,setLang]=React.useState('HIRAGANA'),[palette,setPalette]=React.useState('original'),[paused,setPause]=React.useState(false);return <>",
 "<nav className='fixture'><button id='lang' onClick={()=>setLang('ENGLISH')}>lang</button><button id='palette' onClick={()=>setPalette('pocket')}>palette</button><button id='pause' onClick={()=>setPause(v=>!v)}>pause</button></nav>",
 "<OctetNightPilot languageMode={lang} palette={palette} embedded={demo} paused={paused} onBack={()=>window.check.backs++} onScore={n=>window.check.points.push(n)} onPlayable={()=>window.check.starts++} onTrialEnd={demo?(won=>window.check.wins.push(won)):undefined}/></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const bundled=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false,outdir:'/tmp/octet-standalone-fixture',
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
const storage='learning-rogue:octet-night-evening-wind:v1';
const records=[];
try{
 for(const [width,height,trial,touch,win] of [
  [1280,800,false,false,true],[390,844,true,true,true],[568,320,true,true,true],[320,568,true,true,false],[844,390,false,true,true]
 ]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const p=await context.newPage(),fail=[];
  p.on('pageerror',e=>fail.push(String(e)));
  await p.goto(address+(trial?'?trial=1':''));
  const root=p.locator('.octet-night-pilot'),surface=root.locator('canvas');
  const attr=async n=>Number(await root.getAttribute('data-oc-'+n));
  const awaitAttr=async (k,v)=>p.waitForFunction(([key,val])=>document.querySelector('.octet-night-pilot')?.getAttribute('data-oc-'+key)===String(val),[k,v]);
  const phase=async n=>awaitAttr('phase',n);
  const growth=idx=>p.waitForFunction(i=>document.querySelector('.octet-night-pilot')?.getAttribute('data-oc-beds')?.[i]==='5',idx);
  await phase(trial?2:0);
  assert.equal(await root.getAttribute('lang'),'ja');
  const moduleResponse=await p.request.get(origin+cabinet+'core.wasm');
  assert.deepEqual(await moduleResponse.body(),assets.get(cabinet+'core.wasm'));
  const report=await root.evaluate(e=>{
   const {x,y,width,height}=e.querySelector('canvas').getBoundingClientRect();
   const controls=Array.from(e.querySelectorAll('[data-oc-control]')).map(b=>{const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height,b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];});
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
    const b=await root.locator('[data-oc-control="'+which+'"]').boundingBox();assert(b);
    held.set(which,{id:[1,2,4,8,16,32].indexOf(which),x:b.x+b.width/2,y:b.y+b.height/2});
   }else held.delete(which);
   const points=[...held.values()];
   await ch.send('Input.dispatchTouchEvent',{type:down?'touchStart':points.length?'touchMove':'touchEnd',touchPoints:points});
  }
  async function tap(b){await input(b,true);await p.waitForTimeout(42);await input(b,false);await p.waitForTimeout(42);}
  async function photo(stage){if(out)await p.screenshot({path:join(out,width+'x'+height+'-'+stage+'.png')});}

  await photo(trial?'trial':'title');
  if(!trial){await tap(16);await phase(1);await tap(16);await phase(2);}
  assert.equal(await attr('x'),1);
  assert.equal(await attr('y'),1);
  // Browse and activation on ordinary path cannot count as gardening.
  await tap(32);
  assert.equal(await root.getAttribute('data-oc-qualified'),null);
  if(!win){
   await phase(6);
   assert.deepEqual(await p.evaluate(()=>window.check.wins),[false]);
   assert.equal(await p.evaluate(()=>window.check.starts),0);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);
  }else{
   await tap(2);await awaitAttr('x',2);await tap(32);
   assert.equal(await p.evaluate(()=>window.check.starts),1);
   await awaitAttr('seeds',3);assert.notEqual((await root.getAttribute('data-oc-beds'))[10],'0');
   if(!trial&&width===1280){
    await tap(16);await phase(3);
    const material=await root.getAttribute('data-oc-beds'),segment=await attr('segment');await p.waitForTimeout(410);
    assert.equal(await root.getAttribute('data-oc-beds'),material);assert.equal(await attr('segment'),segment);
    await tap(16);await phase(2);
   }
   const right=async (n)=>{for(let i=0;i<n;i++)await tap(2);};
   const left=async (n)=>{for(let i=0;i<n;i++)await tap(1);};
   await right(3);await awaitAttr('x',5);await tap(32);await awaitAttr('seeds',2);
   await photo('growing');
   if(width===568){const img=await surface.evaluate(c=>c.toDataURL());console.log('OCTET_LCD '+img);}
   await left(3);await awaitAttr('x',2);await growth(10);await tap(32);await awaitAttr('sun',1);
   await right(3);await awaitAttr('x',5);await growth(13);await tap(32);await awaitAttr('moon',1);
   await tap(2);await awaitAttr('x',6);await tap(32);await phase(4);
   assert.equal(await attr('delivered'),2);assert.equal(await attr('species'),3);
   assert.equal(await surface.evaluate(canvas=>{
    const {data}=canvas.getContext('2d').getImageData(24,36,78,8);
    return data.some((c,i)=>c!==data[i%4]);
   }),!trial,'the full clear LCD keeps A/B prompts; the auto-advancing Rush result does not');
   assert.equal(await p.evaluate(()=>window.check.points.length),1);
   if(trial){
    assert.deepEqual(await p.evaluate(()=>window.check.wins),[true]);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),null);
   }else{
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),'2');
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
    assert.equal(await attr('unlocked'),2);await tap(2);await awaitAttr('selected',1);
    await tap(16);await phase(2);await awaitAttr('stage',1);
    await root.getByRole('button',{name:'もどる',exact:true}).click();
    assert.equal(await p.evaluate(()=>window.check.backs),1);
   }
  }
  await photo(win?'complete':'timeout');assert.deepEqual(fail,[]);
  records.push({width,height,trial,touch,win});
  await context.close();
 }
 console.log('PASS actual Evening Wind native cabinets, real planting, both crop phases, delivery, pause, reload and license links',JSON.stringify(records));
}finally{await browser.close();server.close();}
