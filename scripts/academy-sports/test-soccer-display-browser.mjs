import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const dir=await mkdtemp(join(tmpdir(),'soccer-render-qa-'));
let server,browser;
try {
 server=await createServer({configFile:false,cacheDir:dir,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'capture-soccer-transforms',enforce:'pre',transform(code,id){
  if(!id.endsWith('/academy-sports/renderer.ts'))return;
  const anchor='  renderer.render(scene,camera);';
  assert(code.includes(anchor));
  return code.replace('const now=performance.now();','const now=(window as any).__sampleTime;').replace(anchor,'  (canvas as any).__drawn={rigs,selectedArrow,ballRoot,ballShadow,look,targetPosition,kitReady};\n'+anchor);
 },configureServer(s){s.middlewares.use('/soccer-display-qa',async(_req,res)=>{
  res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/soccer-display-qa','<meta name="viewport" content="width=device-width"><canvas style="width:100vw;height:90vh"></canvas>'));
 });}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader-webgl','--num-raster-threads=1','--renderer-process-limit=1']});
 const page=await browser.newPage({viewport:{width:1100,height:700}});
 // Geometry, images, and audio aren't under test; supply empty valid glTF without fetching them.
 const gltf=JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[]}],nodes:[]});
 await page.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.hostname!=='127.0.0.1')return route.abort();
  if(/\.gl(?:b|tf)$/.test(u.pathname))return route.fulfill({body:gltf,contentType:'model/gltf+json'});
  if(['image','audio','video'].includes(route.request().resourceType()))return route.abort();
  return route.continue();
 });
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/soccer-display-qa');
 for(const [width,height] of [[1100,700],[390,844]]){
  await page.setViewportSize({width,height});
  const d=await page.evaluate(async()=>{
   const {createAcademyRenderer}=await import('/src/mini-games/academy-sports/renderer.ts');
   const {createSoccer}=await import('/src/mini-games/academy-sports/soccer.ts');
   const {defaultConfig}=await import('/src/mini-games/academy-sports/core.ts');
   const canvas=document.querySelector('canvas'),engine=createAcademyRenderer(canvas,()=>{});
   const s=createSoccer(defaultConfig('soccer'));s.online=true;s.phase='play';s.stage='open';
   const p=s.players.find(q=>q.id===s.selected);
   Object.assign(p.p,{x:0,y:0,z:0});Object.assign(s.ball,{x:0,y:.22,z:0});
   const render=ms=>{window.__sampleTime=ms;engine.draw(s,1/120);const {rigs,selectedArrow,ballRoot,ballShadow,look}=canvas.__drawn,r=rigs.get(p.id);
    return [r.root.position.x,r.marker.position.x,r.shadow.position.x,selectedArrow.position.x,ballRoot.position.x,ballShadow.position.x,look.x];
   };
   const deadline=performance.now()+4000;
   do {
    render(0);
    if(canvas.__drawn.kitReady)break;
    await new Promise(r=>setTimeout(r,20));
   } while(performance.now()<deadline);
   if(!canvas.__drawn.kitReady)throw Error('Local glTF fixture did not load');
   s.clock=.125;p.p.x=s.ball.x=2;
   const arrival=render(125),mid=render(155),settled=render(250);
   s.clock=.25;p.p.x=s.ball.x=0;s.stage='restart';
   const restart=render(251);engine.dispose(false);
   return {arrival,mid,settled,restart};
  });
  assert.deepEqual(d.arrival,[0,0,0,0,0,0,0]);
  assert.deepEqual(d.mid,[1,1,1,1,1,1,.55]);
  assert.deepEqual(d.settled,[2,2,2,2,2,2,1.1]);
  assert.deepEqual(d.restart,[0,0,0,0,0,0,0]);
  console.log('PASS WebGL',width+'×'+height,'model/ring/actor shadow/arrow/ball/ball shadow/camera target align at arrival, halfway, settled and kickoff');
 }
}finally{
 await browser?.close();await server?.close();await rm(dir,{recursive:true,force:true});
}
