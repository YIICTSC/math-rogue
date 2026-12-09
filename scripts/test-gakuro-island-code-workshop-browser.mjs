import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const work=await mkdtemp(join(tmpdir(),'island-code-browser-'));
const shots=process.env.ISLAND_CODE_SHOTS;
if(shots) await mkdir(shots,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(work,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-code-fixture',
   resolveId(id){if(id==='/island-code-qa-entry.js')return id;},
   load(id){if(id==='/island-code-qa-entry.js')return `
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import {IslandCodeWorkshop} from '/src/mini-games/gakuro-island/IslandCodeWorkshop.tsx';
    createRoot(document.getElementById('app')).render(React.createElement(IslandCodeWorkshop,{lang:Number(location.search.slice(1))}));
   `;},
   configureServer(server){
    server.middlewares.use((req,res,next)=>{
     if(!req.url?.startsWith('/island-code-qa?'))return next();
     res.setHeader('Content-Type','text/html');
     res.end('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>学ロアイランド・プログラミング工房</title></head><body><div id="app"></div><script type="module" src="/island-code-qa-entry.js"></script></body></html>');
    });
   }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-code-qa';
 for(const [lang,viewport,hasTouch] of [[0,{width:1050,height:800},false],[1,{width:390,height:844},true],[2,{width:844,height:390},true]]){
  const page=await browser.newPage({viewport,hasTouch});
  const errors=[];page.on('pageerror',error=>{errors.push(String(error));console.error(error);});
  await page.goto(url+'?'+lang);
  const click=locator=>hasTouch?locator.tap({timeout:12000}):locator.click({timeout:12000});
  const root=page.locator('[data-island-code-workshop]');
  await click(root.locator('summary'));
  const add=block=>click(root.locator('[data-island-code-add="'+block+'"]'));
  const lesson=id=>click(root.locator('[data-island-code-lesson="'+id+'"]'));
  const run=()=>click(root.locator('[data-island-code-run]'));
  const finish=()=>click(root.locator('[data-island-code-finish]'));
  const expectResult=state=>root.locator('[data-island-code-result="'+state+'"]').waitFor({timeout:5000});
  await add('step');await add('step');await add('water');await run();await finish();await expectResult('not-yet');
  await click(root.locator('ol li').nth(2).locator('button').first());
  await click(root.locator('ol li').nth(1).locator('button').first());
  await run();await finish();await expectResult('complete');
  await lesson('light');await add('ifDry');await run();await expectResult('invalid');
  await add('light');await add('step');await add('ifDry');await add('light');await run();
  await click(root.locator('[data-island-code-next]'));await click(root.locator('[data-island-code-next]'));
  assert.equal(await root.locator('[data-lit=true]').count(),0);
  await finish();await expectResult('complete');
  await lesson('robot');await add('repeat2');await add('step');await add('water');await run();await finish();await expectResult('complete');
  assert.equal(await root.locator('[data-dry=true]').count(),0);
  assert.equal(await root.locator('[data-robot=true]').count(),1);
  assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(shots)await writeFile(join(shots,'island-code-'+lang+'.png'),await page.screenshot({fullPage:true}));
  console.log('Island coding workshop',lang,hasTouch?'touch':'mouse','passed');
  await page.close();
 }
}finally{await browser?.close();await vite?.close();await rm(work,{recursive:true,force:true});}
