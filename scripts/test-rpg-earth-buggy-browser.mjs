import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const fixture='/__earth_buggy';
const out=process.env.QA_OUTPUT; if(out)await mkdir(out,{recursive:true});
let browser,server;
try {
 server=await createServer({cacheDir:'tmp/vite-earth-buggy',publicDir:'public',appType:'custom',logLevel:'error',
   optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
   server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'buggy-test',configureServer(s){
    s.middlewares.use(fixture,async(_req,res)=>{
     res.setHeader('Content-Type','text/html');
     res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-buggy-controls.tsx"></script>'));
    });
   }}]});
 await server.listen();
 const url='http://127.0.0.1:'+server.httpServer.address().port+fixture;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader','--num-raster-threads=1']});
 for(const [mode,viewport] of [['pc',{width:1220,height:760}],['touch',{width:844,height:390}],['2d',{width:1000,height:700}]]){
  if(process.env.EARTH_BUGGY_CASE&&process.env.EARTH_BUGGY_CASE!==mode)continue;
  const context=await browser.newContext({viewport,hasTouch:mode==='touch',locale:'ja-JP'});
  try{
   await context.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/))/,route=>route.abort());
   const page=await context.newPage();page.setDefaultTimeout(40000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const car=()=>page.evaluate(()=>window.buggyRoom.world.roadVehicle);
   const hit=loc=>mode==='touch'?loc.tap():loc.click();
   const button=name=>page.getByRole('button',{name,exact:true});
   const buggy=page.getByTestId('earth-place-buggy'),dock=page.getByTestId('earth-road-vehicle'),speed=page.getByTestId('earth-road-speed');
   const pace=async()=>Number(await speed.getAttribute('data-speed-kmh'));
   if(mode==='pc')await page.clock.install();
   await page.goto(url+(mode==='2d'?'?2d':''),{waitUntil:'commit'});
   await page.waitForFunction(()=>window.buggyRoom?.world?.started);
   if(mode!=='2d')await page.getByTestId('rpg-world-3d').waitFor();
   else await page.locator('canvas.rpg-canvas').waitFor();
   await buggy.waitFor();
   if(mode==='pc'){
    await button('自動車を出す').click();
    await button('自動車に乗る').click();
    assert.equal(await dock.getAttribute('data-vehicle-kind'),'road');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>window.buggyRoom.world.roadVehicle.x>=8);
    await page.waitForFunction(()=>document.querySelector('[data-testid=earth-road-speed]').dataset.speedKmh==='0');
    assert((await car()).x<9,'Original road car cannot enter open ground');
    await page.keyboard.up('w');
    await button('自動車を降りる').click();await button('自動車をしまう').click();
   }
   await hit(buggy);
   assert.equal(await dock.getAttribute('data-vehicle-kind'),'buggy');
   await hit(button('バギーに乗る'));
   assert.equal((await car()).kind,'buggy');assert.equal((await car()).heading,1);
   assert.equal(await speed.getAttribute('aria-valuemax'),'60','mapped paved road uses the full local-road limit');
   const canvas=page.locator('canvas[data-dimension=earth]');
   if(mode!=='2d'){
    const seated=id=>page.locator('canvas[data-earth-buggy-driver=protagonist][data-earth-buggy-protagonist='+id+']').waitFor();
    await seated('elementary-warrior');
    if(mode==='pc'){
     await page.evaluate(()=>window.setBuggyTestProtagonist('magic'));
     await seated('magic-akari');
     await hit(button('カメラ切替'));
     await page.locator('canvas[data-camera-mode=first-person][data-earth-buggy-driver=hidden]').waitFor();
     await hit(button('カメラ切替'));
     await seated('magic-akari');
    }
   }
   if(mode==='2d'){
    const from=await car();
    for(let i=0;i<9;i++){await page.keyboard.press('ArrowRight');await page.waitForTimeout(140);}
    const result=await car();
    assert(result.x>=9.5&&result.z===from.z,'Actual 2D key route enters grass');
    assert.equal(await speed.getAttribute('data-limit-kmh'),'29');
    assert.equal(await page.evaluate(()=>window.buggyRoom.world.players.local.position3D.surface2D),true);
    const gas=await page.getByTestId('earth-road-pedal-accelerator').boundingBox();assert(gas);
    await page.mouse.move(gas.x+gas.width*.5,gas.y+gas.height*.5);
    await page.mouse.down();
    try{await page.waitForFunction(x=>window.buggyRoom.world.roadVehicle.x>x+.2,result.x);}
    finally{await page.mouse.up();}
    await page.waitForFunction(()=>document.querySelector('[data-testid=earth-road-speed]').dataset.speedKmh==='0');
    assert.equal(await page.evaluate(()=>window.buggyRoom.world.players.local.position3D.surface2D),true);

    if(out)await page.screenshot({path:join(out,'earth-buggy-2d.png')});
   }else if(mode==='touch'){
    const stick=page.getByRole('button',{name:'バーチャルスティック'}),r=await stick.boundingBox();assert(r);
    const cdp=await context.newCDPSession(page);
    const steeringX=r.x+r.width*.5,steeringY=r.y+r.height*.12;
    const gas=await page.getByTestId('earth-road-pedal-accelerator').boundingBox();
    const brake=await page.getByTestId('earth-road-pedal-brake').boundingBox();assert(brake&&gas);
    assert(gas.x>viewport.width/2&&gas.y>viewport.height/2&&gas.x+gas.width<=viewport.width);
    const camera=page.getByRole('button',{name:'視点を水平に戻す',exact:true});
    const cameraBox=await camera.boundingBox();assert(cameraBox);
    assert(cameraBox.y+cameraBox.height<=Math.min(brake.y,gas.y),'camera reset is above both pedals');
    assert(await camera.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
    const throttle={x:gas.x+gas.width*.5,y:gas.y+gas.height*.5,id:1};
    const beforeVertical=await car();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:steeringX,y:steeringY,id:3}]});
    await page.waitForTimeout(325);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.deepEqual(await car(),beforeVertical,'Vertical stick movement is not throttle');
    assert(brake.x>=0&&brake.y>=0&&brake.x+brake.width<=viewport.width&&brake.y+brake.height<=viewport.height);
    assert(await dock.evaluate(e=>{
     const shelf=e.parentElement.getBoundingClientRect();
     return [...e.querySelectorAll('button,[role=meter]')].every(el=>{
      const rect=el.getBoundingClientRect(),top=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
      return rect.left>=shelf.left&&rect.right<=shelf.right+.1&&rect.top>=shelf.top&&rect.bottom<=shelf.bottom+.1&&el.contains(top);
     });
    }),'Meter, exit and stop controls are on-screen without scrolling or overlap');
    const stop={x:brake.x+brake.width*.5,y:brake.y+brake.height*.5,id:2};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[throttle]});
    try{
     await page.waitForFunction(()=>window.buggyRoom.world.roadVehicle.x>10);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[throttle,stop]});
     await page.waitForFunction(()=>document.querySelector('[data-testid=earth-road-speed]').dataset.speedKmh==='0');
     const stopped=await car();
     await page.waitForTimeout(420);
     assert.deepEqual(await car(),stopped,'Holding touch quick stop beats a second held throttle finger');
    }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    // With both pedals previously held, arm reverse with a clean brake press,
    // then press again from rest. Never reverse while the first press is held.
    const beforeReverse=await car();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stop]});
    await page.waitForTimeout(220);
    assert.deepEqual(await car(),beforeReverse);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stop]});
    try{
     await page.waitForFunction(x=>window.buggyRoom.world.roadVehicle.x<x-.15,beforeReverse.x);
     assert((await pace())<0,'Second brake press after stopping selects reverse');
    }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    await page.waitForFunction(()=>document.querySelector('[data-testid=earth-road-speed]').dataset.speedKmh==='0');
    const beforeRelease=await car();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[throttle]});
    try{await page.waitForFunction(oldX=>window.buggyRoom.world.roadVehicle.x>oldX+.2,beforeRelease.x);}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    await page.waitForFunction(()=>document.querySelector('[data-testid=earth-road-speed]').dataset.speedKmh==='0');
    if(out)await page.screenshot({path:join(out,'earth-buggy-touch.png')});
   }else{
    // Keep real keyboard routing; freeze the test clock so frame pacing cannot affect exact braking.
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+150));
    await page.keyboard.down('w');await page.clock.runFor(1300);
    assert((await car()).x>13&&await pace()===29,'Actual throttle crosses grass at its separate pace');
    assert.equal(await speed.getAttribute('data-limit-kmh'),'29');
    const atBrake=(await car()).x;
    await page.keyboard.down('Space');await page.clock.runFor(350);
    const stopped=(await car()).x;
    assert(stopped>=atBrake&&stopped-atBrake<1.3&&await pace()===0);
    await page.clock.runFor(400);assert.equal((await car()).x,stopped);
    await page.keyboard.up('Space');await page.clock.runFor(1500);await page.keyboard.up('w');
    assert((await car()).x>=21&&(await car()).x<=21.511&&await pace()===0,'Cannot accelerate into the water strip');
    if(out)await page.screenshot({path:join(out,'earth-buggy-water.png')});
    await page.keyboard.down('s');await page.clock.runFor(4800);
    await page.keyboard.down('Space');await page.clock.runFor(220);
    await page.keyboard.up('s');await page.keyboard.up('Space');
    assert((await car()).x<8&&await pace()===0,'Buggy can return to paved road');
    await page.clock.resume();
   }
   await hit(button('バギーを降りる'));assert.equal((await car()).riderId,undefined);
   assert.equal(await speed.count(),0);
   if(mode!=='2d'){
    await page.locator('canvas[data-earth-buggy-driver=hidden]').waitFor();
    assert.equal(await canvas.getAttribute('data-earth-buggy-protagonist'),'');
   }
   await hit(button('バギーをしまう'));assert.equal(await car(),undefined);
   if(mode==='pc'){
    await button('自動車を出す').click();
    assert.equal(await dock.getAttribute('data-vehicle-kind'),'road');
    assert.equal((await car()).kind,undefined);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS Earth RPG UI '+mode+': choice, legitimate off-road travel, local control, exit and stow');
  }finally{await context.close();}
 }
}finally{await browser?.close();await server?.close();}
