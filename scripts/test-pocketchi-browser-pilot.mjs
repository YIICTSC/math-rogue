import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bytes=await readFile(process.argv[2]??'public/arcade/pocketchi-pilot/core.wasm');
const license=await readFile('public/arcade/pocketchi-pilot/COPYING.txt');
const shell=resolve('src/mini-games/arduboy/PocketDeviceFrame.tsx'),pilot=resolve('src/mini-games/after-school-rush/pocket/pocketchi/PocketchiPilot.tsx');
const art=resolve('src/mini-games/after-school-rush/pocket/pocketchi/pocketchiVisual.ts');
const root='/math-rogue/',out=process.env.POCKETCHI_PROOF,storageKey='learning-rogue:pocketchi:v1';
if(out)await mkdir(out,{recursive:true});
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {PocketDeviceFrame} from "+JSON.stringify(shell)+";",
 "import {PocketchiPilot} from "+JSON.stringify(pilot)+";",
 "import {pocketchiKanaComplete} from "+JSON.stringify(art)+";if(!pocketchiKanaComplete())throw Error('Incomplete Pocketchi kana bitmap');",
 "const trial=new URLSearchParams(location.search).has('trial');window.result={ready:0,won:[],score:[]};",
 "function Harness(){const [mode,lang]=React.useState('HIRAGANA'),[ink,palette]=React.useState('original'),[paused,pause]=React.useState(false);return <>",
  "<button className='fixture' id='ink' onClick={()=>palette(v=>v==='original'?'pocket':'original')}>Ink</button><button className='fixture' id='language' onClick={()=>lang(v=>v==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>Language</button><button className='fixture' id='pause' onClick={()=>pause(v=>!v)}>Pause</button>",
 "<PocketchiPilot languageMode={mode} palette={ink} embedded={trial} paused={paused} onPlayable={()=>window.result.ready++} onScore={v=>window.result.score.push(v)} onTrialEnd={trial?(won=>window.result.won.push(won)):undefined} renderDevice={slots=><PocketDeviceFrame {...slots}/>}/></>};",
 "createRoot(document.getElementById('root')).render(<Harness/>);",
].join('\n');
const bundle=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/pocketchi-bundle',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===root+'arcade/pocketchi-pilot/core.wasm'){res.setHeader('content-type','application/wasm');return res.end(bytes);}
 if(p===root+'arcade/pocketchi-pilot/COPYING.txt'){res.setHeader('content-type','text/plain');return res.end(license);}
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
  {width:1280,height:800,touch:false,trial:false,reload:true,heal:true},
  {width:390,height:844,touch:true,trial:false,reload:true},
  {width:568,height:320,touch:true,trial:true},
  {width:320,height:568,touch:true,trial:false},
 ]){
  const {width,height,touch,trial,reload=false,heal=false}=scenario;
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(({storageKey,heal})=>{
   let t=1000,id=0;const frames=new Map();
   window.requestAnimationFrame=f=>{frames.set(++id,f);return id};
   window.cancelAnimationFrame=i=>frames.delete(i);
   window.tickReady=()=>frames.size>0;
   window.tickPet=n=>{for(let i=0;i<n;i++){t+=1000/15+.00001;const run=[...frames.values()];frames.clear();run.forEach(f=>f(t));}};
   if(heal&&!sessionStorage.getItem('started')){localStorage.setItem(storageKey,JSON.stringify([99,1,1,2,0,0]));sessionStorage.setItem('started','1');}
  },{storageKey,heal});
  await page.goto(uri+(trial?'?trial=1':''));
  const ui=page.locator('.pocketchi-pilot'),cv=page.locator('canvas'),caseFrame=page.locator('.arduboy-console');
  const ready=()=>page.waitForFunction(()=>window.tickReady?.(),null,{polling:10,timeout:15000});
  const step=n=>page.evaluate(n=>window.tickPet(n),n);
  const read=k=>ui.getAttribute('data-pocketchi-'+k).then(Number);
  const check=(a,n)=>page.waitForFunction(([k,n])=>Number(document.querySelector('.pocketchi-pilot')?.getAttribute('data-pocketchi-'+k))===n,[a,n],{polling:10,timeout:4200});
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'null'),storageKey);
  const shot=async k=>{if(out){const clip=await ui.boundingBox();if(clip)await page.screenshot({path:join(out,k+'-'+width+'x'+height+'.png'),clip});}};
  const pixels=()=>cv.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
  await ready();await step(1);await check('phase',trial?1:0);await ui.focus();
  const g=await caseFrame.boundingBox(),s=await cv.boundingBox(),bounds=await ui.boundingBox();
  assert(g&&s&&bounds&&bounds.height<=height&&g.x>=0&&g.x+g.width<=width+.5);assert(Math.abs(s.width/s.height-2)<.01);
  if(width>height)assert(Math.abs(s.x+s.width/2-g.x-g.width/2)<=1);
  const cdp=touch?await page.context().newCDPSession(page):null;
  const ctl=k=>ui.locator('[data-pocketchi-button="'+k+'"]');
  const box=async k=>{
   const b=await ctl(k).boundingBox();assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5);return b;
  };
  for(const k of [1,2,4,8,16,32])await box(k);
  const down=async k=>{
   if(cdp){const b=await box(k);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]});}
   else await page.keyboard.down(keys[k]);
  };
  const up=async k=>{
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else await page.keyboard.up(keys[k]);
  };
  const tap=async k=>{await down(k);await step(1);await up(k);await step(1);};
  if(!trial){
   const link=page.getByRole('link',{name:'MIT',exact:true}),url=await link.getAttribute('href');
   assert.equal(url,new URL('arcade/pocketchi-pilot/COPYING.txt',uri).href);
   assert.match(await page.request.get(url).then(r=>r.text()),/Copyright \(c\) 2022 Fran J. Alvarez/);
   assert.match(await ui.locator('footer a').nth(1).getAttribute('href'),/c4053a7cf30bf1d6075ea9835e52500de0440e8c\/Pocketchi\/src\/utils\/Stats\.h$/);
   await shot('cover');await tap(32);await check('phase',1);
   if(heal){
     await check('hp',1);await tap(16);await check('phase',2);await step(26);await check('hp',2);
     await shot('feed');await step(40);await check('phase',1);
   }
  }
  await shot('home');
  if(heal){
   const kana=await pixels();await page.mouse.click(28,5);await ui.locator('xpath=self::*[@lang="en"]').waitFor();await step(1);
   assert.notDeepEqual(await pixels(),kana);
   await page.mouse.click(8,5);await step(1);assert((await pixels()).some((v,i,a)=>i%4===0&&v!==a[i+1]));await ui.focus();
  }
  await tap(32);await check('phase',3);await step(36);await check('phase',4);await shot('aim');
  if(trial){
   const pos=await read('marker');await page.mouse.click(48,5);await step(6);assert.equal(await read('marker'),pos);
   await page.mouse.click(48,5);await ui.focus();
  }
  for(let i=0;i<28;i++){
   const p=await read('marker'),m=await read('mask');if(m&(1<<p))break;
   const next=p===0?1:p===13?12:null;await step(1);if(next!=null)await check('marker',next);
   else await page.waitForFunction(p=>Number(document.querySelector('.pocketchi-pilot').dataset.pocketchiMarker)!==p,p,{polling:10,timeout:4200});
  }
  assert((await read('mask'))&(1<<(await read('marker'))));
  await tap(heal?16:32);await check('phase',5);await step(60);await check('phase',7);await check('wins',1);
  await shot('duel-win');
  if(trial){
   await step(40);
   assert.deepEqual(await page.evaluate(()=>window.result),{ready:1,won:[true],score:[1]});assert.equal(await save(),null);
  }else{
   await step(41);await check('phase',1);await check('distance',1);const last=await save();assert.deepEqual(last.slice(1),[1,2,1,1,1]);
   if(reload){
    await page.reload({waitUntil:'domcontentloaded'});await ready();await step(1);await check('phase',0);await ui.focus();
    await tap(16);await check('phase',10);await tap(32);await check('phase',0);await tap(32);
    await check('phase',1);await check('level',1);await check('wins',1);await check('distance',1);
   }
  }
  assert.deepEqual(errors,[]);await page.close();console.log('PASS real cabinet and pocket care native control',JSON.stringify(scenario));
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
