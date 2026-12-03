import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.OUTDOOR_SCENE_OUTPUT?resolve(process.env.OUTDOOR_SCENE_OUTPUT):await mkdtemp(join(tmpdir(),'outdoor-scene-'));
await mkdir(output,{recursive:true});
let server,browser;
const html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;background:#fff6df;color:#204439;font:15px system-ui}button{background:#fff9ed;padding:8px 12px;border:1px solid #859d75;border-radius:7px}</style><div id="root"></div><script type="module" src="/scripts/fixtures/island-outdoor-scene.tsx"></script>';
const mixed=process.env.OUTDOOR_SCENE_FURNITURE==='1';
const target=/island-(?:landscape|outdoor)-([a-z-]+)[.]glb(?:[?].*)?$/;
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:await mkdtemp(join(tmpdir(),'outdoor-scene-vite-')),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'outdoor-scene-fixture',configureServer(s){s.middlewares.use('/preview',async(req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/preview',html));})}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/preview';
 for(const [mode,width,height] of [['normal',844,390],['low',390,844],['2d',390,844],['404',844,390],['abort',390,844]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[],requests=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{const id=target.exec(r.url())?.[1];if(id)requests.push(id);});
  page.on('requestfailed',r=>{if(target.test(r.url()))failed.push(r.failure()?.errorText);});
  let release=()=>{};
  const gate=new Promise(resolve=>{release=resolve;});
  try{
   if(mode==='2d')await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args);};
   });
   if(mode==='404'||mode==='abort')await page.route(target,async route=>{
    if(mode==='abort'){await gate;await route.continue().catch(()=>{});}
    else if(route.request().url().includes('wayfinding-sign')||(mixed&&route.request().url().includes('round-lantern')))await route.fulfill({status:404,body:'missing'});
    else await route.continue();
   });
   await page.goto(url+'?'+((mode==='low'||mode==='2d')?'low&':'')+(mixed?'furniture':''));
   const scene=page.locator('[data-island-scene]'),canvas=scene.locator('canvas'),ramp=scene.locator('[data-island-bridge-ramps="2"]');
   const draw=scene.locator('[data-island-outdoor-draws]'),cnt=scene.locator('['+(mode==='2d'?'data-island-outdoor-2d':'data-island-outdoor-fixtures')+'="'+(mixed?8:5)+'"]');
   const pond=scene.locator(mode==='2d'?'[data-island-pond-discs="1"]':'[data-island-pond-triangles]');
   const button=n=>page.getByRole('button',{name:n,exact:true});
   await canvas.waitFor();await pond.waitFor();
   if(mode==='normal')await ramp.waitFor();
   assert.equal(requests.length,0,'missing props does not fetch any outdoor model');
   assert.equal(await draw.count(),0);
   const want=mixed?5:3;
   const original=await canvas.elementHandle(),waitCount=async()=>{
    for(let i=0;i<80&&requests.length<want;i++)await page.waitForTimeout(40);
    assert.equal(requests.length,want);
   };
   const mapPixels=()=>canvas.evaluate(el=>{
     const ctx=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight,u=Math.max(10,Math.min(w/13,h/12));
     const x=w/2-5.5*u,z=h/2-4.5*u,ratio=el.width/w;
     const sample=(a,b)=>Array.from(ctx.getImageData(Math.round((x+a*u)*ratio),Math.round((z+b*u)*ratio),1,1).data);
     return {fence:sample(4.5,3.5),flower:sample(6.5,5.5),sign:sample(6.5,4.4),pond:sample(6.5,3.5),river:sample(3.5,5.5),bridge:sample(3.5,4.5),path:sample(5.5,2.5),bench:sample(4.5,2.5),lit:sample(6.5,6.5),dark:sample(7.5,5.5),reserved:sample(5.5,3.5)};
   });
   const baseline=mode==='2d'?await mapPixels():null;
   await button('設備を表示').click();await cnt.waitFor();
   if(mode==='normal'||mode==='404'){
    await waitCount();
    const selector='[data-island-outdoor-draws="'+(mode==='normal'?(mixed?23:14):(mixed?17:10))+'"]';
    await scene.locator(selector).waitFor();
   }else if(mode==='low'){await scene.locator('[data-island-outdoor-draws="'+(mixed?7:3)+'"]').waitFor();assert.equal(requests.length,0);}
   else if(mode==='abort'){await waitCount();assert.equal(await draw.getAttribute('data-island-outdoor-draws'),mixed?'8':'4');}
   else{
    assert.equal(requests.length,0);
    const p=await mapPixels();
    for(const tag of ['fence','flower','sign',...(mixed?['bench','lit','dark']:[])])assert.notDeepEqual(p[tag],baseline[tag],tag+' drawn');
    for(const tag of ['pond','river','bridge','path','reserved'])assert.deepEqual(p[tag],baseline[tag],tag+' untouched');
   }
   if(mode!=='abort'){
    await button('設備を回す').click();
    assert.equal(await canvas.evaluate((n,m)=>n===m,original),true);
    assert.equal(await cnt.count(),1);
    const paint=await canvas.boundingBox();assert.ok(paint&&paint.y+paint.height<=height);
    await page.screenshot({path:join(output,'gakuro-outdoor-scene-'+mode+'.png')});
    if(mixed){
     await button('ランタンを切り替える').click();
     if(mode==='2d'){
      await page.waitForFunction(()=>{
       const el=document.querySelector('canvas'),ctx=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight;
       const u=Math.max(10,Math.min(w/13,h/12)),r=el.width/w;
       const px=Math.round((w/2+u)*r),py=Math.round((h/2+2*u)*r);
       return ctx.getImageData(px,py,1,1).data[0]===129;
      });
     }else await scene.locator('[data-island-outdoor-draws="'+(mode==='normal'?22:mode==='404'?16:6)+'"]').waitFor();
     await page.screenshot({path:join(output,'gakuro-outdoor-scene-'+mode+'-unlit.png')});
     await button('ランタンを切り替える').click();
    }
   }
   await button('設備を消す').click();await cnt.waitFor({state:'detached'});
   if(mode==='normal'){
    await button('設備を表示').click();await scene.locator('[data-island-outdoor-draws="'+(mixed?23:14)+'"]').waitFor();
    assert.equal(requests.length,want,'reuse after remove');
   }
   if(baseline)assert.deepEqual(await mapPixels(),baseline);
   if(mode==='abort'){
    for(let i=0;i<80&&failed.length<want;i++)await page.waitForTimeout(40);
    assert.ok(failed.length===want&&failed.every(r=>/ABORT/i.test(r??'')));
   }
   await button('シーンを閉じる').click();await scene.waitFor({state:'detached'});assert.equal(await page.locator('canvas').count(),0);
   assert.deepEqual(errors,[]);console.log('PASS '+mode+' fixtures='+requests.length+' asset requests; bridge, pond, remove, canvas cleanup');
  }finally{release();await page.close();}
 }
}finally{await browser?.close();await server?.close();}
