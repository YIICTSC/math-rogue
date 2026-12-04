import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=resolve(process.env.QA_OUTPUT||'/tmp/island-lodge-world-webgl');
await mkdir(output,{recursive:true});
const fixture='/lodge-render-fixture',report={assets:{},results:{}};
const expected={
 'housing/island-hotel-seaside-inn.glb':'be2297797fb902dd4fdbcfb79479fc87a2bc19428cfbf60f1690c38de0587a54',
 'landscape/island-landscape-wayfinding-sign.glb':'c438e942c97a3a3ff870211e4ef00d037a021aafc69cd79a9b4489e8f7b912a5',
 'landscape/island-landscape-flower-planter.glb':'9cc663828a3848c156fd885cbc674735bb4f8422a7f08dca98a9caade3b21a3c',
};
for(const [path,sha] of Object.entries(expected)){
 const bytes=await readFile('public/models/gakuro-island/'+path);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,path);
 report.assets[path]={sha256:sha,size:bytes.length};
}
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'cache'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['three','three/addons/loaders/GLTFLoader.js']},server:{host:'127.0.0.1',port:0,watch:null,hmr:false},
  plugins:[{name:'lodge-render-proof',configureServer(s){s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><body style="margin:0"><script type="module" src="/scripts/fixtures/island-lodge-world-visual.ts"></script>'));
  });}}]});
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']});
 const withCase=async(name,fn)=>{
  const p=await browser.newPage({viewport:{width:550,height:410}}),err=[],requests=[];
  p.on('pageerror',e=>err.push(e.message));
  p.on('request',r=>{if(r.url().includes('.glb'))requests.push(new URL(r.url()).pathname);});
  try{
   await p.goto(url);await p.waitForFunction(()=>globalThis.qa);
   const result=await fn(p,requests);
   assert.deepEqual(err,[]);report.results[name]={...result,requests};
  }finally{await p.close();}
 };
 const setup=(p,props)=>p.evaluate(props=>{window.v=qa.make(props);},props);
 const update=(p,site,quality)=>p.evaluate(([site,quality])=>{v.update(qa.fixtures[site]??null,qa.fixtures[quality]);return qa.inspect(v);},[site,quality]);
 const mode=(p,m)=>p.waitForFunction(m=>v.status().building===m,m);
 await withCase('absent_low_hidden',async(p,req)=>{
  await setup(p,'sign-and-planter');
  const absent=await update(p,'none','normal');assert.equal(absent.visible,false);
  const hid=await update(p,'site','hidden');assert.equal(hid.visible,false);
  const safe=await update(p,'site','low');assert.equal(safe.status.building,'fallback');
  assert.deepEqual(safe.coords,[12,0,8.5]);
  const px=await p.evaluate(()=>qa.view());assert(px.webgl2&&px.ink>9000&&px.triangles<200);
  await p.locator('canvas').screenshot({path:join(output,'fallback-low.png')});
  await update(p,'site','hidden');
  const off=await p.evaluate(()=>qa.view());assert.equal(off.triangles,0);assert.equal(off.ink,0);
  assert.deepEqual(req,[]);
  return {absent,hid,safe,render:px};
 });
 await withCase('normal_default',async(p,req)=>{
  await setup(p,undefined);await update(p,'site','normal');await mode(p,'ready');
  const r=await update(p,'site','normal');
  assert.deepEqual(r.coords,[12,0,8.5]);assert.deepEqual(r.children,[['island-lodge-world-inn',0,0,0,1]]);
  assert.equal(r.door[0],12);assert(Math.abs(r.door[2]-9.44)<1e-5);
  assert.equal(req.length,1);assert(req[0].endsWith('housing/island-hotel-seaside-inn.glb'));
  const px=await p.evaluate(()=>qa.view());assert(px.webgl2&&px.ink>30000&&px.triangles===2272);
  await p.locator('canvas').screenshot({path:join(output,'normal-front.png')});
  return {render:px,placement:r};
 });
 await withCase('optional_props',async(p,req)=>{
  await setup(p,'sign-and-planter');await update(p,'site','normal');
  await p.waitForFunction(()=>v.status().sign==='ready'&&v.status().planter==='ready');
  assert.equal(req.length,3);
  const s=await update(p,'site','normal');
  assert(s.children.some(x=>JSON.stringify(x)===JSON.stringify(['island-lodge-world-sign',-1.02,0,.775,1])));
  assert(s.children.some(x=>JSON.stringify(x)===JSON.stringify(['island-lodge-world-planter',1.015,0,.78,.8])));
  const px=await p.evaluate(()=>qa.view());assert(px.webgl2&&px.triangles===4536);
  await p.locator('canvas').screenshot({path:join(output,'normal-optional-freestanding.png')});
  return {placement:s,render:px};
 });
 await withCase('404_building',async(p,req)=>{
  await p.route('**/island-hotel-seaside-inn.glb',r=>r.fulfill({status:404,body:'not found'}));
  await setup(p,'sign-and-planter');await update(p,'site','normal');await mode(p,'failed');
  const r=await update(p,'site','normal');assert.equal(r.status.sign,'off');
  assert.equal(r.children[0][0],'island-lodge-visual-fallback');assert.equal(req.length,1);
  const px=await p.evaluate(()=>qa.view());assert(px.ink>9000);
  await p.locator('canvas').screenshot({path:join(output,'fallback-404.png')});
  return {placement:r,render:px};
 });
 await withCase('404_optional',async(p,req)=>{
  await p.route('**/island-landscape-wayfinding-sign.glb',r=>r.fulfill({status:404,body:'not found'}));
  await setup(p,'sign');await update(p,'site','normal');
  await p.waitForFunction(()=>v.status().sign==='failed');
  const r=await update(p,'site','normal');assert.equal(r.status.building,'ready');assert.equal(req.length,2);
  return {placement:r};
 });
 await withCase('stale_replace_hide_downgrade_dispose',async(p,req)=>{
  const r=await p.evaluate(async()=>{
   const {visual,waiting}=qa.deferred(),{site,next,normal,hidden,low}=qa.fixtures;
   const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
   const stale=qa.mock(),fresh=qa.mock(),lateHidden=qa.mock(),lateLow=qa.mock(),lateDispose=qa.mock(),invalid=qa.mock();
   visual.update(site,normal);visual.update(next,normal);
   const replaced=waiting[0].signal.aborted;
   waiting[0].resolve(stale.model);await tick();
   const afterStale=qa.inspect(visual), staleReleased=stale.disposed();
   waiting[1].resolve(fresh.model);await tick();const afterFresh=qa.inspect(visual);
   visual.update(next,hidden);const freshReleased=fresh.disposed();
   visual.update(site,normal);visual.update(site,hidden);
   const hiddenAborted=waiting[2].signal.aborted;
   waiting[2].resolve(lateHidden.model);await tick();const afterHidden=qa.inspect(visual);
   visual.update(site,normal);visual.update(site,low);
   const lowAborted=waiting[3].signal.aborted;
   waiting[3].resolve(lateLow.model);await tick();const afterLow=qa.inspect(visual);
   visual.update(site,normal);
   invalid.model.getObjectByName('socket_entrance').position.z=-.94;
   waiting[4].resolve(invalid.model);await tick();const afterInvalid=qa.inspect(visual);
   const fallbackGeometry=visual.root.children[0].children[0].geometry;
   let fallReleases=0;fallbackGeometry.addEventListener('dispose',()=>{fallReleases++;});
   visual.update(next,normal);visual.dispose();visual.dispose();visual.update(site,normal);
   const disposeAborted=waiting[5].signal.aborted;
   waiting[5].resolve(lateDispose.model);await tick();
   return {afterStale,afterFresh,afterHidden,afterLow,afterInvalid,afterDispose:qa.inspect(visual),replaced,hiddenAborted,lowAborted,disposeAborted,
    releaseCounts:[staleReleased,freshReleased,lateHidden.disposed(),lateLow.disposed(),invalid.disposed(),lateDispose.disposed()],fallReleases,parent:!!visual.root.parent,numJobs:waiting.length};
  });
  assert(r.replaced&&r.hiddenAborted&&r.lowAborted&&r.disposeAborted);
  assert.equal(r.afterStale.status.building,'loading');assert.equal(r.afterStale.children[0][0],'island-lodge-visual-fallback');
  assert.deepEqual(r.afterFresh.coords,[15,0,10.5]);assert.equal(r.afterFresh.status.building,'ready');
  assert.equal(r.afterHidden.visible,false);assert.deepEqual(r.afterHidden.children,[]);
  assert.equal(r.afterLow.status.building,'fallback');assert.equal(r.afterInvalid.status.building,'failed');
  assert.equal(r.afterDispose.visible,false);assert.deepEqual(r.afterDispose.children,[]);assert(!r.parent);
  assert.equal(r.numJobs,6);assert.equal(r.fallReleases,1);assert(r.releaseCounts.every(x=>x.materials===1&&x.geometries===1));
  assert.deepEqual(req,[]);return r;
 });
 await writeFile(join(output,'report.json'),JSON.stringify({...report,chromium:browser.version()},null,2)+'\n');
 console.log('PASS exact asset GLTFLoader/WebGL2 absent low hidden normal optional main404 optional404 abort replacement disposal and no stale attach');
}finally{await browser?.close();await vite?.close();}
