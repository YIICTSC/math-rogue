import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=resolve(process.env.QA_OUTPUT||'/tmp/island-scene-lodge-opt-in');
await mkdir(output,{recursive:true});
const location='/explicit-lodge-scene-proof',report={};
const asset=await readFile('public/models/gakuro-island/housing/island-hotel-seaside-inn.glb');
report.assetSHA=createHash('sha256').update(asset).digest('hex');
assert.equal(report.assetSHA,'be2297797fb902dd4fdbcfb79479fc87a2bc19428cfbf60f1690c38de0587a54');
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','three/addons/loaders/GLTFLoader.js','lucide-react']},
  server:{host:'127.0.0.1',port:0,watch:null,hmr:false},
  plugins:[{name:'lodge-ordinary-scene-fixture',configureServer(s){s.middlewares.use(location,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(location,'<!doctype html><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/island-scene-lodge-opt-in.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+location;
 const model='**/island-hotel-seaside-inn.glb', host='.gi-scene-host', scene='[data-island-scene]';
 const go=(p,action)=>p.evaluate(action=>fixture[action](),action);
 const ready=(p,mode)=>p.locator(host+'[data-island-lodge-visual='+mode+']').waitFor();
 const shot=(p,name)=>p.locator(scene).screenshot({path:join(output,name+'.png')});
 const center=async(p,expected)=>assert.equal(await p.locator(host).getAttribute('data-island-lodge-center'),expected);
 const scenario=async(name,fn,{init,mobile=false}={})=>{
  const p=await browser.newPage({viewport:mobile?{width:440,height:740}:{width:960,height:640},hasTouch:mobile});const errs=[],network=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{
   const s=new URL(r.url()).pathname;
   if(/(island-hotel-seaside-inn\.glb|islandLodgeWorldVisual)/.test(s))network.push(s);
  });
  try{
   await init?.(p);await p.goto(url);await p.waitForFunction(()=>window.fixture);
   const selected=()=>network.filter(s=>s.endsWith('.glb')).length;
   const chunk=()=>network.filter(s=>s.includes('islandLodgeWorldVisual')).length;
   await fn(p,{selected,chunk});assert.deepEqual(errs,[]);report[name]={selected:selected(),chunk:chunk(),errs};
  }finally{await p.close();}
 };
 await scenario('ordinary_no_prop_offscreen_and_normal',async(p,{selected,chunk})=>{
  await p.locator(host+'[data-island-draw-calls]').waitFor();
  assert.equal(await p.locator(host).getAttribute('data-island-outdoor-fixtures'),'1');
  await go(p,'far');await go(p,'show');await p.waitForTimeout(300);
  assert.equal(selected(),0);assert.equal(chunk(),0);await center(p,null);
  await go(p,'near');await ready(p,'ready');await center(p,'9,8.5');assert.equal(selected(),1);assert.equal(chunk(),1);
  await shot(p,'normal-built');
  await go(p,'rain');await ready(p,'ready');assert.equal(selected(),1);
  await go(p,'pause');await p.waitForFunction(()=>!document.querySelector('[data-island-lodge-visual]'));
  await go(p,'remove');await go(p,'resume');await center(p,null);
  assert.equal(selected(),1);assert.equal(await p.locator(host).getAttribute('data-island-outdoor-fixtures'),'1');
  await go(p,'fall');await p.locator(host+'[data-island-draw-calls]').waitFor();assert.equal(selected(),1);
 });
 await scenario('explicit_low_quality',async(p,{selected})=>{
  await go(p,'low');await go(p,'show');await ready(p,'fallback');await center(p,'9,8.5');assert.equal(selected(),0);await shot(p,'low-built');
 },{mobile:true});
 await scenario('fallback_2d',async(p,{selected,chunk})=>{
  await p.locator(scene+'[data-island-renderer="2d"]').waitFor();
  assert.equal(await p.locator('canvas[data-island-lodge-2d]').count(),0);
  await go(p,'show');await p.locator('canvas[data-island-lodge-2d="9,8.5"]').waitFor();
  assert.equal(await p.locator('canvas').getAttribute('data-island-outdoor-2d'),'1');
  await shot(p,'2d-built');await go(p,'remove');await p.locator('canvas[data-island-lodge-2d]').waitFor({state:'detached'});
  assert.equal(selected(),0);assert.equal(chunk(),0);
 },{init:async p=>p.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args);};
 })});
 await scenario('explicit_404',async(p,{selected})=>{
  await p.route(model,r=>r.fulfill({status:404,body:'not found'}));
  await go(p,'show');await ready(p,'failed');await center(p,'9,8.5');assert.equal(selected(),1);
  await shot(p,'404-built');await p.waitForTimeout(200);assert.equal(selected(),1);
 });
 await scenario('remove_dispose_pending',async(p,{selected})=>{
  let unblock,arrived;
  const gate=new Promise(resolve=>{unblock=resolve;}), first=new Promise(resolve=>{arrived=resolve;});
  await p.route(model,async r=>{arrived();await gate;await r.fulfill({status:200,body:asset,contentType:'model/gltf-binary'}).catch(()=>{});});
  await go(p,'show');await first;
  await go(p,'unmount');await p.locator(scene).waitFor({state:'detached'});
  await go(p,'remove');await go(p,'mount');await p.locator(host+'[data-island-draw-calls]').waitFor();
  unblock();await p.waitForTimeout(250);
  await center(p,null);assert.equal(await p.locator(host+'[data-island-lodge-visual]').count(),0);assert.equal(selected(),1);
 });
 await writeFile(join(output,'report.json'),JSON.stringify({...report,chromium:browser.version(),scope:'Real IslandScene with synthetic tile map and explicitly supplied prop. No engine, gameplay, GakuroIsland wiring or publish.'},null,2)+'\n');
 console.log('PASS actual IslandScene no prop/offscreen/normal/low/2D/404/unmount and existing furniture/season');
}finally{await browser?.close();await vite?.close();}
