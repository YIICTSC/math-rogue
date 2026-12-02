import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const file=`.rpg-desktop-controls-${process.pid}.tsx`;
let server,browser;
try {
  const source=await fs.readFile('scripts/test-rpg-mobile-browser.mjs','utf8');
  const fixture=source.match(/const fixture=`([\s\S]*?)`;\r?\nlet server/)[1];
  await fs.writeFile(file,fixture.replace('<RpgOnline player={player}', '<RpgOnline initialIntent="solo" player={player}'));
  server=await createServer({cacheDir:'tmp/vite-desktop-controls-test',publicDir:false,appType:'custom',
    optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error',
    plugins:[{name:'rpg-desktop-controls-test',configureServer(s){
      s.middlewares.use('/desktop-controls',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await s.transformIndexHtml(req.url,`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><div id="root"></div><script type="module" src="/${file}"></script></body>`));
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
    '--no-sandbox','--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader',
  ]});
  const page=await browser.newPage({viewport:{width:1366,height:768},locale:'ja-JP'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(90000);
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/desktop-controls',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.room?.world?.started && window.room.world.players[window.room.selfId]);
  await page.evaluate(()=> {
    window.prepare();
    const p=window.room.world.players[window.room.selfId];
    p.life.bag.bucket=1;p.life.bag.water_bucket=1;p.life.bag.lava_bucket=1;
    window.room.emit();
  });
  await page.getByRole('button',{name:'2D / 3D',exact:true}).click();
  await page.locator('[data-testid="rpg-world-3d"]').waitFor();
  const camera=page.locator('.rpg-camera-controls');
  const materials=page.locator('.rpg-voxel-dock');
  const mouse=page.getByRole('button',{name:'マウス視点',exact:true});
  const reset=page.getByRole('button',{name:'視点を水平に戻す',exact:true});
  await mouse.waitFor();
  await page.getByRole('button',{name:'水を置く',exact:true}).waitFor();
  for(const [width,height] of [[1920,870],[1366,768],[1024,768],[1280,580]]){
    await page.setViewportSize({width,height});
    const c=await camera.boundingBox(),m=await materials.boundingBox();
    assert(c&&m&&c.y+c.height<=m.y-2,`${width}×${height}: camera overlaps construction controls`);
    await mouse.click({trial:true});
    await reset.click({trial:true});
    await materials.locator('.rpg-voxel-slots button').first().click({trial:true});
  }
  await page.setViewportSize({width:1366,height:768});
  await reset.click();
  const packets=()=>page.evaluate(()=>window.sent.filter(a=>a.type==='voxel-move'));
  const clear=()=>page.evaluate(()=>{window.sent.length=0;});
  await clear();
  await page.keyboard.down('w');
  await page.keyboard.down('w'); // auto-repeat is not a second physical press
  await page.waitForTimeout(150);
  await page.keyboard.up('w');
  assert((await packets()).length>0);
  assert((await packets()).every(a=>!a.groundDash&&!a.flightDash));
  await page.waitForTimeout(400);
  await clear();
  await page.keyboard.press('w');
  await page.waitForTimeout(100);
  await page.keyboard.down('Shift');
  await page.keyboard.down('W');
  await page.waitForFunction(()=>window.sent.some(a=>a.type==='voxel-move'&&a.groundDash===true));
  await page.keyboard.up('W');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(120);
  const stopped=(await packets()).length;
  await page.waitForTimeout(160);
  assert.equal((await packets()).length,stopped,'Releasing W stops the dash');
  await page.waitForTimeout(400);
  await clear();
  await page.evaluate(()=>{
    const event=type=>window.dispatchEvent(new KeyboardEvent(type,{key:'w',code:'KeyW',bubbles:true}));
    event('keydown');event('keyup');event('keydown');event('keyup');
  });
  await page.waitForFunction(()=>window.sent.some(a=>a.type==='voxel-move'&&a.groundDash===true));
  assert.deepEqual(errors,[]);
  console.log('PASS PC viewport HUD spacing and hit testing, physical W dash, repeat rejection, quick taps, and release.');
}finally{
  await browser?.close();
  await server?.close();
  await fs.rm(file,{force:true});
}
