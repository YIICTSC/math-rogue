import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const errors=[], requests=[];
const output=await mkdtemp(join(tmpdir(),'island-farm-model-browser-'));
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'farm-scene',configureServer(s){s.middlewares.use('/farm-test',async(req,res)=>{
  res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/farm-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island-farm-stage-scene.tsx"></script>'));
 });}}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1200,height:760},locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(r.url().includes('/models/gakuro-island/farm/'))requests.push(r.url().split('/').at(-1));});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/farm-test';
 const modelCount=(n)=>page.locator('[data-island-farm-models="'+n+'"]').waitFor();
 const modelMatches=(r,file)=>new URL(r.url()).pathname.endsWith('/'+file);
 const click=(s)=>page.getByRole('button',{name:s,exact:true}).click();
 await page.goto(url+'?low');
 await modelCount(0);
 await click('収穫期');
 await page.waitForTimeout(450);
 await modelCount(0);
 assert.deepEqual(requests,[],'Low-quality plots do not request crop GLBs');
 await click('空の畑');
 await click('描画品質を切替');
 await modelCount(0);
 assert.deepEqual(requests,[]);
 await click('種をまく');
 await modelCount(2);
 assert.deepEqual(requests,['farm-crop-planted.glb'],'Different species share the planted-stage GLB');
 await click('土の水分を切替');
 await modelCount(2);
 assert.equal(requests.length,1);
 await Promise.all([page.waitForResponse(r=>r.ok()&&modelMatches(r,'farm-tomisato-watermelon-sprout.glb')),click('芽が出る')]);
 await modelCount(2);
 assert.equal(requests.filter(x=>x==='farm-tomisato-watermelon-sprout.glb').length,1,'Multiple matching sprouts fetch once');
 await page.route('**/models/gakuro-island/farm/farm-carrot-ripe.glb',route=>route.abort());
 await Promise.all([
  page.waitForRequest(r=>modelMatches(r,'farm-carrot-ripe.glb')),
  page.waitForResponse(r=>r.ok()&&modelMatches(r,'farm-tomisato-watermelon-ripe.glb')),
  page.waitForResponse(r=>r.ok()&&modelMatches(r,'farm-tomato-ripe.glb')),
  click('収穫期'),
 ]);
 await modelCount(2);
 assert.equal(requests.filter(x=>x==='farm-carrot-ripe.glb').length,1,'Aborted crop is not retried');
 assert.equal(await page.locator('[data-island-renderer]').getAttribute('data-island-renderer'),'webgl','Partial failure does not disable WebGL');
 await page.screenshot({path:join(output,'farm-mixed-fallback-webgl.png')});
 await click('空の畑');
 await modelCount(0);
 await page.waitForTimeout(150);
 assert.equal(requests.length,5);
 assert.deepEqual(errors,[]);
 console.log('PASS scene: unloaded until used; no GLBs in low graphics; two clones share one seed and one sprout request; wet soil retained; failed ripe carrot uses procedural and does not retry; removal; zero JS page errors.');
}finally{await browser?.close();await vite.close();}
