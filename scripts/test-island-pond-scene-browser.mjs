import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.POND_SCENE_OUTPUT?resolve(process.env.POND_SCENE_OUTPUT):await mkdtemp(join(tmpdir(),'pond-scene-'));
await mkdir(output,{recursive:true});
let server,browser;
const html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;background:#fff6df;color:#204439;font:15px system-ui}button{background:#fff9ed;padding:8px 12px;border:1px solid #859d75;border-radius:7px}</style><div id="root"></div><script type="module" src="/scripts/fixtures/island-pond-scene.tsx"></script>';
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:await mkdtemp(join(tmpdir(),'pond-scene-vite-')),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'pond-scene-fixture',configureServer(s){s.middlewares.use('/preview',async(req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/preview',html));})}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/preview';
 for(const [mode,width,height] of [['normal',844,390],['low',390,844],['2d',390,844]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().includes('.glb'))requests.push(r.url());});
  try{
   if(mode==='2d')await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args);};
   });
   await page.goto(url+(mode!=='normal'?'?low':''));
   const scene=page.locator('[data-island-scene]'),canvas=scene.locator('canvas');
   const ramp=scene.locator('[data-island-bridge-ramps="2"]');
   const pond=scene.locator(mode==='2d'?'[data-island-pond-discs="1"]':mode==='low'?'[data-island-pond-triangles="96"]':'[data-island-pond-triangles="144"]');
   const button=n=>page.getByRole('button',{name:n,exact:true});
   const baseReady=async()=>{
    await canvas.waitFor();
    await scene.and(page.locator('[data-island-renderer="'+(mode==='2d'?'2d':'webgl')+'"]')).waitFor();
    if(mode==='normal')await ramp.waitFor();
   };
   await baseReady();await pond.waitFor({state:'detached'});
   const pixels=()=>canvas.evaluate(el=>{
    const ctx=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight;
    const u=Math.max(10,Math.min(w/13,h/12)),x=w/2-5.5*u,z=h/2-4.5*u,ratio=el.width/w;
    const sample=(a,b)=>Array.from(ctx.getImageData(Math.round((x+a*u)*ratio),Math.round((z+b*u)*ratio),1,1).data);
    return {center:sample(6.5,3.5),pondCorner:sample(6.06,3.06),river:sample(3.5,2.5),bridge:sample(3.5,4.5),grass:sample(5.5,2.5)};
   });
   const baseline=mode==='2d'?await pixels():null;
   await button('池を表示').click();await baseReady();await pond.waitFor();
   if(baseline){
    const withPond=await pixels();
    assert.notDeepEqual(withPond.center,baseline.center,'pond center toggles from grass to water');
    assert.deepEqual(withPond.pondCorner,baseline.pondCorner,'pond keeps dry corner in 2D');
    assert.notDeepEqual(withPond.center,withPond.pondCorner);
    for(const k of ['river','bridge','grass'])assert.deepEqual(withPond[k],baseline[k],k+' unchanged');
   }
   assert.equal(await canvas.count(),1);
   await page.screenshot({path:join(output,'gakuro-pond-scene-'+mode+'.png')});
   await button('池を消す').click();await baseReady();
   await pond.waitFor({state:'detached'});
   if(baseline)assert.deepEqual(await pixels(),baseline);
   assert.equal(requests.length,mode==='normal'?1:0);
   assert.ok(requests.every(url=>url.includes('island-bridge-shore-threshold')));
   await button('シーンを閉じる').click();await scene.waitFor({state:'detached'});
   assert.equal(await page.locator('canvas').count(),0);
   assert.deepEqual(errors,[]);console.log('PASS '+mode+' independent scene add/remove/cleanup; '+requests.length+' GLB (bridge only)');
  } finally {await page.close();}
 }
}finally{await browser?.close();await server?.close();}
