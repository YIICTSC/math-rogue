import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const fixture='/__fantasia_core';
const out=process.env.FANTASIA_SCREENSHOTS;
if(out)await mkdir(out,{recursive:true});
let server,browser;
try{
 server=await createServer({cacheDir:'tmp/vite-fantasia-core',publicDir:false,appType:'custom',logLevel:'error',
  optimizeDeps:{noDiscovery:true,entries:[],include:['three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'fantasia-core-test',configureServer(s){
   s.middlewares.use(fixture,async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml(fixture,`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
     <style>body{margin:0;background:#131f20;color:#fff;font:600 15px system-ui}#field{width:100vw;height:100vh}#status{position:absolute;bottom:16px;left:16px;padding:10px;background:#243834d9;border:1px solid #a29a79;border-radius:8px;text-shadow:0 1px #000;pointer-events:none}#dispose{position:absolute;top:10px;right:10px}</style>
     <div id="field"></div><output id="status"></output><button id="dispose">Stop</button>
     <script type="module" src="/scripts/fixtures/fantasia-core-browser.ts"></script>`));
   });
  }}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
 const url='http://127.0.0.1:'+server.httpServer.address().port+fixture;
 const page=await browser.newPage({viewport:{width:1200,height:744},locale:'ja-JP'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const snapshot=()=>page.evaluate(()=>window.fantasia.getSnapshot());
 const screen=async (page,name)=>{if(out)await page.screenshot({path:out+'/'+name+'.png'});};
 await page.goto(url,{waitUntil:'domcontentloaded'});
 const canvas=page.getByTestId('gakuro-fantasia-canvas');
 await canvas.waitFor();
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.view==='third');
 assert(Math.abs((await snapshot()).position.z-23)<.002);
 await screen(page,'fantasia-village-third');
 await page.keyboard.down('w');
 await page.waitForFunction(()=>window.fantasia.getSnapshot().position.z<18.7);
 await page.keyboard.up('w');
 const after=(await snapshot()).position.z;
 await page.keyboard.down('Shift');
 await page.keyboard.down('ArrowUp');
 await page.waitForFunction(z=>window.fantasia.getSnapshot().sprinting&&window.fantasia.getSnapshot().position.z<z-3,after);
 await page.keyboard.up('ArrowUp');await page.keyboard.up('Shift');
 await page.keyboard.press('Space');
 await page.waitForFunction(()=>!window.fantasia.getSnapshot().grounded);
 await page.waitForFunction(()=>window.fantasia.getSnapshot().grounded);
 await page.keyboard.press('f');
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.view==='first');
 await screen(page,'fantasia-village-first');
 const angle=(await snapshot()).position;
 await page.mouse.move(530,345);await page.mouse.down();await page.mouse.move(640,368,{steps:7});await page.mouse.up();
 const rotated=(await snapshot()).position;
 assert(rotated.yaw>angle.yaw+.3&&rotated.pitch<angle.pitch-.04);
 const before=(await snapshot()).position;
 await page.evaluate(()=>window.fantasia.setMove(.55,.8));
 await page.waitForFunction(x=>window.fantasia.getSnapshot().position.x>x+.7,before.x);
 await page.evaluate(()=>window.fantasia.clearControls());
 const stopped=(await snapshot()).position;await page.waitForTimeout(170);
 assert.deepEqual((await snapshot()).position,stopped);
 await page.setViewportSize({width:844,height:390});
 await page.waitForFunction(()=>Math.abs(document.querySelector('canvas').getBoundingClientRect().width-844)<1);
 await screen(page,'fantasia-view-landscape');
 await page.getByRole('button',{name:'Stop'}).click();
 assert.equal(await canvas.count(),0);
 await page.goto(url+'?view=first');
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.view==='first');
 await page.setViewportSize({width:390,height:844});
 await page.waitForFunction(()=>document.querySelector('canvas').getBoundingClientRect().height===844);
 await screen(page,'fantasia-view-portrait');
 await page.setViewportSize({width:1200,height:744});
 await page.goto(url+'?spot=ruin');
 await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.view==='third');
 const restored=(await snapshot()).position;
 assert.equal(restored.x,31);assert.equal(restored.z,-4);
 await screen(page,'fantasia-ruin-third');
 assert.deepEqual(errors,[]);
 console.log('PASS: real WebGL, keyboard/arrows/dash/jump, mouse drag, analog API, two cameras, landscape/portrait, dispose and reload');
}finally{await browser?.close();await server?.close();}
