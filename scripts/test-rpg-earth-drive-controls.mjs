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
  const variant=process.env.EARTH_CAR_COMPACT;
  const viewport=variant==='portrait'?{width:390,height:844}:variant==='1'?{width:844,height:390}:{width:1220,height:760};
  const page=await browser.newPage({viewport,hasTouch:Boolean(variant),locale:'ja-JP'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(45000);
  await page.clock.install();
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+fixture,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.driveRoom?.world?.started);
  await page.locator('[data-testid="rpg-world-3d"]').waitFor();
  const car=()=>page.evaluate(()=>window.driveRoom.world.roadVehicle);
  const speed=page.getByTestId('earth-road-speed');
  const pace=async()=>Number(await speed.getAttribute('data-speed-kmh'));
  assert.equal(await speed.count(),0);

  await page.getByRole('button',{name:'自動車を出す',exact:true}).click();
  assert.equal(await speed.count(),0,'A parked unoccupied car has no instrument');
  await page.getByRole('button',{name:'自動車に乗る',exact:true}).click();
  assert.equal(await pace(),0);
  const hud=await speed.boundingBox(),exit=await page.getByRole('button',{name:'自動車を降りる',exact:true}).boundingBox();
  const overlaps=(a,b)=>a&&b&&Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>1;
  assert(hud&&exit&&hud.x>=0&&hud.y>=0&&hud.x+hud.width<=viewport.width&&hud.y+hud.height<=viewport.height);
  assert(!overlaps(hud,exit),'Speedometer never overlays the exit button');
  if(variant){const steer=await page.getByRole('button',{name:'バーチャルスティック'}).boundingBox();assert(!overlaps(hud,steer),'Speedometer never overlays steering');}
  assert.equal((await car()).heading,1,'Vehicle starts facing down the east–west road');
  // Control simulation time for the coast/brake measurements. A busy CI
  // worker can deliver RAF and Playwright RPCs late, or pause for longer
  // than the real background guard, neither of which is a coast distance.
  const idleBefore=await car();
  const deadline=await page.evaluate(()=>Date.now()+150);
  // Optional regression injection delays only the Node→browser pause RPC,
  // before any driving input. It reproduces the exact busy-worker race.
  const rpcDelay=Number(process.env.EARTH_DRIVE_CLOCK_RPC_DELAY_MS||0);
  if(rpcDelay>0)await new Promise(resolve=>setTimeout(resolve,rpcDelay));
  let recoveredClockRace=false;
  try {
    await page.clock.pauseAt(deadline);
  } catch(error) {
    if(!String(error).includes('Cannot fast-forward to the past'))throw error;
    // Playwright pauses the real-time timer before checking the requested
    // absolute timestamp. Read the now-paused clock, rather than reusing the
    // stale value or resuming an uncontrolled simulation.
    recoveredClockRace=true;
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+150));
  }
  if(rpcDelay>=300)assert(recoveredClockRace,'Delayed pause RPC must exercise the old race');
  const frozen=await page.evaluate(()=>[Date.now(),performance.now()]);
  await page.waitForTimeout(100);
  assert.deepEqual(await page.evaluate(()=>[Date.now(),performance.now()]),frozen,'Simulation clock stays paused across real RPC delays');
  assert.equal((await car()).x,idleBefore.x,'Clock preparation must not move the parked vehicle');
  assert.equal(await pace(),0,'Clock preparation must not accelerate the parked vehicle');
  console.log('Controlled vehicle clock paused; recovered stale deadline:',recoveredClockRace);
  await page.keyboard.down('w');
  await page.clock.runFor(1050);
  const forward=(await car()).x;
  assert((await pace())>=43,'Full W reaches the increased cruising pace');
  if(out)await page.screenshot({path:join(out,'earth-car-speed-'+(variant||'pc')+'.png')});
  assert(forward>=9.5,`Holding W must accelerate (x=${forward})`);
  await page.keyboard.up('w');
  await page.clock.runFor(1150);
  const coast=(await car()).x;
  assert.equal(await pace(),0);
  assert(coast>forward && coast-forward<=5,`Releasing W coasts briefly then stops (released=${forward}, stopped=${coast})`);
  await page.clock.runFor(500);
  assert.equal((await car()).x,coast);
  await page.keyboard.down('s');
  await page.clock.runFor(750);
  const brake=(await car()).x;
  assert((await pace())<0&&await speed.getByText('R',{exact:true}).isVisible());
  assert(brake<coast-2,`Holding S must reverse (brake=${brake}, start=${coast})`);
  await page.keyboard.down('Space');
  await page.clock.runFor(320);
  const braked=(await car()).x;
  assert.equal(await pace(),0);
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
  assert.equal(await pace(),0);
  await page.waitForTimeout(800);
  assert.equal((await car()).x,blurred,'Blur clears throttle and momentum');
  await page.keyboard.up('w');
  const viewBefore=await page.locator('.rpg-turn-controls span').textContent();
  const turnStart=await car();
  await page.keyboard.down('w');await page.keyboard.down('d');
  // A small yaw change can precede the first measurable lateral step.
  // Wait for both signals while both keys are still held, then verify the real path.
  await page.waitForFunction(s=>{
    const c=window.driveRoom.world.roadVehicle,yaw=s.yaw??s.heading;
    return c.yaw>yaw+.08&&c.yaw<yaw+.65&&Math.abs(c.z-s.z)>0.01;
  },turnStart);
  await page.keyboard.up('d');await page.keyboard.up('w');
  assert.equal(await page.locator('.rpg-turn-controls span').textContent(),viewBefore,'Car yaw never snaps the manually controlled camera');
  assert(Math.abs((await car()).z-turnStart.z)>0.01,'Steered motion is not locked to X');
  if(out)await page.screenshot({path:join(out,'earth-car-3d-steer.png')});
  await page.waitForTimeout(1250);
  const stick=page.getByRole('button',{name:'バーチャルスティック'});
  const r=await stick.boundingBox();assert(r);
  const stickStart=await car();
  const tx=r.x+r.width*.67,ty=r.y+r.height*.24;
  const touch=variant?await page.context().newCDPSession(page):null;
  assert.equal(await stick.getAttribute('data-steering-only'),'true');
  if(touch){
    const pedal=await page.getByTestId('earth-road-pedal-accelerator').boundingBox();assert(pedal);
    assert(pedal.x>tx&&pedal.x+pedal.width<=viewport.width,'the accelerator is to the right of the steering thumb');
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tx,y:ty,id:11}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tx,y:ty,id:11},{x:pedal.x+pedal.width/2,y:pedal.y+pedal.height/2,id:12}]});
  }else{await page.keyboard.down('w');await page.mouse.move(tx,ty);await page.mouse.down();}
  await page.waitForFunction(s=>{const c=window.driveRoom.world.roadVehicle;return Math.hypot(c.x-s.x,c.z-s.z)>.14&&c.yaw!==s.yaw;},stickStart);
  if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else{await page.mouse.up();await page.keyboard.up('w');}
  await page.waitForTimeout(1250);
  await page.getByRole('button',{name:'自動車を降りる',exact:true}).click();
  assert.equal((await car()).riderId,undefined);
  assert.equal(await speed.count(),0);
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
