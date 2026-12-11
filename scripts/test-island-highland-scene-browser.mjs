import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.HIGHLAND_QA_OUTPUT?resolve(process.env.HIGHLAND_QA_OUTPUT):await mkdtemp(join(tmpdir(),'highland-scene-'));
await mkdir(output,{recursive:true});
let server,browser;
const html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;background:#fff6df;color:#204439;font:15px system-ui}button{background:#fff9ed;padding:8px 10px;border:1px solid #859d75;border-radius:7px}</style><div id="root"></div><script type="module" src="/scripts/fixtures/island-highland-scene.tsx"></script>';
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:await mkdtemp(join(tmpdir(),'highland-scene-vite-')),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'highland-fixtures',configureServer(s){s.middlewares.use('/preview',async(req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/preview',html));})}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/preview';
 for(const [mode,width,height] of [['normal',844,390],['low',390,844],['2d',390,844]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[],assets=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().includes('.glb'))assets.push(r.url());});
  try{
   if(mode==='2d')await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args);};
   });
   await page.goto(url+'?ramp'+((mode==='low'||mode==='2d')?'&low':''));
   const scene=page.locator('[data-island-scene]'),canvas=scene.locator('canvas'),ramp=scene.locator('[data-island-bridge-ramps="2"]');
   const phase=n=>scene.locator('['+(mode==='2d'?'data-island-highland-2d':'data-island-highland-tiles')+'="'+n+'"]');
   const pond=scene.locator(mode==='2d'?'[data-island-pond-discs="1"]':'[data-island-pond-triangles]');
   const button=n=>page.getByRole('button',{name:n,exact:true});
   await canvas.waitFor();await pond.waitFor();
   if(mode==='normal')await ramp.waitFor();
   if(mode!=='2d')assert.equal(await canvas.evaluate(c=>c.getContext('webgl2')?.getContextAttributes()?.antialias),mode==='normal');
   assert.equal(await scene.locator('[data-island-highland-draws],[data-island-highland-2d]').count(),0);
   const original=await canvas.elementHandle();
   const colors=()=>canvas.evaluate(el=>{
    const ctx=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight,u=Math.max(10,Math.min(w/13,h/12));
    const x=w/2-6.5*u,z=h/2-3.5*u,ratio=el.width/w;
    const sample=(a,b)=>Array.from(ctx.getImageData(Math.round((x+a*u)*ratio),Math.round((z+b*u)*ratio),1,1).data);
    return {raised:sample(7.5,4.45),pond:sample(9.5,2.5),river:sample(3.5,5.5),bridge:sample(3.5,4.5),path:sample(5.5,5.5),grass:sample(9.5,7.5),xSlope:sample(6.5,4.5),zSlope:sample(7.5,5.5)};
   });
   const before=mode==='2d'?await colors():null;
   const slopeAttribute=mode==='2d'?'data-island-highland-ramp-2d':'data-island-highland-ramp';
   const slope=scene.locator('['+slopeAttribute+']');
   const walls=()=>phase(1).getAttribute('data-island-highland-walls').then(Number);
   await button('高台1マス').click();await phase(1).waitFor();
   const outer=mode==='2d'?0:await walls();
   assert.equal(outer,mode==='normal'?16:mode==='low'?8:0);
   if(before){
    const withOne=await colors();assert.notDeepEqual(withOne.raised,before.raised);
    for(const k of ['pond','river','bridge','path','grass'])assert.deepEqual(withOne[k],before[k],k+' unaffected');
   }
   for(const axis of ['x','z']){
    await button(axis==='x'?'東向きの坂':'北向きの坂').click();await scene.locator('['+slopeAttribute+'="'+(axis==='x'?'6,4,1,0':'7,5,0,-1')+'"]').waitFor();
    if(before){const rendered=await colors();assert.notDeepEqual(rendered[axis+'Slope'],before[axis+'Slope']);}
    if(mode!=='2d'){
     assert.equal(await walls(),outer+1,'opening replaces one wall segment with two');
     assert.equal(await phase(1).getAttribute('data-island-highland-draws'),'1','ramp remains in same draw');
    }
    await page.screenshot({path:join(output,'gakuro-highland-ramp-'+mode+'-'+axis+'.png')});
   }
   await button('坂なし').click();await slope.waitFor({state:'detached'});
   if(mode!=='2d')assert.equal(await walls(),outer);
   else {const next=await colors();assert.notDeepEqual(next.raised,before.raised);
    assert.deepEqual(next.xSlope,before.xSlope);assert.deepEqual(next.zSlope,before.zSlope);}
   await button('高台2マス').click();await phase(2).waitFor();
   assert.equal(await canvas.evaluate((n,m)=>n===m,original),true);
   if(mode!=='2d')assert.ok(Number(await phase(2).getAttribute('data-island-highland-walls'))<outer*2,'joined tiles omit buried walls');
   await page.screenshot({path:join(output,'gakuro-highland-scene-'+mode+'.png')});
   await button('高台12マス').click();await phase(12).waitFor();
   if(mode!=='2d')assert.equal(await phase(12).getAttribute('data-island-highland-draws'),'1');
   assert.equal(await pond.count(),1);
   if(mode==='normal')assert.equal(await ramp.count(),1);
   assert.ok(assets.every(u=>u.includes('island-bridge-shore-threshold')));assert.equal(assets.length,mode==='normal'?1:0);
   await button('高台なし').click();await phase(12).waitFor({state:'detached'});
   if(before)assert.deepEqual(await colors(),before);
   await button('シーンを閉じる').click();await scene.waitFor({state:'detached'});
   assert.equal(await page.locator('canvas').count(),0);
   assert.deepEqual(errors,[]);console.log('PASS '+mode+' 0→1→2 connected→12→0→closed, ramp X / Z / removal, one draw, unaffected water, bridge and path, no new GLB');
  }finally{await page.close();}
 }
}finally{await browser?.close();await server?.close();}
