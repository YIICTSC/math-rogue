import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const bytes=await readFile(process.argv[2]??'public/arcade/cloudgarden-pilot/core.wasm');
const shell=resolve('src/mini-games/arduboy/PocketDeviceFrame.tsx');
const checkKana=resolve('src/mini-games/after-school-rush/pocket/cloudgarden/cloudgardenVisual.ts');
const game=resolve('src/mini-games/after-school-rush/pocket/cloudgarden/CloudGardenPilot.tsx');
const root='/math-rogue/', out=process.env.CLOUDGARDEN_PROOF;
if(out)await mkdir(out,{recursive:true});
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {PocketDeviceFrame} from "+JSON.stringify(shell)+";",
 "import {CloudGardenPilot} from "+JSON.stringify(game)+";",
 "import {cloudKanaComplete} from "+JSON.stringify(checkKana)+";if(!cloudKanaComplete())throw new Error('Cloudgarden LCD kana incomplete');",
 "function Pilot(){const [palette,set]=React.useState('original'),[locale,lang]=React.useState(new URLSearchParams(location.search).has('en')?'ENGLISH':'HIRAGANA');",
 "return <><button id='tint' onClick={()=>set(v=>v==='pocket'?'original':'pocket')}>Tint</button><button id='locale' onClick={()=>lang(v=>v==='ENGLISH'?'HIRAGANA':'ENGLISH')}>Locale</button>",
 "<CloudGardenPilot languageMode={locale} palette={palette} renderDevice={slots=><PocketDeviceFrame {...slots}/>}/></>};",
 "createRoot(document.querySelector('#root')).render(<Pilot/>);",
].join('\n');
const bundle=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,
 jsx:'automatic',outdir:'/tmp/cloudgarden-case-bundle',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===root+'arcade/cloudgarden-pilot/core.wasm'){res.setHeader('Content-Type','application/wasm');return res.end(bytes);}
 if(p===root+'game.js'){res.setHeader('Content-Type','text/javascript');return res.end(js);}
 if(p===root+'game.css'){res.setHeader('Content-Type','text/css');return res.end(css);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type','text/html');
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#111;font-family:sans-serif}#tint,#locale{position:absolute;left:0;top:0;z-index:99;width:16px;height:16px;opacity:.01}#locale{left:22px}</style><link rel="stylesheet" href="'+root+'game.css"><div id="root"></div><script defer src="'+root+'game.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const url='http://127.0.0.1:'+server.address().port+root;
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const route=frame=>([1,3,5,875,1325,1760,2140,2585,3005].includes(frame)?32:0)|
 ([90,335,885,1335,1770,2150,2595,3015].some(t=>frame>=t&&frame<t+(t===90?2:20))?2:0)|
 ([820,1270,1705,2085,2530,2950].some(t=>frame>=t&&frame<t+20)?1:0);
try{
 for(const [width,height,touch,full] of [[1280,800,false,true],[390,844,true,false],[568,320,true,false],[320,568,true,false]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   // Physical DOM keyboard/touch events, deterministic native clock; no WASM player-state mocks.
   await page.addInitScript(()=>{
     let clock=1000,seq=0;const callbacks=new Map();
     window.requestAnimationFrame=cb=>{callbacks.set(++seq,cb);return seq};
     window.cancelAnimationFrame=id=>callbacks.delete(id);
     window.cloudClockReady=()=>callbacks.size>0;
     window.cloudAdvance=n=>{
       for(let i=0;i<n;i++){
        clock+=1000/60+.00001;const batch=[...callbacks.values()];callbacks.clear();
        for(const f of batch)f(clock);
       }
     };
   });
   await page.goto(url+(full?'?en=1':''),{waitUntil:'domcontentloaded'});
   const ui=page.locator('.cloudgarden-pilot'),lcd=page.locator('canvas'),housing=page.locator('.arduboy-console');
   await page.waitForFunction(()=>window.cloudClockReady(),null,{polling:10});
   const step=n=>page.evaluate(n=>window.cloudAdvance(n),n);
   await step(1);await page.locator('[data-cloudgarden-phase="0"]').waitFor();
   const read=async(name)=>Number(await ui.getAttribute('data-cloudgarden-'+name));
   const check=async(name,n)=>{
     await page.waitForFunction(([name,n])=>Number(document.querySelector('.cloudgarden-pilot')?.getAttribute('data-cloudgarden-'+name))===n,[name,n],{polling:10,timeout:3500});
   };
   const shot=async suffix=>{if(!out)return;const clip=await ui.boundingBox();if(clip)await page.screenshot({path:join(out,suffix+'-'+width+'x'+height+'.png'),clip});};
   const testBounds=async()=>{
     const b=await ui.boundingBox(),h=await housing.boundingBox(),s=await lcd.boundingBox();
     assert(b&&h&&s&&b.y>=0&&b.y+b.height<=height+.5&&h.x>=0&&h.x+h.width<=width+.5);
     assert(Math.abs(s.width/s.height-2)<.02);
     if(width>height)assert(Math.abs(s.x+s.width/2-h.x-h.width/2)<=1);
     for(const m of [1,2,4,8,16,32]){
       const a=await ui.locator('[data-cloudgarden-control="'+m+'"]').boundingBox();
       assert(a&&a.width>=44&&a.height>=44&&a.x>=0&&a.y>=0&&a.x+a.width<=width+.5&&a.y+a.height<=height+.5);
     }
   };
   await testBounds();await shot('title');
   let cdp,active=false,touchMask=0,held=0;
   if(touch)cdp=await page.context().newCDPSession(page);
   const down=async m=>{
     if(!touch){await page.keyboard.down(keys[m]);return;}
     assert(!active);
     const b=await ui.locator('[data-cloudgarden-control="'+m+'"]').boundingBox();
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
     active=true;touchMask=m;
   };
   const up=async m=>{
     if(!touch){await page.keyboard.up(keys[m]);return;}
     assert(active&&touchMask===m);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     active=false;
   };
   const set=async mask=>{
     for(const m of [1,2,4,8,16,32])if((held&m)&&!(mask&m))await up(m);
     for(const m of [1,2,4,8,16,32])if(!(held&m)&&(mask&m))await down(m);
     held=mask;
   };
   await ui.focus();
   await set(16);await step(1);await check('phase',1);
   await set(1);await step(3);await set(0);await step(117);await check('phase',2);await check('x',59);
   const live=()=>lcd.evaluate(el=>Array.from(el.getContext('2d').getImageData(0,0,128,64).data));
   const before=await live();
   const frames=full?3410:325;
   for(let i=1;i<=frames;){
     const next=route(i);let end=i+1;
     while(end<=frames&&route(end)===next&&end!==324&&end!==3409)end++;
     await set(next);await step(end-i);i=end;
     if(i===324)await shot('approaching-first-sprout');
   }
   await set(0);
   if(full){await check('score',3);await shot('native-bloom');}
   else{await check('sprouts',1);await check('charges',95);await shot('native-sprout');}
   assert.notDeepEqual(await live(),before,'visible gameplay changes after native rain');
   await set(16);await step(1);await set(0);await check('phase',4);
   const f=await read('frames'), x=await read('x'),wet=await read('wet');
   const l0=await live();
   const mouse=page.mouse;
   await mouse.click(7,7);await step(1);const colored=await live();
   assert.notDeepEqual(colored,l0,'pocket palette in paused LCD');assert(colored.some((n,j)=>j%4===0&&n!==colored[j+1]));
   await mouse.click(27,7);await step(1);
   assert.notDeepEqual(await live(),colored,'in-game LCD locale changes while pause preserves active board');
   await shot('pause-other-locale');
   await step(100);assert.deepEqual([await read('frames'),await read('x'),await read('wet')],[f,x,wet]);
   await ui.focus();await set(32);await step(1);await set(0);await check('phase',2);
   await step(12);await page.waitForFunction(f=>Number(document.querySelector('.cloudgarden-pilot')?.getAttribute('data-cloudgarden-frames'))>f,f,{polling:10,timeout:3500});
   await testBounds();assert.deepEqual(errors,[]);
   console.log('PASS actual Cloudgarden cabinet/controller',JSON.stringify({width,height,touch,sprout:true,bloom:full}));
   await page.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
