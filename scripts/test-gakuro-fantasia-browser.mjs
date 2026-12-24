import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {dismissWebPlayLimitNotice} from './fixtures/web-play-limit-notice.mjs';

const origin=process.env.APP_URL||'http://127.0.0.1:4197/';
const output=process.env.QA_OUTPUT||'/tmp/gakuro-fantasia-qa';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--num-raster-threads=1','--renderer-process-limit=1','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
]});
const errors=[],cases=[];
const visible=loc=>loc.isVisible();
const menu=page=>page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/}).first();
const entry=page=>page.locator('button[data-mini-game-id=GAKURO_FANTASIA]');
const keys='gakuro-fantasia:save:v1';
async function profile(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 // App hydration and first-run prompts are asynchronous, especially from a cold Vite cache.
 const startup=page.locator('#startup-status');
 const student=page.locator('[data-gamepad-initial-scope="student-grade"]');
 const deadline=Date.now()+85000;
 let lastError;
 while(Date.now()<deadline){
  if(await visible(startup)){
   await startup.waitFor({state:'hidden',timeout:2000}).catch(()=>{});
   continue;
  }
  await dismissWebPlayLimitNotice(page);
  if(await visible(student)){
   const grade=student.locator('[data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]');
   await grade.click({timeout:5000});
   await student.waitFor({state:'hidden',timeout:5000});
   continue;
  }
  let handled=false;
  // Never opt into ranking or enter any personal information.
  for(const label of [/^(Do Not Join the Ranking|ランキングに参加しない)$/, /^(Decide Later|あとで決める)$/, /^(Later|あとで|後で)$/]){
   const candidate=page.getByText(label,{exact:true}).filter({visible:true}).first();
   if(await visible(candidate)){
    if(await candidate.click({timeout:1200}).then(()=>true,()=>false)){handled=true;break;}
   }
  }
  if(handled)continue;
  try{
   await menu(page).click({timeout:2200});
   await page.locator('.mini-game-select-grid').waitFor({timeout:45000});
   return;
  }catch(e){lastError=e;}
 }
 throw new Error('Normal first-run prompts did not clear before the mini-game menu', {cause:lastError});
}
async function open(viewport,touch=false){
 const context=await browser.newContext({viewport,hasTouch:touch,locale:'en-US',serviceWorkers:'block'});
 await context.addInitScript(()=>localStorage.setItem('pixel_spire_language_mode_v1','ENGLISH'));
 const page=await context.newPage();page.setDefaultTimeout(25000);page.on('pageerror',e=>errors.push(e.message));
 return {context,page};
}
try{
 const normal=await open({width:1280,height:800});
 const requests=[];normal.page.on('request',req=>requests.push(req.url()));
 await profile(normal.page,origin);
 assert.equal(await entry(normal.page).count(),0);
 assert.equal(requests.some(url=>/gakuro-fantasia\/(?:GakuroFantasia|fantasiaScene|FantasiaCardArt|gakurodia-title-world)/i.test(url)),false,'normal menu must not load the prototype');
 cases.push('normal existing mini-game list hides the entry and does not load Fantasia');
 await normal.context.close();

 const debugUrl=new URL(origin);debugUrl.searchParams.set('adminDebug','1');
 const desktop=await open({width:1280,height:800});const page=desktop.page;
 await profile(page,debugUrl.href);
 assert.equal(await entry(page).count(),1);
 await entry(page).locator('img').scrollIntoViewIfNeeded();
 assert.match(await entry(page).innerText(),/Gakurodia/);
 await page.waitForFunction(()=>{const img=document.querySelector('[data-mini-game-id=GAKURO_FANTASIA] img');return img?.complete&&img.naturalWidth>0;});
 await entry(page).click();
 await page.locator('[data-fantasia-title]').waitFor();
 assert.equal(await page.locator('[data-fantasia-title] h1').innerText(),'Gakurodia');
 await page.waitForFunction(()=>document.querySelector('[data-gakurodia-title-art]')?.naturalWidth>=1200);
 await page.screenshot({path:join(output,'00-gakurodia-public-style-title.png')});
 assert.equal(await page.locator('[data-fantasia-continue]').isEnabled(),false);
 const picker=page.locator('.gf-hero-menu');
 const heroRequests=[];
 page.on('request',request=>{if(request.url().includes('/models/protagonists/'))heroRequests.push(request.url());});
 await picker.locator('summary').click();
 await picker.locator('input[value="high-school-warrior"]').check();
 assert.equal(heroRequests.length,0);
 await page.screenshot({path:join(output,'00-gakurodia-hero-selection.png')});
 await page.locator('[data-fantasia-start]').click();
 const field=page.locator('[data-fantasia-field]'),canvas=page.getByTestId('gakuro-fantasia-canvas');
 await field.waitFor();await page.locator('canvas[data-fantasia-model="high-school-warrior"]').waitFor();
 assert(heroRequests.some(url=>url.endsWith('/high-school-warrior.glb')));
 const xz=async()=>[Number(await field.locator('.gf-world').getAttribute('data-fantasia-x')),Number(await field.locator('.gf-world').getAttribute('data-fantasia-z'))];
 const position=await xz();
 await canvas.focus();
 await page.keyboard.down('w');await page.waitForTimeout(530);await page.keyboard.up('w');
 const walk=await xz();
 assert(Math.hypot(walk[0]-position[0],walk[1]-position[1])>.6,'W moves the actual avatar');
 const oldView=await field.getAttribute('data-fantasia-view');
 await canvas.press('f');
 await page.waitForFunction(v=>document.querySelector('[data-fantasia-field]')?.getAttribute('data-fantasia-view')!==v,oldView);
 await canvas.press('f');
 await page.getByRole('button',{name:/^(Pause|一時停止)$/,exact:true}).click();
 await field.locator('.gf-pause-menu[open]').waitFor();
 assert.equal(await field.getAttribute('data-fantasia-paused'),'true');
 await page.getByRole('button',{name:/^(Resume exploration|探索を再開)$/,exact:true}).click();
 await field.locator('.gf-pause-menu').waitFor({state:'hidden'});
 assert.equal(await field.getAttribute('data-fantasia-paused'),'false');
 await page.screenshot({path:join(output,'01-fantasia-desktop.png')});
 const atExit=await xz();
 await page.locator('[data-fantasia-exit]').click();
 await page.locator('[data-fantasia-title]').waitFor();
 assert(await page.locator('[data-fantasia-continue]').isEnabled());
 const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),keys);
 assert(saved&&Number.isFinite(saved.position?.x)&&Number.isFinite(saved.position?.z),'location persisted into isolated save');
 assert.equal(saved.hero,'high-school-warrior');
 assert(Math.hypot(atExit[0]-saved.position.x,atExit[1]-saved.position.z)<.35,'exit persists the actual settled position');
 assert.equal(await page.evaluate(()=>localStorage.getItem('gakuro-island-save-v1')),null);
 await profile(page,debugUrl.href);await entry(page).click();
 await page.locator('[data-fantasia-continue]').click();await field.waitFor();
 await page.locator('canvas[data-fantasia-model="high-school-warrior"]').waitFor();
 await page.waitForFunction(({x,z})=>{
  const world=document.querySelector('[data-fantasia-field] .gf-world');
  const sx=world?.getAttribute('data-fantasia-x'),sz=world?.getAttribute('data-fantasia-z');
  return sx!==null&&sx!==undefined&&sz!==null&&sz!==undefined&&Math.hypot(Number(sx)-x,Number(sz)-z)<.35;
 },saved.position,{timeout:8000});
 const resumed=await xz();
 assert(Math.hypot(saved.position.x-resumed[0],saved.position.z-resumed[1])<.35,'resume restores the persisted position');
 cases.push('debug app menu/title, WebGL avatar motion, camera toggle, isolated save and resume');
 await desktop.context.close();

 const touch=await open({width:844,height:390},true);const phone=touch.page;
 await profile(phone,debugUrl.href);await entry(phone).click();
 await phone.locator('.gf-hero-menu summary').tap();
 await phone.locator('.gf-hero-menu label').filter({has:phone.locator('input[value="magic-akari"]')}).tap();
 await phone.locator('[data-fantasia-start]').tap();
 await phone.locator('canvas[data-fantasia-model="magic-akari"]').waitFor();
 await phone.getByTestId('gakuro-fantasia-canvas').waitFor();
 const touchField=phone.locator('[data-fantasia-field]'),stick=phone.locator('.gf-stick');
 const before=[await touchField.locator('.gf-world').getAttribute('data-fantasia-x'),await touchField.locator('.gf-world').getAttribute('data-fantasia-z')];
 const box=await stick.boundingBox();assert(box&&box.width>=48&&box.height>=48);
 const cdp=await touch.context.newCDPSession(phone);
 const center={x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2),id:1};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...center,y:center.y-Math.round(Math.min(30,box.height/3))}]});
 await phone.waitForTimeout(650);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const after=[await touchField.locator('.gf-world').getAttribute('data-fantasia-x'),await touchField.locator('.gf-world').getAttribute('data-fantasia-z')];
 assert(Math.hypot(Number(before[0])-Number(after[0]),Number(before[1])-Number(after[1]))>.6,'touch stick moves in the real field');
 await phone.screenshot({path:join(output,'02-fantasia-touch.png')});
 cases.push('landscape tablet-like viewport real touch analog input');
 await phone.locator('[data-fantasia-exit]').tap();
 await phone.route('**/models/protagonists/magic-akari-transformed.glb',route=>route.fulfill({status:404}));
 // A fresh page removes the prior successful GLB from the in-memory model cache.
 await profile(phone,debugUrl.href);await entry(phone).click();
 const failed=phone.waitForResponse(response=>response.url().endsWith('/magic-akari-transformed.glb')&&response.status()===404);
 await phone.locator('[data-fantasia-continue]').tap();
 await failed;
 await phone.locator('[data-fantasia-field][data-fantasia-hero="magic-akari"]').waitFor();
 assert.equal(await phone.locator('canvas[data-fantasia-model]').count(),0);
 await phone.getByRole('button',{name:'Save',exact:true}).tap();
 assert.equal(await phone.evaluate(k=>JSON.parse(localStorage.getItem(k)).hero,keys),'magic-akari');
 await phone.screenshot({path:join(output,'03-fantasia-missing-hero-fallback.png')});
 await touch.context.close();
 cases.push('lazy PC and touch protagonists, persisted choice on reload and traveler fallback on missing GLB');
 // Training is entered from the same debug-only title, never from the normal menu.
 for(const [viewport,touchInput] of [[{width:1280,height:800},false],[{width:844,height:390},true],[{width:390,height:844},true]]){
  const test=await open(viewport,touchInput);
  const p=test.page;
  if(touchInput)await p.emulateMedia({reducedMotion:'reduce'});
  await profile(p,debugUrl.href);
  const saveBefore=await p.evaluate(k=>localStorage.getItem(k),keys);
  await entry(p).click();
  await p.locator('[data-fantasia-open-training]').click();
  const training=p.locator('[data-fantasia-training]');
  await training.waitFor();
  assert.equal(await training.getAttribute('data-training-mode'),'brief');
  assert.equal(await training.getAttribute('data-training-tick'),'0');
  await p.getByRole('button',{name:'Begin training',exact:true}).click();
  const fits=await p.locator('.gf-training-arena,.gf-training-menu button,.gf-training-actions button').evaluateAll(nodes=>
    nodes.every(node=>{
     const r=node.getBoundingClientRect();
     return r.width>0&&r.height>=44&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1;
    }));
  assert(fits,'training and controls fit '+JSON.stringify(viewport));
  if(touchInput){
   const pad=await p.locator('[data-training-stick]').boundingBox();assert(pad);
   const start={x:Math.round(pad.x+pad.width/2),y:Math.round(pad.y+pad.height/2),id:1};
   const cdp=await test.context.newCDPSession(p);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...start,x:start.x+26}]});
   await p.waitForFunction(()=>Number(document.querySelector('[data-fantasia-training]').dataset.trainingX)>.18);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
   await p.locator('[data-training-action="spark"]').tap();
   await p.locator('[data-training-cast="true"]').waitFor();
  }else{
   await p.keyboard.down('l');
   await p.locator('[data-guardian-phase="tell"] [data-training-warning]').waitFor();
   await p.screenshot({path:join(output,'04-fantasia-training-warning.png')});
   await p.locator('[data-training-guarded="true"]').waitFor();
   assert.equal(await training.getAttribute('data-training-resolve'),'3');
   await p.keyboard.up('l');
   await p.keyboard.press('Space');
   await p.locator('[data-training-player-phase="dodge"]').waitFor({state:'attached'});
  }
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await p.locator('[data-training-mode="paused"]').waitFor();
  const pausedAt=await training.getAttribute('data-training-tick');
  await p.waitForTimeout(180);
  assert.equal(await training.getAttribute('data-training-tick'),pausedAt);
  await p.getByRole('button',{name:'Resume training',exact:true}).click();
  await p.waitForFunction(before=>Number(document.querySelector('[data-fantasia-training]').dataset.trainingTick)>Number(before),pausedAt);
  if(touchInput)await p.screenshot({path:join(output,'05-fantasia-training-'+viewport.width+'.png')});
  await p.getByRole('button',{name:'Return to title',exact:true}).click();
  await p.locator('[data-fantasia-title]').waitFor();
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),keys),saveBefore);
  await test.context.close();
 }
 cases.push('training route enters safely; PC guard/dodge, touch-stick cancel, blur freeze and no exploration writes');
 assert.deepEqual(errors,[]);
 console.log(cases.join(' | '));
} finally {await writeFile(join(output,'result.json'),JSON.stringify({cases,errors},null,2));await browser.close();}
