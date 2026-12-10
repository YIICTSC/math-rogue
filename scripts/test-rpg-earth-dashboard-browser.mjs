import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const fixture='/__earth_drive';
const out=process.env.QA_OUTPUT; if(out)await mkdir(out,{recursive:true});
let browser,server;
try {
  server=await createServer({configFile:false,cacheDir:'tmp/vite-earth-dashboard',publicDir:false,appType:'custom',logLevel:'error',
    optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'road-dashboard-test',configureServer(s){
      s.middlewares.use(fixture,async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-drive-controls.tsx"></script>'));
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  for(const [variant,viewport] of [['desktop',{width:1220,height:760}],['portrait',{width:390,height:844}],['landscape',{width:844,height:390}]]){
    if(process.env.DASH_VARIANT&&process.env.DASH_VARIANT!==variant)continue;
    const page=await browser.newPage({viewport,hasTouch:variant!=='desktop',locale:'ja-JP'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(40000);
    await page.clock.install();
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+fixture+'?zones',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.driveRoom?.world?.started);
    await page.getByTestId('rpg-world-3d').waitFor();
    const meter=page.getByTestId('earth-road-speed');
    const x=()=>page.evaluate(()=>window.driveRoom.world.roadVehicle.x);
    const step=async(ms,limit,actual)=>{
      await page.clock.runFor(ms);
      assert.equal(await meter.getAttribute('data-limit-kmh'),String(limit));
      assert.equal(await meter.getAttribute('data-speed-kmh'),String(actual));
    };
    const click=(name)=>page.getByRole('button',{name,exact:true}).click();
    await click('自動車を出す');assert.equal(await meter.count(),0);
    await click('自動車に乗る');assert.equal(await meter.getAttribute('data-limit-kmh'),'60');
    const geom=await meter.boundingBox(),exit=await page.getByRole('button',{name:'自動車を降りる',exact:true}).boundingBox();
    const overlap=(a,b)=>a&&b&&Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>1;
    assert(geom&&geom.x>=0&&geom.y>=0&&geom.x+geom.width<=viewport.width&&geom.y+geom.height<=viewport.height);
    assert(!overlap(geom,exit),'dashboard and exit do not overlap');
    const visibleControl=(locator)=>locator.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    assert(await visibleControl(page.getByRole('button',{name:'自動車を降りる',exact:true})),'dismount must be visible without scrolling the compact shelf');
    assert(await visibleControl(meter),'dashboard is not clipped or covered');
    if(variant!=='desktop')assert(!overlap(geom,await page.getByRole('button',{name:'バーチャルスティック'}).boundingBox()));
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+180));
    const touch=variant==='desktop'?null:await page.context().newCDPSession(page);
    if(touch){
      const b=await page.getByRole('button',{name:'バーチャルスティック'}).boundingBox();
      const x=b.x+b.width/2,y=b.y+b.height/2;
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:b.y-8}]});
    }else await page.keyboard.down('w');
    await step(1550,60,60);assert(await x()<48);
    if(out)await page.screenshot({path:join(out,'road-dashboard-local-'+variant+'.png')});
    await step(3370,120,120);assert(await x()>48&&await x()<176);
    if(out)await page.screenshot({path:join(out,'road-dashboard-motorway-'+variant+'.png')});
    await step(3000,60,60);assert(await x()>176&&await x()<235);
    if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); else await page.keyboard.up('w');
    await page.clock.runFor(1500);
    assert.equal(await meter.getAttribute('data-speed-kmh'),'0');
    await click('自動車を降りる');assert.equal(await meter.count(),0);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS '+variant+': actual mounted RPG, zone cap transitions, readable dashboard/touch geometry, no dashboard on foot');
  }
}finally{await browser?.close();await server?.close();}
