import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bytes=await readFile(process.argv[2]??'public/arcade/logix-pilot/core.wasm');
const license=await readFile('public/arcade/logix-pilot/COPYING.txt');
const shell=resolve('src/mini-games/arduboy/PocketDeviceFrame.tsx'),pilot=resolve('src/mini-games/after-school-rush/pocket/logix/LogixPilot.tsx');
const art=resolve('src/mini-games/after-school-rush/pocket/logix/logixVisual.ts');
const root='/math-rogue/',out=process.env.LOGIX_PROOF,storageKey='learning-rogue:logix:v1';
if(out)await mkdir(out,{recursive:true});
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {PocketDeviceFrame} from "+JSON.stringify(shell)+";",
 "import {LogixPilot} from "+JSON.stringify(pilot)+";",
 "import {logixKanaComplete} from "+JSON.stringify(art)+";if(!logixKanaComplete())throw Error('Incomplete Logix kana bitmap');",
 "const trial=new URLSearchParams(location.search).has('trial');window.result={ready:0,won:[],score:[]};",
 "function Harness(){const [mode,lang]=React.useState('HIRAGANA'),[ink,palette]=React.useState('original'),[paused,pause]=React.useState(false);return <>",
  "<button className='fixture' id='ink' onClick={()=>palette(v=>v==='original'?'pocket':'original')}>Ink</button><button className='fixture' id='language' onClick={()=>lang(v=>v==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>Language</button><button className='fixture' id='pause' onClick={()=>pause(v=>!v)}>Pause</button>",
 "<LogixPilot languageMode={mode} palette={ink} embedded={trial} paused={paused} onPlayable={()=>window.result.ready++} onScore={v=>window.result.score.push(v)} onTrialEnd={trial?(won=>window.result.won.push(won)):undefined} renderDevice={slots=><PocketDeviceFrame {...slots}/>}/></>};",
 "createRoot(document.getElementById('root')).render(<Harness/>);",
].join('\n');
const bundle=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/logix-bundle',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===root+'arcade/logix-pilot/core.wasm'){res.setHeader('content-type','application/wasm');return res.end(bytes);}
 if(p===root+'arcade/logix-pilot/COPYING.txt'){res.setHeader('content-type','text/plain');return res.end(license);}
 if(p===root+'game.js'){res.setHeader('content-type','application/javascript');return res.end(js);}
 if(p===root+'game.css'){res.setHeader('content-type','text/css');return res.end(css);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#142225;font-family:sans-serif}.fixture{position:absolute;left:6px;top:2px;width:15px;height:15px;opacity:.01;z-index:90}.fixture:nth-child(2){left:26px}.fixture:nth-child(3){left:46px}</style><link rel="stylesheet" href="'+root+'game.css"><div id="root"></div><script defer src="'+root+'game.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const uri='http://127.0.0.1:'+server.address().port+root,keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
try{
 for(const scenario of [
  {width:1280,height:800,touch:false,trial:false,wrong:true},
  {width:390,height:844,touch:true,trial:false,wrong:true},
  {width:568,height:320,touch:true,trial:true},
  {width:320,height:568,touch:true,trial:false},
 ]){
  const {width,height,touch,trial,wrong=false}=scenario;
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
   let t=1000,id=0;const frames=new Map();
   window.requestAnimationFrame=f=>{frames.set(++id,f);return id};window.cancelAnimationFrame=i=>frames.delete(i);
   window.tickReady=()=>frames.size>0;
   window.tickLogix=n=>{for(let i=0;i<n;i++){t+=1000/60+.00001;const run=[...frames.values()];frames.clear();run.forEach(f=>f(t));}};
  });
  await page.goto(uri+(trial?'?trial=1':''));
  const ui=page.locator('.logix-pilot'),cv=page.locator('canvas'),caseFrame=page.locator('.arduboy-console');
  const ready=()=>page.waitForFunction(()=>window.tickReady?.(),null,{polling:10,timeout:15000});
  const step=n=>page.evaluate(n=>window.tickLogix(n),n);
  const read=k=>ui.getAttribute('data-logix-'+k).then(Number);
  const check=(a,n)=>page.waitForFunction(([k,n])=>Number(document.querySelector('.logix-pilot')?.getAttribute('data-logix-'+k))===n,[a,n],{polling:10,timeout:4200});
  const save=()=>page.evaluate(key=>localStorage.getItem(key),storageKey);
  const shot=async k=>{if(out){const clip=await ui.boundingBox();if(clip)await page.screenshot({path:join(out,k+'-'+width+'x'+height+'.png'),clip});}};
  const pixels=()=>cv.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
  await ready();await step(1);await check('phase',trial?2:0);await ui.focus();
  const g=await caseFrame.boundingBox(),s=await cv.boundingBox(),bounds=await ui.boundingBox();
  assert(g&&s&&bounds&&bounds.height<=height&&g.x>=0&&g.x+g.width<=width+.5);assert(Math.abs(s.width/s.height-2)<.01);
  if(width>height)assert(Math.abs(s.x+s.width/2-g.x-g.width/2)<=1);
  const cdp=touch?await page.context().newCDPSession(page):null;
  const box=async k=>{
   const b=await ui.locator('[data-logix-button="'+k+'"]').boundingBox();assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5);return b;
  };
  for(const k of [1,2,4,8,16,32])await box(k);
  const args=async masks=>{
   const ps=[];for(const k of masks){const b=await box(k);ps.push({id:k,x:b.x+b.width/2,y:b.y+b.height/2});}return ps;
  };
  const down=async k=>{
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await args([k])});
   else await page.keyboard.down(keys[k]);
  };
  const up=async k=>{
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else await page.keyboard.up(keys[k]);
  };
  const tap=async k=>{await down(k);await step(1);await up(k);await step(1);};
  if(!trial){
   const link=page.getByRole('link',{name:'BSD-3-Clause',exact:true}),url=await link.getAttribute('href');
   assert.equal(url,new URL('arcade/logix-pilot/COPYING.txt',uri).href);
   assert.match(await page.request.get(url).then(r=>r.text()),/Copyright \(c\) 2018, Filmote/);
   assert.match(await ui.locator('footer a').nth(1).getAttribute('href'),/e1186dd2dc99e9c7699024312d62f0338cc88e74\/src\/utils\/Utils\.h$/);
   await shot('cover');await tap(16);await check('phase',1);await tap(16);await check('phase',2);
  }
  const menu=async ()=>{
   while((await read('cursor'))!==12){
    const before=await read('cursor');await tap(2);
    await check('cursor',before>=9?12:before+3);
   }
   await tap(16);await check('phase',3);
  };
  if(wrong){
   const jp=await pixels();await page.mouse.click(28,5);await ui.locator('xpath=self::*[@lang="en"]').waitFor();await step(1);
   assert.notDeepEqual(await pixels(),jp);
   await page.mouse.click(8,5);await step(1);assert((await pixels()).some((v,i,a)=>i%4===0&&v!==a[i+1]));await ui.focus();
   await menu();await tap(16);await check('phase',4);await check('complete',0);await check('matched',3);
   assert.equal(await save(),null);
   await shot('first-fail');await tap(32);await check('phase',2);
   await tap(1);await check('cursor',9);await tap(1);await check('cursor',6);await tap(1);await check('cursor',3);await tap(8);await check('cursor',4);
  }else if(trial){
   await page.mouse.click(48,5);await step(2);assert.equal(await read('cursor'),4);
   await page.mouse.click(48,5);await ui.focus();
  }
  await check('cursor',4);await check('wired',0);
  await down(16);await step(1);
  if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await args([16,1])});
  else await page.keyboard.down(keys[1]);
  await step(1);await check('pending',1);await shot('wiring-in-hand');
  await up(16);if(!cdp)await up(1);await step(1);await check('wired',1);await shot('circuit');
  await menu();await tap(16);await check('phase',4);await check('complete',1);await check('matched',4);
  assert.equal(await cv.evaluate(canvas=>{
   const {data}=canvas.getContext('2d').getImageData(93,1,34,7);
   return data.some((c,i)=>c!==data[i%4]);
  }),!trial,'only the full clear LCD offers its working A Next control');
  const rowsSeparated=await cv.evaluate(c=>[22,28,34].every(y=>Array.from(c.getContext('2d').getImageData(3,y,16,1).data).every((v,i)=>i%4!==0||v<150)));
  assert(rowsSeparated,'A quiet scanline separates the visible truth-table rows on the physical LCD.');
  await shot('truth-table-pass');
  if(trial){
   await step(45);assert.deepEqual(await page.evaluate(()=>window.result),{ready:1,won:[true],score:[4]});assert.equal(await save(),null);
  }else{
   await check('unlocked',2);assert.equal(await save(),'2');
   if(wrong){
    // Reviewing the target after a successful test must not falsely advance the level.
    await tap(32);await check('phase',2);await menu();await tap(8);await check('menu',1);await tap(16);await check('phase',4);
    await check('complete',0);await tap(16);await check('phase',2);await check('stage',0);
    await page.reload({waitUntil:'domcontentloaded'});await ready();await step(1);await check('phase',0);
    await ui.focus();await tap(16);await check('phase',1);await tap(2);await check('stage',1);
    await tap(16);await check('phase',2);await check('stage',1);
   }else{await tap(16);await check('stage',1);}
  }
  assert.deepEqual(errors,[]);await page.close();console.log('PASS actual wired Logix trial and cabinet',JSON.stringify(scenario));
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
