import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-specimen-framing-'));
await mkdir(output,{recursive:true});
const path='/island-specimen-framing';
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-specimen-framing',configureServer(s){
   s.middlewares.use(path,async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml(path,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/island-specimen-framing.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+path;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const cases=[{name:'vertical touch',w:390,h:844,touch:true},{name:'horizontal touch',w:844,h:390,touch:true},{name:'PC',w:1130,h:750,touch:false}];
 // Solid virtual backcloth only while measuring composited foreground.
 async function bounds(page,canvas){
  const sample=await canvas.screenshot({animations:'disabled'});
  return page.evaluate(async raw=>{
   const blob=await (await fetch('data:image/png;base64,'+raw)).blob();
   const bitmap=await createImageBitmap(blob);
   const {width:w,height:h}=bitmap, backing=new OffscreenCanvas(w,h),ctx=backing.getContext('2d');
   ctx.drawImage(bitmap,0,0);bitmap.close();const {data}=ctx.getImageData(0,0,w,h);
   let x0=w,x1=-1,y0=h,y1=-1,n=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=(y*w+x)*4;
    if(data[p]<246||data[p+1]>12||data[p+2]<246){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);n++;}
   }
   return {w,h,x0,x1,y0,y1,n,fill:Math.max((x1-x0+1)/w,(y1-y0+1)/h)};
  },sample.toString('base64'));
 }
 const shapeRatio=p=>(p.x1-p.x0+1)/(p.y1-p.y0+1);
 const inside=p=>p.x0>=p.w*.035&&p.y0>=p.h*.035&&p.x1<=p.w*.965&&p.y1<=p.h*.965;
 for(const c of cases){
  const context=await browser.newContext({viewport:{width:c.w,height:c.h},hasTouch:c.touch,deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultTimeout(55000);
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  const figure=page.locator('[data-island-fossil-model]'),canvas=figure.locator('canvas');
  for(const model of ['fossil-gastropod','fossil-dragonfly-wing','fossil-eurypterid','islandCutlassfish']){
   await page.goto(url+'?model='+model,{waitUntil:'commit'});
   await figure.and(page.locator('[data-island-fossil-renderer=ready]')).waitFor();
   await figure.evaluate(el=>{el.style.background='#ff00ff';el.style.borderRadius='0';});
   const measures={};
   for(const id of ['front','side','above']){
    const control=page.locator('[data-museum-angle='+id+']');
    await (c.touch?control.tap({noWaitAfter:true}):control.click({noWaitAfter:true}));
    await figure.and(page.locator('[data-island-specimen-angle='+id+']')).waitFor();
    assert.equal(await control.getAttribute('aria-pressed'),'true');
    assert.equal(await canvas.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const extent=await bounds(page,canvas);measures[id]=extent;
    assert(extent.n>50,model+' '+id+' actually rendered');
    assert(inside(extent),model+' '+id+' unclipped '+JSON.stringify(extent));
    assert(extent.fill>=.49,model+' '+id+' sufficiently large '+JSON.stringify(extent));
   }
   if(model==='islandCutlassfish')assert(shapeRatio(measures.side)>shapeRatio(measures.front)*1.25,JSON.stringify(measures));
   console.log('FRAMING',c.name,model,Object.fromEntries(Object.entries(measures).map(([k,v])=>[k,Number(v.fill.toFixed(2))])));
   if(model==='fossil-gastropod'){
    // Resize without relaunching or switching the active angle.
    await page.setViewportSize({width:c.h,height:c.w});
    await page.waitForFunction(()=>{const el=document.querySelector('[data-island-fossil-model]'),cv=el?.querySelector('canvas');return cv&&cv.width===el.clientWidth&&cv.height===el.clientHeight;});
    assert(inside(await bounds(page,canvas)));
    assert.equal(await figure.getAttribute('data-island-specimen-angle'),'above');
    await page.setViewportSize({width:c.w,height:c.h});
   }
   if(c.touch&&model==='islandCutlassfish'){
    await figure.evaluate(el=>{el.style.background='';el.style.borderRadius='';});
    await page.locator('[data-museum-angle=side]').tap({noWaitAfter:true});
    await figure.and(page.locator('[data-island-specimen-angle=side]')).waitFor();
    await page.screenshot({path:join(output,'island-specimen-hairtail-'+c.w+'.png')});
   }
  }
  await page.goto(url+'?inventory=1',{waitUntil:'commit'});
  await figure.and(page.locator('[data-island-fossil-renderer=ready]')).waitFor();
  await figure.evaluate(el=>{el.style.background='#ff00ff';el.style.borderRadius='0';});
  const ordinary=await bounds(page,canvas);
  assert(ordinary.n>50&&ordinary.fill<.7,'ordinary small preview retained '+JSON.stringify(ordinary));
  assert.equal(await page.locator('[data-museum-angle]').count(),0);
  assert.equal(await figure.getAttribute('data-island-specimen-angle'),null);
  assert.deepEqual(errors,[]);
  await context.close();
 }
 const noGl=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
 await noGl.addInitScript(()=>{
  const actual=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(t,...options){return /^webgl/i.test(t)?null:actual.call(this,t,...options);};
 });
 const fallback=await noGl.newPage();
 await fallback.goto(url,{waitUntil:'commit'});
 await fallback.getByRole('img',{name:'巻き貝の化石'}).and(fallback.locator('[data-island-fossil-renderer=fallback]')).waitFor();
 assert.equal(await fallback.locator('[data-museum-angle]').count(),0);
 assert.equal(await fallback.locator('[data-island-fossil-model]').getByText('巻き貝の化石').count(),1);
 await noGl.close();
 console.log('PASS framing, mouse/touch, resize, inventory and no-WebGL fallback; '+output);
}finally{await browser?.close();await vite?.close();}
