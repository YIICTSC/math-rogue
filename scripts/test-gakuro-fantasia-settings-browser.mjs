import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const saveKey='gakuro-fantasia:save:v1',controlKey='gakuro-fantasia:controls:v1';
const startup={version:1,position:{x:0,z:22,yaw:0,pitch:-.1},view:'third'};
const opts={args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],executablePath:process.env.CHROMIUM_PATH||undefined};
const fixture='/fantasia-ui';
const server=await createServer({configFile:false,cacheDir:'tmp/vite-fantasia-settings-test',appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},
 server:{host:'127.0.0.1',port:4189,hmr:false,watch:null},plugins:[{name:'fantasia-settings-fixture',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await server.listen();browser=await chromium.launch(opts);
 const url='http://127.0.0.1:'+server.httpServer.address().port+fixture;
 const errors=[];
 const open=async (opts,language='JAPANESE',raw=null,failWrites=false)=>{
  const page=await browser.newPage(opts);page.setDefaultTimeout(18000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({saveKey,controlKey,startup,raw,failWrites})=>{
   if (!localStorage.getItem(saveKey)) localStorage.setItem(saveKey,JSON.stringify(startup));
   if (raw!==null&&!localStorage.getItem(controlKey)) localStorage.setItem(controlKey,raw);
   if(failWrites){
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){if(key===controlKey)throw new DOMException('blocked','SecurityError');return original.call(this,key,value);};
   }
  },{saveKey,controlKey,startup,raw,failWrites});
  await page.goto(url+'?locale='+language);
  return page;
 };
 const button=(page,name)=>page.getByRole('button',{name,exact:true});
 const canvas=page=>page.getByTestId('gakuro-fantasia-canvas');
 const field=page=>page.locator('.gf-world');
 const getPosition=page=>field(page).evaluate(node=>Object.fromEntries(['X','Z','Yaw','Pitch'].map(k=>[k,Number(node.dataset['fantasia'+k])])));
 const read=(page,key)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const modal=page=>page.getByRole('dialog');
 const control=async(page,label)=>await modal(page).getByRole('slider',{name:label}).inputValue();
 const value=async(page,label,press)=>{await modal(page).getByRole('slider',{name:label}).press(press);};
 const shots=process.env.FANTASIA_SHOTS;
 if(shots)await fs.mkdir(shots,{recursive:true});
 const shot=async(page,name)=>{if(shots)await page.screenshot({path:shots+'/'+name+'.png'});};
 const closeEnough=(a,b,t=.04)=>Math.abs(a-b)<=t;
 const drag=async (page,expectedYaw)=>{
  const from=await getPosition(page);
  await page.mouse.move(510,440);await page.mouse.down();await page.mouse.move(610,480,{steps:5});await page.mouse.up();
  await page.waitForFunction(yaw=>Math.abs(Number(document.querySelector('.gf-world').dataset.fantasiaYaw)-yaw)<.025,from.Yaw+expectedYaw);
  const to=await getPosition(page);return {yaw:to.Yaw-from.Yaw,pitch:to.Pitch-from.Pitch};
 };
 const pc=await open({viewport:{width:1200,height:760}});
 await button(pc,'続きから').click();await canvas(pc).waitFor();
 await pc.waitForFunction(()=>!!document.querySelector('.gf-world')?.dataset.fantasiaZ);
 const normal=await drag(pc,.46);
 assert(closeEnough(normal.yaw,.46)&&closeEnough(normal.pitch,-.164),JSON.stringify(normal));
 await pc.keyboard.down('w');
 await pc.waitForFunction(()=>Number(document.querySelector('.gf-world').dataset.fantasiaZ)<21.7);
 await pc.keyboard.press('Space');
 await pc.locator('[data-fantasia-grounded="false"]').waitFor();
 await pc.keyboard.press('Escape');await modal(pc).waitFor();
 assert(await button(pc,'探索を再開').evaluate(b=>document.activeElement===b));
 assert.equal(await pc.locator('.gf-play-layer').evaluate(e=>e.inert),true);
 const stopped=await getPosition(pc);
 await pc.waitForTimeout(780);
 assert.equal(await field(pc).getAttribute('data-fantasia-grounded'),'false','the airborne state is frozen while paused');
 assert.deepEqual(await getPosition(pc),stopped);
 await pc.keyboard.press('Space'); // Native focused resume button is activated by Space.
 await modal(pc).waitFor({state:'hidden'});
 await pc.waitForTimeout(220);
 await pc.keyboard.up('w');
 await pc.locator('[data-fantasia-grounded="true"]').waitFor();
 assert.deepEqual(await getPosition(pc),stopped);
 await button(pc,'一時停止').click();await modal(pc).waitFor();
 const saved=await read(pc,saveKey);
 await value(pc,/マウス感度/,'End');await value(pc,/タッチ視点感度/,'Home');
 await modal(pc).getByRole('checkbox',{name:'視点の上下を反転'}).check();
 assert.equal(await control(pc,/マウス感度/),'250');
 assert.equal(await control(pc,/タッチ視点感度/),'25');
 const stable=await getPosition(pc);
 await pc.keyboard.down('w');await pc.mouse.move(500,400);await pc.mouse.move(600,425);
 await pc.waitForTimeout(400);
 assert.deepEqual(await getPosition(pc),stable,'keyboard and drag cannot reach paused scene');
 assert.deepEqual(await read(pc,saveKey),saved,'settings save is independent');
 await pc.keyboard.up('w');
 await shot(pc,'fantasia-settings-desktop');
 await button(pc,'探索を再開').click();await modal(pc).waitFor({state:'hidden'});
 assert(await canvas(pc).evaluate(c=>document.activeElement===c));
 const altered=await drag(pc,1.15);
 assert(closeEnough(altered.yaw,1.15)&&closeEnough(altered.pitch,.410),JSON.stringify(altered));
 await button(pc,'保存').click();const moved=await read(pc,saveKey);
 await pc.reload();await button(pc,'続きから').click();await canvas(pc).waitFor();
 assert(closeEnough((await getPosition(pc)).Yaw,moved.position.yaw));
 await pc.keyboard.press('Escape');await modal(pc).waitFor();
 assert.equal(await control(pc,/マウス感度/),'250');
 assert(await modal(pc).getByRole('checkbox',{name:'視点の上下を反転'}).isChecked());
 await button(pc,'設定を初期化').click();
 assert.deepEqual(await read(pc,controlKey),{version:1,mouse:100,touch:100,invertY:false});
 await pc.keyboard.press('Escape');await modal(pc).waitFor({state:'hidden'});
 // Fantasia intentionally does not request pointer lock; an active canvas lock
 // may be entered explicitly by a future controller. Test the browser event
 // using a real user-activation click and this canvas only.
 await canvas(pc).evaluate(c=>{
  const acquired=()=>{
   if(document.pointerLockElement!==c)return;
   c.dataset.testLockEvent='yes';
   document.removeEventListener('pointerlockchange',acquired);
  };
  document.addEventListener('pointerlockchange',acquired);
  c.addEventListener('click',()=>{void c.requestPointerLock();},{once:true});
 });
 await canvas(pc).click({position:{x:250,y:200}});
 await pc.waitForFunction(()=>document.pointerLockElement?.dataset.testLockEvent==='yes');
 await pc.evaluate(()=>document.exitPointerLock());
 await modal(pc).waitFor();
 await button(pc,'探索を再開').click();await modal(pc).waitFor({state:'hidden'});
 await pc.close();

 const phone=await open({viewport:{width:390,height:844},hasTouch:true,isMobile:true},'ENGLISH','{"version":1,"mouse":"NaN","touch":-1000,"invertY":true}');
 await button(phone,'Continue').tap();await canvas(phone).waitFor();
 await button(phone,'Pause').tap();await modal(phone).waitFor();
 assert.equal(await control(phone,/Mouse sensitivity/),'100');
 assert.equal(await control(phone,/Touch look sensitivity/),'25');
 assert(await modal(phone).getByRole('checkbox',{name:'Invert vertical look'}).isChecked());
 await shot(phone,'fantasia-settings-portrait');
 await button(phone,'Resume exploration').tap();await modal(phone).waitFor({state:'hidden'});
 const cdp=await phone.context().newCDPSession(phone),bounds=await phone.locator('.gf-look').boundingBox();
 assert(bounds&&bounds.height>140);
 const original=await getPosition(phone),point={x:bounds.x+35,y:bounds.y+75,id:12};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,x:point.x+93,y:point.y+60}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await phone.waitForFunction(yaw=>Number(document.querySelector('.gf-world').dataset.fantasiaYaw)>yaw+.04,original.Yaw);
 const modified=await getPosition(phone);
 assert(closeEnough(modified.Yaw-original.Yaw,93*.0046*.25));
 assert(closeEnough(modified.Pitch-original.Pitch,60*.0041*.25));
 await phone.close();

 const wide=await open({viewport:{width:844,height:390},hasTouch:true,isMobile:true},'ENGLISH');
 await button(wide,'Continue').tap();await canvas(wide).waitFor();
 await button(wide,'Pause').tap();await modal(wide).waitFor();
 const bb=await modal(wide).boundingBox(),rb=await button(wide,'Resume exploration').boundingBox();
 assert(bb&&rb&&rb.y+rb.height<=390&&rb.height>=44&&bb.x>=0);
 await shot(wide,'fantasia-settings-landscape');
 await wide.setViewportSize({width:320,height:568});
 await modal(wide).waitFor();
 assert((await modal(wide).boundingBox())?.width<=320);
 await button(wide,'Reset controls').click();
 await button(wide,'Resume exploration').click();
 await modal(wide).waitFor({state:'hidden'});
 await wide.close();

 const restricted=await open({viewport:{width:420,height:680}},'HIRAGANA','[invalid]',true);
 await button(restricted,'つづきから').click();await canvas(restricted).waitFor();
 await button(restricted,'いちじていし').click();await modal(restricted).waitFor();
 assert.equal(await control(restricted,/タッチの はんのう/),'100');
 await modal(restricted).getByRole('checkbox').check();
 await restricted.getByRole('status').filter({hasText:'こんかいの そうさにだけ'}).waitFor();
 assert(await modal(restricted).getByRole('checkbox').isChecked());
 const restored=await read(restricted,saveKey);
 assert.deepEqual({version:restored.version,position:restored.position,view:restored.view},startup);
 await restricted.close();
 assert.deepEqual(errors,[]);
 console.log('PASS Fantasia pause, Escape, native locked-canvas release, keyboard freeze/jump/resume, independent mouse+touch look, invert/reset, setup reload, legacy save, failed storage, all locales and responsive dialog.');
}finally{await browser?.close();await server.close();}
