import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const output=process.env.QA_OUTPUT;
const silent=Buffer.alloc(44+2000);
silent.write('RIFF');silent.writeUInt32LE(silent.length-8,4);silent.write('WAVEfmt ',8);
silent.writeUInt32LE(16,16);silent.writeUInt16LE(1,20);silent.writeUInt16LE(1,22);
silent.writeUInt32LE(8000,24);silent.writeUInt32LE(16000,28);silent.writeUInt16LE(2,32);silent.writeUInt16LE(16,34);
silent.write('data',36);silent.writeUInt32LE(2000,40);
if(output)await mkdir(output,{recursive:true});
let browser,vite;
try{
 vite=await createServer({cacheDir:'tmp/vite-code-lab-relative',appType:'custom',logLevel:'error',
  optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react','blockly','blockly/core','blockly/msg/ja','blockly/msg/en']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'lab-camera-entry',enforce:'pre',
  configureServer(s){
   s.middlewares.use('/__lab_relative',async(req,res)=>{
    res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/__lab_relative','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-drive-controls.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/__lab_relative';
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const touch of [false,true]){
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
  const run=async(name,block)=>{
   await press(button('見本'));
   await press(lab.locator('.code-lab-lesson-list').getByRole('button',{name,exact:true}));
   await workspace.getByText(block,{exact:true}).first().waitFor({state:'attached'});
   await lab.getByLabel('実行速度').selectOption('4');
   await press(button('実行'));
   await lab.locator('.code-lab-runtime-state.state-done').waitFor();
   if(touch){const show=button('ワールドを見る');if(await show.isVisible())await press(show);}
   await canvas.waitFor();
   await page.waitForFunction(()=>Number(document.querySelector('.code-lab-preview canvas[data-testid="rpg-world-3d"]')?.dataset.gakuroids)>0);
  };
  const examples=[
   ['作業小屋の床','まえに1マス'],
   ['正方形の花壇','右をむく'],
   ['木造の見張り塔','上に1段'],
   ['作業小屋の床：世界のXYZ','線を引く（始点・終点・素材）'],
  ];
  await run(...examples[0]);
  const before=await val('lab-camera');
  const bounds=await canvas.boundingBox();assert(bounds);
  const point={x:bounds.x+bounds.width*.52,y:bounds.y+bounds.height*.42};
  if(touch){
   const cdp=await context.newCDPSession(page);
   for(const [type,n] of [['touchStart',0],['touchMove',52],['touchEnd',null]])
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:n===null?[]:[{x:point.x+n,y:point.y,id:0}]});
  }else{
   await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x+90,point.y+20,{steps:8});await page.mouse.up();
  }
  await page.waitForFunction(prev=>document.querySelector('.code-lab-preview canvas')?.dataset.labCamera!==prev,before);
  if(output)await page.screenshot({path:output+'/lab-relative-'+(touch?'touch':'pc')+'.png'});
  for(const example of touch?[examples[1]]:examples.slice(1))await run(...example);
  const guide=lab.locator('.code-lab-xyz-guide');
  assert.equal(await guide.count(),0,'Do not show fixed axes in beginner relative examples');
  await press(button('教材'));
  await press(button('2'));
  await press(lab.locator('.code-lab-lesson-list').getByRole('button',{name:/^作業小屋の床：世界のXYZ/}));
  const intro=page.getByRole('dialog',{name:'XYZは、場所を表す3つの数字',exact:true});
  assert.equal(await intro.count(),0);
  await press(button('XYZの図解を見る'));
  await intro.getByText(/黄色の点/).waitFor();
  await press(intro.getByRole('button',{name:'教材に戻る'}));
  await guide.waitFor();
  for(const text of ['X：横・東へ','Y：奥行き・北へ','Z：高さ・上へ']){
   assert.equal(await guide.getByText(text,{exact:true}).count(),1);
  }
  // Landscape phones intentionally put instructions in a scrollable header, not beneath the editor.
  await guide.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>{
   const node=document.querySelector('.code-lab-xyz-guide');
   if(!node)return false;
   const rect=node.getBoundingClientRect(), parent=node.parentElement.getBoundingClientRect();
   return rect.width>0&&rect.height>0&&rect.left>=0&&rect.right<=innerWidth&&
    rect.top>=Math.max(0,parent.top)-2&&rect.bottom<=Math.min(innerHeight,parent.bottom)+2;
  });
  if(output&&!touch)await page.screenshot({path:output+'/lab-relative-xyz-pc.png'});
  assert.deepEqual(await readMain(),mainBefore);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS Code Lab relative examples and visible labeled XYZ lesson, real RPG entry:',touch?'touch':'PC');
 }
}finally{await browser?.close();await vite?.close();}
