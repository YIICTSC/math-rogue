import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const fixture='/__earth_drive';
let browser,server;
try {
  server=await createServer({cacheDir:'tmp/vite-earth-drive',publicDir:false,appType:'custom',logLevel:'error',
    optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'road-drive-test',configureServer(s){
      s.middlewares.use(fixture,async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta charset="utf-8"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-drive-controls.tsx"></script>'));
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1040,height:680},locale:'ja-JP'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(45000);
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+fixture,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.driveRoom?.world?.started);
  await page.locator('[data-testid="rpg-world-3d"]').waitFor();
  const car=()=>page.evaluate(()=>window.driveRoom.world.roadVehicle);
  await page.getByRole('button',{name:'自動車を出す',exact:true}).click();
  await page.getByRole('button',{name:'自動車に乗る',exact:true}).click();
  assert.equal((await car()).heading,1,'Vehicle starts facing down the east–west road');
  await page.keyboard.down('w');
  await page.waitForFunction(()=>window.driveRoom.world.roadVehicle.x>=9.5,undefined,{timeout:8000});
  const forward=(await car()).x;
  await page.keyboard.up('w');
  await page.waitForTimeout(1150);
  const coast=(await car()).x;
  assert(coast>forward && coast-forward<=4,'Releasing W coasts briefly then stops');
  await page.waitForTimeout(500);
  assert.equal((await car()).x,coast);
  await page.keyboard.down('s');
  await page.waitForFunction(x=>window.driveRoom.world.roadVehicle.x<=x-2,coast,{timeout:8000});
  await page.keyboard.down('Space');
  const brake=(await car()).x;
  await page.waitForTimeout(550);
  assert.equal((await car()).x,brake,'Space brakes even while throttle is held');
  assert.equal((await car()).heading,1,'Reverse does not flip the car');
  await page.keyboard.up('s');
  await page.keyboard.up('Space');
  const old=await car();
  await page.keyboard.down('w');
  await page.waitForFunction(x=>window.driveRoom.world.roadVehicle.x>x,old.x,{timeout:8000});
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  const blurred=(await car()).x;
  await page.waitForTimeout(800);
  assert.equal((await car()).x,blurred,'Blur clears throttle and momentum');
  await page.keyboard.up('w');
  assert.deepEqual(errors,[]);
  console.log('PASS: 3D Earth vehicle placement, W held acceleration, coast, reverse, Space braking, and blur safety');
}finally{
  await browser?.close();
  await server?.close();
}
