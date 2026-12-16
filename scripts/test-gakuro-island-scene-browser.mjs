import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-scene-'));
await mkdir(out,{recursive:true});
let server,browser;
try{
  server=await createServer({configFile:false,appType:'custom',cacheDir:join(out,'vite'),logLevel:'error',
    server:{host:'127.0.0.1',port:5338,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','three/addons/geometries/RoundedBoxGeometry.js']},
    plugins:[{name:'island-scene-qa',configureServer(s){s.middlewares.use('/island-scene-test',async(_,res)=>{
      res.setHeader('Content-Type','text/html');
      res.end(await s.transformIndexHtml('/island-scene-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}#root{height:100dvh}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island-scene.tsx"></script>'));
    });}}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const base='http://127.0.0.1:'+server.httpServer.address().port+'/island-scene-test';
  const errors=[];
  const p=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  await p.goto(base+(process.env.ISLAND_RESIDENT_WAVE_ONE_PROOF==='1'?'?residents=1':''),{waitUntil:'commit'});
  await p.locator('.gi-scene-host[data-island-draw-calls]').waitFor();
  assert.equal(await p.locator('.gi-scene').getAttribute('data-island-renderer'),'webgl');
  const calls=Number(await p.locator('.gi-scene-host').getAttribute('data-island-draw-calls'));
  assert(calls>6&&calls<60,'Batch render stays well below 60 calls for the complete island');
  assert(await p.locator('.gi-scene-name[data-actor=player]').isVisible());
  const peakAt=async name=>{
    const measured=await p.evaluate(async()=>{
      const samples=[];
      for(let n=0;n<24;n++){
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const count=Number(document.querySelector('.gi-scene-host')?.getAttribute('data-island-draw-calls'));
        if(count>6)samples.push(count);
      }
      return samples;
    });
    assert(measured.length>=20,name+' renders continuously');
    const peak=Math.max(...measured);
    assert(peak<60,name+' expected drawn scene below 60 calls, got '+peak);
    return peak;
  };
  const expectedResidents=Number(await p.locator('main[data-expected-resident-count]').getAttribute('data-expected-resident-count'));
  assert(expectedResidents>=8,'The fixture retains the original residents');
  const enforceRoster=Number(process.env.ISLAND_SCENE_ROSTER)||0,peaks={};
  if(enforceRoster){
    assert(expectedResidents>=enforceRoster,'Full current roster is loaded, not just a starter set');
    peaks.desktop=await peakAt('desktop');
  }
  assert.equal(await p.locator('.gi-scene-name[data-actor=resident]').count(),expectedResidents,'Every resident supplied by the engine has a rendered label');
  for(const [id,kind] of [['shizuku','otter'],['natsume','squirrel'],['kokage','owl'],['azuki','hedgehog']])assert.equal(await p.locator('[data-island-resident-actor='+id+']').getAttribute('data-island-resident-kind'),kind);
  await p.screenshot({path:join(out,'plaza-desktop.png')});
  if(process.env.ISLAND_RESIDENT_WAVE_ONE_PROOF==='1')for(const id of ['shizuku','natsume','kokage','azuki']){
   await p.locator('[data-focus-resident='+id+']').click();
   await p.locator('[data-island-resident-actor='+id+']').waitFor({state:'visible'});
   await p.waitForTimeout(700);
   await p.screenshot({path:join(out,'resident-field-'+id+'.png')});
  }
  const canvas=p.locator('.gi-scene-canvas');
  await canvas.click({position:{x:640,y:400}});
  assert.match(await p.locator('#root').getAttribute('data-clicked'),/^\d+,\d+$/);
  await p.getByRole('button',{name:'Bridge'}).click();
  await p.waitForTimeout(800);
  await p.screenshot({path:join(out,'bridge-desktop.png')});
  await p.setViewportSize({width:390,height:780});
  await p.getByRole('button',{name:'Home'}).click();
  await p.waitForTimeout(650);
  const bounds=await canvas.boundingBox();
  assert(bounds.width===390&&bounds.height===780,'Canvas responds to portrait resize');
  await p.screenshot({path:join(out,'home-portrait.png')});
  if(enforceRoster)peaks.portrait=await peakAt('portrait');
  await p.getByRole('button',{name:'Weather'}).click();
  await p.waitForTimeout(850);
  await p.screenshot({path:join(out,'rain-portrait.png')});
  if(enforceRoster)peaks.rain=await peakAt('portrait rain');
  await p.getByRole('button',{name:'Quality'}).click();
  await p.locator('.gi-scene-host[data-island-draw-calls]').waitFor();
  assert(await canvas.isVisible());
  if(enforceRoster){
    assert.equal(await p.locator('.gi-scene-name[data-actor=resident]').count(),expectedResidents);
    peaks.lowRain=await peakAt('portrait low-quality rain');
    console.log('PASS full roster '+expectedResidents+' warmed draw calls '+JSON.stringify(peaks));
  }
  await p.getByRole('button',{name:'Toggle'}).click();
  assert.equal(await canvas.count(),0,'Canvas detaches on unmount');
  await p.getByRole('button',{name:'Toggle'}).click();
  await p.locator('.gi-scene-host[data-island-draw-calls]').waitFor();
  const fallback=await browser.newPage({viewport:{width:390,height:780}});
  await fallback.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...rest){
      if(kind==='webgl'||kind==='webgl2'||kind==='experimental-webgl')throw new Error('QA blocked GL');
      return get.call(this,kind,...rest);
    };
  });
  await fallback.goto(base,{waitUntil:'commit'});
  await fallback.locator('.gi-scene[data-island-renderer="2d"] canvas').waitFor();
  await fallback.locator('.gi-scene canvas').click({position:{x:195,y:390}});
  assert.match(await fallback.locator('#root').getAttribute('data-clicked'),/^\d+,\d+$/);
  assert.deepEqual(errors,[]);
  console.log('PASS actual engine-generated island WebGL, '+calls+' calls, touch projection, portrait+desktop, resident labels, weather, detach/remount and WebGL fallback; '+out);
}finally{await browser?.close();await server?.close();}
