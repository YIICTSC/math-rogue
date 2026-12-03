import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const fixture='/__earth_drive';
const out=process.env.QA_OUTPUT; if(out)await mkdir(out,{recursive:true});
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
  const page=await browser.newPage({viewport:process.env.EARTH_CAR_COMPACT==='1'?{width:844,height:390}:{width:1220,height:760},hasTouch:process.env.EARTH_CAR_COMPACT==='1',locale:'ja-JP'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(45000);
  await page.clock.install();
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+fixture,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.driveRoom?.world?.started);
  await page.locator('[data-testid="rpg-world-3d"]').waitFor();
  const car=()=>page.evaluate(()=>window.driveRoom.world.roadVehicle);
  await page.getByRole('button',{name:'自動車を出す',exact:true}).click();
  await page.getByRole('button',{name:'自動車に乗る',exact:true}).click();
  assert.equal((await car()).heading,1,'Vehicle starts facing down the east–west road');
  // Control simulation time for the coast/brake measurements. A busy CI
  // worker can deliver RAF and Playwright RPCs late, or pause for longer
  // than the real background guard, neither of which is a coast distance.
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+150));
  await page.keyboard.down('w');
  await page.clock.runFor(1050);
  const forward=(await car()).x;
  assert(forward>=9.5,`Holding W must accelerate (x=${forward})`);
  await page.keyboard.up('w');
  await page.clock.runFor(1150);
  const coast=(await car()).x;
  assert(coast>forward && coast-forward<=5,`Releasing W coasts briefly then stops (released=${forward}, stopped=${coast})`);
  await page.clock.runFor(500);
  assert.equal((await car()).x,coast);
  await page.keyboard.down('s');
  await page.clock.runFor(750);
  const brake=(await car()).x;
  assert(brake<coast-2,`Holding S must reverse (brake=${brake}, start=${coast})`);
  await page.keyboard.down('Space');
  await page.clock.runFor(320);
  const braked=(await car()).x;
  assert(brake>braked&&brake-braked<1,`Space applies short progressive braking (brake=${brake}, stopped=${braked})`);
  await page.clock.runFor(400);
  assert.equal((await car()).x,braked,'Space holds even while throttle is held');
  assert.equal((await car()).heading,1,'Reverse does not flip the car');
  await page.keyboard.up('s');
  await page.keyboard.up('Space');
  await page.clock.resume();
  const old=await car();
  await page.keyboard.down('w');
  await page.waitForFunction(x=>window.driveRoom.world.roadVehicle.x>x,old.x,{timeout:8000});
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  const blurred=(await car()).x;
  await page.waitForTimeout(800);
  assert.equal((await car()).x,blurred,'Blur clears throttle and momentum');
  await page.keyboard.up('w');
  const viewBefore=await page.locator('.rpg-turn-controls span').textContent();
  const turnStart=await car();
  await page.keyboard.down('w');await page.keyboard.down('d');
  await page.waitForFunction(s=>{const c=window.driveRoom.world.roadVehicle;return c.yaw>s+.08&&c.yaw<s+.65;},turnStart.yaw??turnStart.heading);
  await page.keyboard.up('d');await page.keyboard.up('w');
  assert.equal(await page.locator('.rpg-turn-controls span').textContent(),viewBefore,'Car yaw never snaps the manually controlled camera');
  assert(Math.abs((await car()).z-turnStart.z)>0.01,'Steered motion is not locked to X');
  if(out)await page.screenshot({path:join(out,'earth-car-3d-steer.png')});
  await page.waitForTimeout(1250);
  const stick=page.getByRole('button',{name:'バーチャルスティック'});
  const r=await stick.boundingBox();assert(r);
  const stickStart=await car();
  await page.mouse.move(r.x+r.width*.67,r.y+r.height*.24);await page.mouse.down();
  await page.waitForFunction(s=>{const c=window.driveRoom.world.roadVehicle;return Math.hypot(c.x-s.x,c.z-s.z)>.14&&c.yaw!==s.yaw;},stickStart);
  await page.mouse.up();
  await page.waitForTimeout(1250);
  await page.getByRole('button',{name:'自動車を降りる',exact:true}).click();
  assert.equal((await car()).riderId,undefined);
  const walker=await page.evaluate(()=>window.driveRoom.world.players.local.position3D);
  await page.keyboard.down('w');
  await page.waitForFunction(r=>{const p=window.driveRoom.world.players.local.position3D;return Math.hypot(p.x-r.x,p.z-r.z)>.1;},walker);
  await page.keyboard.up('w');
  assert.deepEqual(errors,[]);
  console.log('PASS: 3D Earth vehicle placement, W held acceleration, coast, reverse, Space braking, custom camera, blur safety, virtual stick and dismount');
}finally{
  await browser?.close();
  await server?.close();
}
