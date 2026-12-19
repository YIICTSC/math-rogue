import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const bytes=await readFile(process.argv[2]??'public/arcade/joinery-pilot/core.wasm');
const license=await readFile('public/arcade/joinery-pilot/COPYING.txt');
const shell=resolve('src/mini-games/arduboy/PocketDeviceFrame.tsx');
const game=resolve('src/mini-games/after-school-rush/pocket/joinery/JoineryPilot.tsx');
const kana=resolve('src/mini-games/after-school-rush/pocket/joinery/joineryVisual.ts');
const prefix='/math-rogue/',out=process.env.JOINERY_PROOF;
if(out)await mkdir(out,{recursive:true});
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {PocketDeviceFrame} from "+JSON.stringify(shell)+";",
 "import {JoineryPilot} from "+JSON.stringify(game)+";",
 "import {joinKanaComplete} from "+JSON.stringify(kana)+";if(!joinKanaComplete())throw new Error('Incomplete Joinery LCD kana');",
 "const options=new URLSearchParams(location.search),trial=options.has('trial');window.scene={ready:0,wins:[],score:[]};",
 "function Pilot(){const [language,setLanguage]=React.useState(options.has('en')?'ENGLISH':'HIRAGANA'),[palette,setPalette]=React.useState('original');return <>",
 "<button id='tint' onClick={()=>setPalette(x=>x==='original'?'pocket':'original')}>Tint</button><button id='lang' onClick={()=>setLanguage(x=>x==='ENGLISH'?'HIRAGANA':'ENGLISH')}>Language</button>",
 "<JoineryPilot embedded={trial} languageMode={language} palette={palette} onPlayable={()=>window.scene.ready++} onScore={score=>window.scene.score.push(score)} onTrialEnd={trial?(won=>window.scene.wins.push(won)):undefined} renderDevice={slots=><PocketDeviceFrame {...slots}/>}/></>};",
 "createRoot(document.querySelector('#root')).render(<Pilot/>);",
].join('\n');
const bundle=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/joinery-fixture-bundle',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)}});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===prefix+'arcade/joinery-pilot/core.wasm'){res.setHeader('Content-Type','application/wasm');return res.end(bytes);}
 if(p===prefix+'arcade/joinery-pilot/COPYING.txt'){res.setHeader('Content-Type','text/plain');return res.end(license);}
 if(p===prefix+'game.js'){res.setHeader('Content-Type','text/javascript');return res.end(js);}
 if(p===prefix+'game.css'){res.setHeader('Content-Type','text/css');return res.end(css);}
 if(p!==prefix){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type','text/html');
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#111;font-family:sans-serif}#tint,#lang{position:absolute;left:0;top:0;z-index:99;width:16px;height:16px;opacity:.01}#lang{left:22px}</style><link rel="stylesheet" href="'+prefix+'game.css"><div id="root"></div><script defer src="'+prefix+'game.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const url='http://127.0.0.1:'+server.address().port+prefix;
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
try{
 for(const [width,height,touch,trial] of [[1280,800,false,false],[390,844,true,false],[568,320,true,true],[320,568,true,false]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   // Deterministic device time, with actual browser key or real CDP multiple touch events below.
   await page.addInitScript(()=>{
     let time=1000,id=0;const queue=new Map();
     window.requestAnimationFrame=f=>{queue.set(++id,f);return id};
     window.cancelAnimationFrame=i=>queue.delete(i);window.joinClockReady=()=>queue.size>0;
     window.joinClock=n=>{for(let i=0;i<n;i++){time+=1000/60+.00001;const next=[...queue.values()];queue.clear();for(const f of next)f(time);}};
   });
   const go=()=>page.goto(url+(trial?'?trial=1':touch?'':'?en=1'),{waitUntil:'domcontentloaded'});
   const ui=page.locator('.joinery-pilot'),canvas=page.locator('canvas');
   const ready=()=>page.waitForFunction(()=>window.joinClockReady?.(),null,{polling:10});
   const step=n=>page.evaluate(n=>window.joinClock(n),n);
   const stat=n=>ui.getAttribute('data-joinery-'+n).then(Number);
   const check=(name,n)=>page.waitForFunction(([name,n])=>Number(document.querySelector('.joinery-pilot')?.getAttribute('data-joinery-'+name))===n,[name,n],{polling:10,timeout:4000});
   const shot=async name=>{if(out){const b=await ui.boundingBox();if(b)await page.screenshot({path:join(out,name+'-'+width+'x'+height+'.png'),clip:b});}};
   await go();await ready();await step(1);await check('phase',trial?2:0);
   await ui.focus();
   const b=await ui.boundingBox(),lcd=await canvas.boundingBox(),device=await page.locator('.arduboy-console').boundingBox();
   assert(b&&lcd&&device&&b.y>=0&&b.y+b.height<=height+.5&&device.x>=0&&device.x+device.width<=width+.5);
   assert(Math.abs(lcd.width/lcd.height-2)<.01);
   if(width>height)assert(Math.abs(lcd.x+lcd.width/2-device.x-device.width/2)<=1);
   for(const m of [1,2,4,8,16,32]){
     const box=await ui.locator('[data-joinery-control="'+m+'"]').boundingBox();
     assert(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.y>=0&&box.x+box.width<=width+.5&&box.y+box.height<=height+.5);
   }
   if(!trial){
     const lic=await page.getByRole('link',{name:'MIT',exact:true}).getAttribute('href');
     assert.equal(lic,new URL('arcade/joinery-pilot/COPYING.txt',url).href);
     assert.match(await page.request.get(lic).then(r=>r.text()),/Copyright \(c\) 2016-2026 OBONO/);
     const pinned=await ui.locator('footer a').nth(1).getAttribute('href');
     assert.equal(pinned,'https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/chiemagari/puzzle.cpp');
   }
   const cdp=touch?await page.context().newCDPSession(page):null;
   const tap=async (mask)=>{
    const ids=[16,1,2,4,8,32].filter(k=>mask&k);
    if(cdp){
      const points=[];
      for(const k of ids){
        const box=await ui.locator('[data-joinery-control="'+k+'"]').boundingBox();
        points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:k});
      }
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    }else for(const k of ids)await page.keyboard.down(keys[k]);
    await step(1);
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else for(const k of ids)await page.keyboard.up(keys[k]);
    await step(1);
   };
   await shot('entry');
   if(!trial){
     if(touch){await tap(32);await check('phase',2);}
     else {await tap(16);await check('phase',1);await tap(16);await check('phase',2);}
   }
   const rendered=()=>canvas.evaluate(el=>Array.from(el.getContext('2d').getImageData(0,0,128,64).data));
   const initial=await rendered();
   const seek=async (x,y)=>{
     for(let i=0;i<20;i++){
       const before=await stat('x');if(before===x)break;
       const d=before<x?1:-1;await tap(d>0?2:1);await check('x',before+d);
     }
     for(let i=0;i<12;i++){
       const before=await stat('y');if(before===y)break;
       const d=before<y?1:-1;await tap(d>0?8:4);await check('y',before+d);
     }
     assert.deepEqual([await stat('x'),await stat('y')],[x,y]);
   };
   await tap(32);await check('holding',3);
   await tap(16|2);await check('moves',1);await check('x',2);
   assert.notDeepEqual(await rendered(),initial);
   await shot('turn-with-real-chord');
   const rotated=await rendered();await tap(16|8);await check('moves',2);await check('y',2);
   assert.notDeepEqual(await rendered(),rotated,'holding A with real Down reflects the same piece');
   await shot('flip-with-real-chord');await tap(16|8);await check('moves',3);assert.deepEqual(await rendered(),rotated);
   await seek(8,3);await tap(32);await check('phase',2);
   await seek(14,2);await tap(32);await check('holding',4);
   await tap(16|2);await tap(16|2);
   await seek(6,4);await tap(32);await check('phase',5);await check('filled',10);
   if(trial){
     await tap(16);await tap(32);await step(80);await check('phase',5);
     const own=await page.evaluate(()=>({callbacks:window.scene,record:localStorage.getItem('learning-rogue:pocket-joinery:v1')}));
     assert.deepEqual(own.callbacks,{ready:1,wins:[true],score:[10]});assert.equal(own.record,null);
   }else{
     const before=await rendered();
     await page.mouse.click(27,7);await step(1);assert.notDeepEqual(await rendered(),before);
     await page.mouse.click(27,7);await step(1);assert.deepEqual(await rendered(),before);
     await page.mouse.click(8,7);await step(1);assert((await rendered()).some((x,i,a)=>i%4===0&&x!==a[i+1]));
     await ui.focus();await tap(16);await check('stage',2);await check('unlocked',2);
     await page.reload({waitUntil:'domcontentloaded'});await ready();await step(1);await check('unlocked',2);await ui.focus();
     await tap(16);await tap(2);await tap(16);await check('stage',2);await check('phase',2);
   }
   await shot('cleared-or-resumed');assert.deepEqual(errors,[]);
   console.log('PASS actual Joinery cabinet move and A/D-pad chord',JSON.stringify({width,height,touch,trial,complete:true}));
   await page.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
