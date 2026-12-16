import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-wave-two-residents-'));
await mkdir(output,{recursive:true});
let vite,browser;
try {
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-resident-wave-two',configureServer(s){s.middlewares.use('/residents',async(req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/residents','<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;background:#f8f3e3;color:#27443c;font:15px system-ui}</style><div id="root"></div><script type="module" src="/scripts/fixtures/island-resident-wave-two.tsx"></script>'));
  });}}]});
 await vite.listen();
 const modes=['normal','low','2d'];
 for(const mode of modes){
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1',...mode==='2d'?['--disable-webgl']:[]]});
  const page=await browser.newPage({viewport:mode==='normal'?{width:940,height:705}:{width:420,height:730},hasTouch:mode!=='normal'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/residents?'+mode);
  const type=mode==='2d'?'2d':'webgl',scene=page.locator('[data-island-scene][data-island-renderer="'+type+'"]');
  await scene.waitFor({timeout:30000});await scene.locator('canvas').first().waitFor();
  if(type==='webgl'){
   const residents=scene.locator('[data-island-resident-kind]');
   await page.waitForFunction(()=>document.querySelectorAll('[data-island-resident-kind]').length===8);
   assert.deepEqual((await residents.evaluateAll(es=>es.map(e=>e.dataset.islandResidentKind))).sort(),['alpaca','bat','beaver','deer','frog','mallard','raccoon','turtle']);
  }
  await page.waitForTimeout(500);
  await page.screenshot({path:join(output,'residents-wave-two-'+mode+'.png'),timeout:20000});
  assert.deepEqual(errors,[]);
  await browser.close();browser=undefined;
 }
 console.log('PASS real IslandScene WebGL (normal desktop and low touch), 2D fallback (touch), original resident kinds present. Proof:',output);
}finally{await browser?.close();await vite?.close();}
