import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const fixture='/__earth_khufu';
let browser,server;
try {
 server=await createServer({cacheDir:'tmp/vite-earth-khufu',appType:'custom',logLevel:'error',
  optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'khufu-test',configureServer(s){
   s.middlewares.use(fixture,async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,
    '<!doctype html><meta charset="utf-8"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-khufu-resume.tsx"></script>'));});
  }}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader','--num-raster-threads=1']});
 const context=await browser.newContext({viewport:{width:1360,height:800},locale:'ja-JP'});
 await context.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/))/,route=>route.abort());
 const page=await context.newPage();page.setDefaultTimeout(35000);
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 const url='http://127.0.0.1:'+server.httpServer.address().port+fixture;
 await page.goto(url,{waitUntil:'commit'});
 await page.waitForFunction(()=>window.khufuRoom?.world?.players.old.position3D.y===window.khufuExpected?.to);
 const canvas=page.getByTestId('rpg-world-3d');await canvas.waitFor();
 await page.waitForFunction(()=>{const d=document.querySelector('[data-testid="rpg-world-3d"]')?.dataset;
   return d?.dimension==='earth'&&Number(d.earthMeshes)>12&&Number(d.earthFrames)>=24;});
 assert(await page.evaluate(()=>JSON.stringify(khufuExpected.raw)===khufuExpected.original));
 assert.deepEqual(await page.evaluate(()=>{const p=khufuRoom.world.players.old;return [p.position3D.x,p.position3D.z];}),[-97.5,.5]);
 const values=await page.evaluate(()=>[khufuExpected.from,khufuExpected.to]);
 assert(values[0]-values[1]>100);
 if(process.env.QA_OUTPUT){await mkdir(process.env.QA_OUTPUT,{recursive:true});await page.screenshot({path:process.env.QA_OUTPUT+'/giza-resumed-render.png'});}
 const before=await page.evaluate(()=>khufuRoom.world.players.old.moveCount);
 await page.keyboard.down('w');
 try{await page.waitForFunction(n=>khufuRoom.world.players.old.moveCount>n,before);}
 finally{await page.keyboard.up('w');}
 const walk=await page.evaluate(()=>khufuRoom.world.players.old.position3D);
 assert(walk.z!==.5||walk.x!==-97.5);assert(Math.abs(walk.y-values[1])<=2);
 const fly=page.getByRole('button',{name:'飛行',exact:true});await fly.click();
 await page.waitForFunction(()=>khufuRoom.world.players.old.creativeFlight===true);
 await page.goto(url+'?overview',{waitUntil:'commit'});
 await page.waitForFunction(()=>window.khufuRoom?.world?.players.old.creativeFlight===true);
 await page.getByTestId('rpg-world-3d').waitFor();
 await page.waitForFunction(()=>Number(document.querySelector('[data-testid="rpg-world-3d"]')?.dataset.earthMeshes)>115);
 assert.equal(await page.evaluate(()=>khufuRoom.world.players.old.position3D.y),113,'Saved airborne view never grounds');
 if(process.env.QA_OUTPUT)await page.screenshot({path:process.env.QA_OUTPUT+'/giza-aerial-render.png'});
 assert.deepEqual(errors,[]);
 console.log('PASS actual RPG Online 3D save resume from '+values[0]+' m to '+values[1]+' m without movement, then real movement and flight; synthetic development data only');
}finally{await browser?.close();await server?.close();}
