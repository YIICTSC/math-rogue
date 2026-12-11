import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-scene-visitor-proof-'));await mkdir(output,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-scene-visitor-test',configureServer(s){s.middlewares.use('/visitors',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/visitors','<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;background:#f8f3e3;color:#27443c;font:15px system-ui}nav{display:flex;gap:5px;flex-wrap:wrap;padding:8px}button{padding:4px;font:inherit}</style><div id="root"></div><script type="module" src="/scripts/fixtures/island-scene-visitors.tsx"></script>'));
  });}}]});
 await vite.listen();
 const origin='http://127.0.0.1:'+vite.httpServer.address().port;
 for(const mode of ['normal','low','2d']){
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1',...mode==='2d'?['--disable-webgl']:[]]});
  const page=await browser.newPage({viewport:mode==='normal'?{width:748,height:505}:{width:390,height:548}});
  const errors=[],visitorModules=[],assetRequests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/\/islandVisitorVisual(?:3d)?\.ts(?:\?|$)/.test(r.url()))visitorModules.push(r.url());
   if(/\.(?:gltf|glb|png|webp)(?:\?|$)/i.test(r.url()))assetRequests.push(r.url());});
  await page.goto(origin+'/visitors?mode='+mode);
  const type=mode==='2d'?'2d':'webgl';
  const scene=page.locator('[data-island-scene][data-island-renderer="'+type+'"]'),baseCanvas=scene.locator('.gi-scene-canvas');
  const overlay=scene.locator('.gi-scene-visitor-overlay'),shown=scene.locator('[data-island-visitors="3"]');
  const button=name=>page.getByRole('button',{name,exact:true});
  await scene.waitFor();await baseCanvas.waitFor();
  const assetBaseline=assetRequests.length,baseBefore=await baseCanvas.evaluate(el=>[el.width,el.height]);
  assert.equal(await overlay.count(),0);assert.equal(await shown.count(),0);assert.deepEqual(visitorModules,[]);
  await button('接続').click();
  if(mode==='2d')await overlay.waitFor({state:'attached'});
  assert.equal(await shown.count(),0);assert.deepEqual(visitorModules,[]);
  const renders=()=>page.locator('[data-renders]').getAttribute('data-renders');
  const steady=await renders();
  await button('姿勢を表示').click();await shown.waitFor();
  assert.equal(await renders(),steady);
  assert.equal(assetRequests.length,assetBaseline);
  assert(visitorModules.some(url=>url.includes('islandVisitorVisual.ts')));
  assert.equal(visitorModules.some(url=>url.includes('islandVisitorVisual3d.ts')),mode!=='2d');
  if(mode==='2d'){
   const amount=await overlay.evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.reduce((n,v,i)=>n+(i%4===3&&v>0?1:0),0));
   assert(amount>50);
  }
  if(process.env.QA_OUTPUT)await scene.screenshot({path:join(output,mode+'-island-scene-visitors.png'),timeout:15000});
  // Same component/callback: no React state update to move the characters.
  const animatedCanvas=mode==='2d'?overlay:baseCanvas;
  const before=await animatedCanvas.screenshot();
  await button('歩く').click();
  await page.waitForTimeout(160);
  const after=await animatedCanvas.screenshot();
  assert.notDeepEqual(after,before);assert.equal(await renders(),steady);
  assert.deepEqual(await baseCanvas.evaluate(el=>[el.width,el.height]),baseBefore);
  await button('水と範囲外').click();await shown.waitFor({state:'hidden'});
  assert.equal(await scene.locator('[data-island-visitors]').count(),0);
  await button('姿勢を表示').click();await shown.waitFor();
  if(mode==='2d'){
   await button('一時停止').click();await overlay.waitFor({state:'hidden'});
   await button('一時停止').click();await shown.waitFor();
  }else{
   await button('画質切替').click();
   await page.locator('[data-low="'+String(mode!=='low')+'"]').waitFor();
   await shown.waitFor();
   assert.equal(await baseCanvas.count(),1);
  }
  await button('空にする').click();await shown.waitFor({state:'hidden'});
  await button('姿勢を表示').click();await shown.waitFor();
  await button('接続解除').click();await shown.waitFor({state:'hidden'});
  assert.equal(await overlay.count(),0);
  await button('終了').click();await scene.waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
  const callbacks=visitorModules.length;
  console.log('PASS real IslandScene '+mode+': disabled/empty source loads zero new modules, active data rendered, movement without React rerender, wet/out-of-bounds rejected, hidden, disposed; optional JS '+callbacks+', extra models/images 0.');
  await browser.close();browser=undefined;
 }
 console.log('Proof directory: '+output);
}finally{await browser?.close();await vite?.close();}
