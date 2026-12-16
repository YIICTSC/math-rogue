import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.ISLAND_BAMBOO_SCREENSHOTS?resolve(process.env.ISLAND_BAMBOO_SCREENSHOTS):await mkdtemp(join(tmpdir(),'bamboo-display-'));
await mkdir(output,{recursive:true});
const markup='<!doctype html><html lang="ja"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#d3e1ce;color:#1c4336;font:15px system-ui}button{border:1px solid #a3b98b;border-radius:8px;padding:6px 10px;background:#fff5d9;color:#284832}</style><div id="root"></div><script type="module" src="/scripts/fixtures/island-bamboo-display.tsx"></script></html>';
const pier='island-travel-south-pier.glb';
const requestsPattern=/\/models\/gakuro-island\/travel\/.*\.glb/;
let server,browser;
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:await mkdtemp(join(tmpdir(),'bamboo-display-vite-')),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'bamboo-usage',configureServer(s){s.middlewares.use('/preview',async(req,res)=>{
   res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/preview',markup));
  });}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/preview';
 for(const [mode,width,height] of [['portrait',390,844],['landscape',844,390],['low',390,844],['missing',844,390],['pier-404',844,390],['no-webgl',390,844],['abort',390,844],['pier-abort',390,844]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'ja-JP'});const seen=[],errors=[],failed=[];
  page.on('request',r=>{if(requestsPattern.test(r.url()))seen.push(new URL(r.url()).pathname.split('/').at(-1));});
  page.on('requestfailed',r=>{if(requestsPattern.test(r.url()))failed.push(r.failure()?.errorText);});
  page.on('pageerror',e=>errors.push(e.message));
  let advance=()=>{};
  const gate=new Promise(resolve=>{advance=resolve;});
  try{
   if(mode==='no-webgl')await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:original.call(this,type,...args);};
   });
   if(['missing','abort','pier-404','pier-abort'].includes(mode))await page.route(requestsPattern,async route=>{
    const isPier=route.request().url().endsWith('/'+pier);
    if(mode==='abort'||mode==='pier-abort'&&isPier)await gate;
    if(mode==='pier-404'&&isPier){await route.fulfill({status:404,body:'missing pier'});return;}
    if(mode==='missing'&&route.request().url().includes('ferry'))await route.fulfill({status:404,body:'missing'});
    else await route.continue().catch(()=>{});
   });
   await page.goto(url+(mode==='low'?'?low':''));
   const host=page.getByRole('img',{name:'竹の離島の地図'}), button=(name)=>page.getByRole('button',{name,exact:true});
   const canvas=host.locator('canvas');
   await host.waitFor();
   const normal=['portrait','landscape','pier-404','pier-abort'].includes(mode);
   if(normal){
    await host.locator('[data-bamboo-draw-calls]').waitFor();
    assert.equal(await host.getAttribute('data-bamboo-renderer'),'webgl');
    assert.equal(await canvas.count(),1);
    assert.equal(await host.locator('[data-bamboo-stocks="5"][data-bamboo-cut="0"]').count(),1);
    const original=await canvas.elementHandle();
    await button('位置を更新').click();
    await button('採取済み表示').click();
    await host.locator('[data-bamboo-stocks="4"][data-bamboo-cut="1"]').waitFor();
    assert.equal(await canvas.evaluate((el,first)=>el===first,original),true,'position and gather must not rebuild canvas');
    const planks=mode.startsWith('pier-');
    await host.locator('[data-bamboo-pier="'+(planks?'planks':'model')+'"]').waitFor();
    if(mode==='pier-404'){
     // Observe that the deliberate 404 completed before accepting the plank state.
     assert.equal(await page.evaluate(path=>performance.getEntriesByType('resource').find(e=>e.name.endsWith(path))?.responseStatus,pier),404);
    }
    assert.deepEqual(seen.slice().sort(),['island-travel-bamboo-clump.glb','island-travel-ferry.glb',pier]);
    assert.equal(seen[2],pier,'pier loads after the two existing assets');
    if(mode==='pier-abort'){
     await button('地図を閉じる').click();await host.waitFor({state:'detached'});
     await page.waitForFunction(()=>document.querySelectorAll('canvas').length===0);
     for(let i=0;i<60&&failed.length===0;i++)await page.waitForTimeout(40);
     assert.equal(failed.length,1);assert.match(failed[0]??'',/ABORT/i);
     advance();
    }
   }else if(mode==='abort'){
    await page.waitForFunction(()=>document.querySelector('[data-bamboo-renderer]'));
    for(let i=0;i<60&&seen.length<2;i++)await page.waitForTimeout(40);
    assert.equal(seen.length,2);
    await button('地図を閉じる').click();await host.waitFor({state:'detached'});
    for(let i=0;i<60&&failed.length<2;i++)await page.waitForTimeout(40);
    assert.ok(failed.every(r=>/ABORT/i.test(r??''))&&failed.length===2);
    advance();await page.waitForTimeout(100);assert.equal(await page.locator('canvas').count(),0);
   }else{
    if(mode==='missing')for(let i=0;i<65&&seen.length<2;i++)await page.waitForTimeout(40);
    if(mode==='missing')assert.deepEqual(seen.slice().sort(),['island-travel-bamboo-clump.glb','island-travel-ferry.glb']);
    else assert.deepEqual(seen,[]);
    await button('採取済み表示').click();
    assert.equal(await host.getAttribute('data-bamboo-renderer'),'2d');
    await host.locator('svg').waitFor();
    assert.equal(await canvas.count(),0);
    assert.equal(await host.locator('[data-bamboo-site][data-gathered="true"]').count(),1);
   }
   if(mode!=='abort'&&mode!=='pier-abort'){
    const visible=await host.boundingBox();assert(visible&&visible.x>=0&&visible.y>=0&&visible.y+visible.height<=height);
    await page.screenshot({path:join(output,'bamboo-display-'+mode+'.png')});
    await button('地図を閉じる').click();await host.waitFor({state:'detached'});assert.equal(await page.locator('canvas').count(),0);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS '+mode+' '+seen.length+' model requests');
  }finally{advance();await page.close();}
 }
}finally{await browser?.close();await server?.close();}
