import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const baseline=process.env.LAB_CAMERA_BASELINE==='1';
const output=process.env.QA_OUTPUT;
const silent=Buffer.alloc(44+2000);
silent.write('RIFF');silent.writeUInt32LE(silent.length-8,4);silent.write('WAVEfmt ',8);
silent.writeUInt32LE(16,16);silent.writeUInt16LE(1,20);silent.writeUInt16LE(1,22);
silent.writeUInt32LE(8000,24);silent.writeUInt32LE(16000,28);silent.writeUInt16LE(2,32);silent.writeUInt16LE(16,34);
silent.write('data',36);silent.writeUInt32LE(2000,40);
if(output)await mkdir(output,{recursive:true});
let browser,vite;
try{
 const original=baseline?execFileSync('git',['show','6de651773bc92592a90f7415dc42fdf0541ee07d:src/rpg/WorldScene3D.tsx'],{encoding:'utf8'}).
  replace('camera.lookAt(subject);',"camera.lookAt(subject);renderer.domElement.dataset.labBaselineDistance=camera.position.distanceTo(subject).toFixed(3);"):null;
 vite=await createServer({cacheDir:'tmp/vite-code-lab-camera',appType:'custom',logLevel:'error',
  optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react','blockly','blockly/core','blockly/msg/ja','blockly/msg/en']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'lab-camera-entry',enforce:'pre',
  load(id){if(original&&id.endsWith('/src/rpg/WorldScene3D.tsx'))return original;},
  configureServer(s){
   s.middlewares.use('/__lab_camera',async(req,res)=>{
    res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/__lab_camera','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-drive-controls.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/__lab_camera';
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const touch of baseline?[false]:[false,true]){
  const context=await browser.newContext({viewport:touch?{width:844,height:390}:{width:1440,height:900},hasTouch:touch,locale:'ja-JP'});
  await context.route('**/*',r=>{
   const req=r.request();
   if(!req.url().startsWith(new URL(url).origin+'/'))return r.abort();
   // The sparse test fixture deliberately omits all production audio.
   if(req.resourceType()==='media'||/\.(?:mp3|ogg|wav|m4a|opus)$/i.test(new URL(req.url()).pathname))return r.fulfill({contentType:'audio/wav',body:silent});
   return r.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(35000);
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('browser exception',e.message)});
  await page.goto(url);
  await page.waitForFunction(()=>window.driveRoom?.world?.started);
  await page.getByRole('button',{name:'Code Lab',exact:true}).click();
  const lab=page.getByRole('dialog',{name:'Code Lab'});
  await lab.waitFor().catch(async e=>{console.error('LAB_BODY',(await page.locator('body').innerText()).slice(0,1800));throw e;});
  const button=(name,scope=lab)=>scope.getByRole('button',{name,exact:true});
  const press=(node)=>touch?node.tap():node.click();
  const preview=lab.locator('.code-lab-preview');
  const canvas=preview.locator('canvas[data-testid="rpg-world-3d"]');
  const workspace=lab.getByTestId('code-lab-workspace');
  const val=(key)=>canvas.getAttribute('data-'+key);
  const readMain=()=>page.evaluate(()=>{const p=window.driveRoom.world.players.local.position3D;return [p.x,p.y,p.z];});
  const mainBefore=await readMain();
  const run=async(name)=>{
   await press(button('見本'));
   await press(lab.locator('.code-lab-lesson-list').getByRole('button',{name,exact:true}));
   // An explicitly chosen published example, same block content as the player's image.
   await lab.getByLabel('実行速度').selectOption('4');
   await press(button('実行'));
   await lab.locator('.code-lab-runtime-state.state-done').waitFor();
   if(touch){const show=button('ワールドを見る');if(await show.isVisible())await press(show);}
   await canvas.waitFor();
   await page.waitForFunction(()=>Number(document.querySelector('.code-lab-preview canvas[data-testid="rpg-world-3d"]')?.dataset.gakuroids)>0);
   if(!baseline)assert.equal(await val('lab-camera-target'),'player','A running program does not move the camera anchor to the Gakuroid');
  };
  await run('作業小屋の床');
  if(baseline){
   const distance=+(await val('lab-baseline-distance'));
   console.log('BASELINE workshop floor camera distance:',distance);
   assert(distance<2,'Old corner-hit behavior should place the camera very close to the model');
   if(output)await page.screenshot({path:output+'/lab-camera-before.png'});
   await context.close();continue;
  }
  assert(+(await val('lab-camera-distance'))>=3);
  const before=await val('lab-camera');
  const bounds=await canvas.boundingBox();assert(bounds);
  const point={x:bounds.x+bounds.width*.52,y:bounds.y+bounds.height*.42};
  if(touch){
   const cdp=await context.newCDPSession(page);
   const touchEvent=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
   await touchEvent('touchStart',[{...point,id:0}]);
   await touchEvent('touchMove',[{x:point.x+55,y:point.y+10,id:0}]);
   await touchEvent('touchEnd',[]);
   await page.waitForFunction(prev=>document.querySelector('.code-lab-preview canvas')?.dataset.labCamera!==prev,before);
   const dragged=await val('lab-camera');
   await touchEvent('touchStart',[{x:point.x-20,y:point.y,id:0},{x:point.x+20,y:point.y,id:1}]);
   await touchEvent('touchMove',[{x:point.x-40,y:point.y,id:0},{x:point.x+40,y:point.y,id:1}]);
   await touchEvent('touchEnd',[]);
   await page.waitForFunction(prev=>document.querySelector('.code-lab-preview canvas')?.dataset.labCamera!==prev,dragged);
  }else{
   await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x+90,point.y+20,{steps:8});await page.mouse.up();
   await page.waitForFunction(prev=>document.querySelector('.code-lab-preview canvas')?.dataset.labCamera!==prev,before);
   const dragged=await val('lab-camera');
   await page.mouse.wheel(0,190);
   await page.waitForFunction(prev=>document.querySelector('.code-lab-preview canvas')?.dataset.labCamera!==prev,dragged);
   const orbit=await val('lab-camera'),area=await workspace.boundingBox();assert(area);
   await page.mouse.move(area.x+area.width*.72,area.y+area.height*.67);await page.mouse.down();
   await page.mouse.move(area.x+area.width*.75,area.y+area.height*.73,{steps:5});await page.mouse.up();
   assert.equal(await val('lab-camera'),orbit,'Blockly pointer gestures must not orbit the preview');
  }
  await press(preview.locator('[data-lab-camera-zoom="out"]'));
  await press(preview.locator('[data-lab-camera-reset]'));
  await page.waitForFunction(prev=>document.querySelector('.code-lab-preview canvas')?.dataset.labCamera===prev,before);
  if(output)await page.screenshot({path:output+'/lab-camera-'+(touch?'touch':'pc')+'.png'});
  await press(button('2D',preview));await canvas.waitFor({state:'detached'});
  await press(button('3D',preview));await canvas.waitFor();
  await page.waitForFunction(()=>document.querySelector('.code-lab-preview canvas')?.dataset.labCameraTarget==='player');
  assert(+(await val('lab-camera-distance'))>=3);
  if(!touch){
   for(const example of ['正方形の花壇','木造の見張り塔']){
    await run(example);assert(+(await val('lab-camera-distance'))>=3);
   }
  }
  assert.deepEqual(await readMain(),mainBefore);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS Code Lab real RPG entry',touch?'touch: drag, pinch and reset':'PC: workshop floor, flower bed, tower, drag and wheel','2D/3D, no main movement');
 }
}finally{await browser?.close();await vite?.close();}
