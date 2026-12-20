import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bytes=await readFile(process.argv[2]??'public/arcade/knight-move-pilot/core.wasm');
const license=await readFile('public/arcade/knight-move-pilot/COPYING.txt');
const shell=resolve('src/mini-games/arduboy/PocketDeviceFrame.tsx'),pilot=resolve('src/mini-games/after-school-rush/pocket/knight-move/KnightMovePilot.tsx');
const art=resolve('src/mini-games/after-school-rush/pocket/knight-move/knightMoveVisual.ts');
const root='/math-rogue/',out=process.env.KNIGHT_PROOF,storageKey='learning-rogue:knight-move:v1';
if(out)await mkdir(out,{recursive:true});
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {PocketDeviceFrame} from "+JSON.stringify(shell)+";",
 "import {KnightMovePilot} from "+JSON.stringify(pilot)+";",
 "import {knightKanaComplete} from "+JSON.stringify(art)+";if(!knightKanaComplete())throw Error('Incomplete Knight Move kana bitmap');",
 "const trial=new URLSearchParams(location.search).has('trial');window.result={ready:0,won:[],score:[]};",
 "function Harness(){const [mode,lang]=React.useState('HIRAGANA'),[ink,palette]=React.useState('original'),[paused,pause]=React.useState(false);return <>",
  "<button className='fixture' id='ink' onClick={()=>palette(v=>v==='original'?'pocket':'original')}>Ink</button><button className='fixture' id='language' onClick={()=>lang(v=>v==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>Language</button><button className='fixture' id='pause' onClick={()=>pause(v=>!v)}>Pause</button>",
 "<KnightMovePilot languageMode={mode} palette={ink} embedded={trial} paused={paused} onPlayable={()=>window.result.ready++} onScore={v=>window.result.score.push(v)} onTrialEnd={trial?(won=>window.result.won.push(won)):undefined} renderDevice={slots=><PocketDeviceFrame {...slots}/>}/></>};",
 "createRoot(document.getElementById('root')).render(<Harness/>);",
].join('\n');
const bundle=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/logix-bundle',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===root+'arcade/knight-move-pilot/core.wasm'){res.setHeader('content-type','application/wasm');return res.end(bytes);}
 if(p===root+'arcade/knight-move-pilot/COPYING.txt'){res.setHeader('content-type','text/plain');return res.end(license);}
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
  {width:1280,height:800,touch:false,trial:false,retry:true},
  {width:390,height:844,touch:true,trial:false},
  {width:568,height:320,touch:true,trial:true},
  {width:320,height:568,touch:true,trial:true,fall:true},
 ]){
  const {width,height,touch,trial,retry=false,fall=false}=scenario;
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
   let t=1000,id=0;const frames=new Map();
   window.requestAnimationFrame=f=>{frames.set(++id,f);return id};
   window.cancelAnimationFrame=i=>frames.delete(i);
   window.tickReady=()=>frames.size>0;
   window.tickKnight=n=>{for(let i=0;i<n;i++){t+=1000/60+.00001;const run=[...frames.values()];frames.clear();run.forEach(f=>f(t));}};
  });
  await page.goto(uri+(trial?'?trial=1':''));
  const ui=page.locator('.knight-move-pilot'),cv=page.locator('canvas'),caseFrame=page.locator('.arduboy-console');
  const ready=()=>page.waitForFunction(()=>window.tickReady?.(),null,{polling:10,timeout:15000});
  const step=n=>page.evaluate(n=>window.tickKnight(n),n);
  const read=k=>ui.getAttribute('data-knight-'+k).then(Number);
  const check=(a,n)=>page.waitForFunction(([k,n])=>Number(document.querySelector('.knight-move-pilot')?.getAttribute('data-knight-'+k))===n,[a,n],{polling:10,timeout:4200});
  const save=()=>page.evaluate(k=>localStorage.getItem(k),storageKey);
  const shot=async k=>{if(out){const clip=await ui.boundingBox();if(clip)await page.screenshot({path:join(out,k+'-'+width+'x'+height+'.png'),clip});}};
  const pixels=()=>cv.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
  await ready();await step(1);await check('phase',trial?2:0);await ui.focus();
  const g=await caseFrame.boundingBox(),s=await cv.boundingBox(),bounds=await ui.boundingBox();
  assert(g&&s&&bounds&&bounds.height<=height&&g.x>=0&&g.x+g.width<=width+.5);assert(Math.abs(s.width/s.height-2)<.01);
  if(width>height)assert(Math.abs(s.x+s.width/2-g.x-g.width/2)<=1);
  const cdp=touch?await page.context().newCDPSession(page):null;
  const box=async k=>{
   const b=await ui.locator('[data-knight-button="'+k+'"]').boundingBox();assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5);return b;
  };
  for(const k of [1,2,4,8,16,32])await box(k);
  const down=async k=>{
   if(cdp){const b=await box(k);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:k,x:b.x+b.width/2,y:b.y+b.height/2}]});}
   else await page.keyboard.down(keys[k]);
  };
  const up=async k=>{
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else await page.keyboard.up(keys[k]);
  };
  const tap=async k=>{await down(k);await step(1);await up(k);await step(1);};
  if(!trial){
   const link=page.getByRole('link',{name:'MIT',exact:true}),url=await link.getAttribute('href');
   assert.equal(url,new URL('arcade/knight-move-pilot/COPYING.txt',uri).href);
   assert.match(await page.request.get(url).then(r=>r.text()),/Copyright \(c\) 2016-2026 OBONO/);
   assert.match(await ui.locator('footer a').nth(1).getAttribute('href'),/d4b1f041789dcd1d71907654e4025d613b4ab420\/knightmove\/game\.cpp$/);
   await shot('cover');await tap(32);await check('phase',1);await tap(16);await check('phase',2);
  }
  await shot('ready');await step(122);await check('phase',3);
  if(retry){
   const jp=await pixels();await page.mouse.click(28,5);await ui.locator('xpath=self::*[@lang="en"]').waitFor();await step(1);assert.notDeepEqual(await pixels(),jp);
   await page.mouse.click(8,5);await step(1);assert((await pixels()).some((v,i,a)=>i%4===0&&v!==a[i+1]));await ui.focus();
   await tap(16);await check('phase',6);await step(500);await check('moves',0);await shot('pause');await tap(32);await check('phase',3);
  }
  if(trial){
   await page.mouse.click(48,5);await step(500);await check('moves',0);
   await page.mouse.click(48,5);await ui.focus();
  }
  const first=async()=>{
   await check('tx',3);await check('ty',2);await tap(32);await check('fast',1);
   await step(3);await shot('jump');
   await step(10);await check('moves',1);await check('beacons',1);await check('x',3);await check('y',2);
   await step(9);await check('wait',0);
  };
  await first();await tap(2);await check('tx',2);await check('ty',0);
  if(retry||fall){
   await tap(2);await check('tx',4);await check('ty',0);
   await tap(32);await step(16);await check('phase',4);await check('outcome',-1);await step(65);await check('phase',5);
   await shot('hole-fall');assert.equal(await save(),null);
   if(fall){assert.deepEqual(await page.evaluate(()=>window.result),{ready:1,won:[false],score:[]});await step(30);assert.deepEqual(await page.evaluate(()=>window.result),{ready:1,won:[false],score:[]});}
   else{await tap(32);await check('phase',2);await step(125);await check('phase',3);await first();await tap(2);await check('tx',2);}
  }
  if(!fall){
   await tap(32);await step(16);await check('phase',5);await check('outcome',1);await check('beacons',2);await shot('clear');
   if(trial){await step(60);assert.deepEqual(await page.evaluate(()=>window.result),{ready:1,won:[true],score:[2]});assert.equal(await save(),null);}
   else{
     assert.equal(await save(),'2');await check('unlocked',2);
     if(retry){await page.reload({waitUntil:'domcontentloaded'});await ready();await step(1);await check('phase',0);await ui.focus();await tap(32);await check('phase',1);await tap(2);await check('stage',1);await tap(16);await check('phase',2);}
     else {await tap(16);await check('stage',1);await check('phase',2);}
   }
  }
  assert.deepEqual(errors,[]);await page.close();console.log('PASS actual native Knight Move in cabinet',JSON.stringify(scenario));
 }
} finally {await browser.close();await new Promise(r=>server.close(r));}
