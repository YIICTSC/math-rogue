import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.FANTASIA_FIELD_TRAINING_SHOTS?resolve(process.env.FANTASIA_FIELD_TRAINING_SHOTS):await mkdtemp(join(tmpdir(),'fantasia-field-training-'));
await mkdir(output,{recursive:true});
const entry='button[data-mini-game-id=GAKURO_FANTASIA]',saveKey='gakuro-fantasia:save:v1';
const fixture='/fantasia-request';
const server=await createServer({configFile:false,cacheDir:join(output,'vite'),appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'fantasia-ridge-fixture',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-request-entry.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader',...(process.env.FANTASIA_USE_DEV_SHM==='1'?[]:['--disable-dev-shm-usage']),'--num-raster-threads=1']});
 const url='http://127.0.0.1:'+server.httpServer.address().port+fixture;
 const normal=await browser.newPage();
 await normal.goto(url,{waitUntil:'commit'});await normal.locator('.mini-game-select-grid').waitFor();
 assert.equal(await normal.locator(entry).count(),0);
 await normal.goto(url+'?direct',{waitUntil:'commit'});await normal.locator('[data-fantasia-unavailable]').waitFor();await normal.close();

 const specs=[
  {lang:'ja',width:1200,height:760,touch:false,title:'守り人の訓練',begin:'訓練を始める',resume:'訓練を再開',originalBack:'タイトルへ戻る',save:'保存'},
  {lang:'en',width:390,height:844,touch:true,title:'Guardian training',begin:'Begin training',resume:'Resume training',originalBack:'Return to title',save:'Save'},
  {lang:'hi',width:844,height:390,touch:true,title:'まもりびとの くんれん',begin:'くんれんを はじめる',resume:'くんれんを さいかい',originalBack:'タイトルへ もどる',save:'ほぞん'},
 ];
 for(const {lang,width,height,touch,title,begin,resume,originalBack,save} of specs){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:lang==='en'?'en-US':'ja-JP'});
  const page=await context.newPage();page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try {
   if(touch)await page.addInitScript(key=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,position:{x:0,z:17.4,yaw:0,pitch:-.1},view:'third',hero:'magic-akari',worldMinute:625,villageRequest:'inspected',discoveries:['inscription','lookout']}));
   },saveKey);
   // Exercise the selected hero flag independently of optional large GLB assets.
   await page.route('**/models/protagonists/magic-akari-transformed.glb',route=>route.fulfill({status:404}));
   const launch=async(reload=false)=>{
    if(reload)await page.reload({waitUntil:'commit'});else await page.goto(url+'?debug=1&lang='+lang,{waitUntil:'commit'});
    await page.locator(entry).click();await page.locator(touch||reload?'[data-fantasia-continue]':'[data-fantasia-start]').click();
    await canvas.waitFor();
   };
   const canvas=page.getByTestId('gakuro-fantasia-canvas'),world=page.locator('.gf-world');
   const field=page.locator('[data-fantasia-field]'),play=page.locator('.gf-play-layer');
   const dialog=page.getByRole('dialog',{name:title,exact:true}),button=page.locator('[data-fantasia-interact=training-entry]');
   const confirm=page.locator('[data-fantasia-training-confirm]'),cancel=page.locator('[data-fantasia-training-cancel]');
   const training=page.locator('[data-fantasia-training]'),fieldTraining=page.locator('[data-fantasia-field-training]');
   const hit=loc=>touch?loc.tap():loc.click();
   const cdp=touch?await context.newCDPSession(page):null;
   const drive=async(direction,axis,op,threshold)=>{
    if(cdp){
     const box=await page.locator('.gf-stick').boundingBox();assert(box);
     const dx=direction==='a'?-1:direction==='d'?1:0,dy=direction==='w'?-1:direction==='s'?1:0;
     const x=box.x+box.width*(.5+dx*.35),y=box.y+box.height*(.5+dy*.35);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    }else{await canvas.focus();await page.keyboard.down(direction);}
    try{
     await page.waitForFunction(({axis,op,threshold})=>{
      const position=Number(document.querySelector('.gf-world').dataset['fantasia'+axis]);
      return op==='below'?position<threshold:position>threshold;
     },{axis,op,threshold});
    }finally{
     if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.keyboard.up(direction);
    }
   };
   const clock=async()=>Number(await world.getAttribute('data-fantasia-time'));
   const stored=()=>page.evaluate(key=>localStorage.getItem(key),saveKey);
   const posed=()=>world.evaluate(e=>[e.dataset.fantasiaX,e.dataset.fantasiaZ,e.dataset.fantasiaYaw,e.dataset.fantasiaPitch].map(Number));
   const open=async()=>{
    await button.waitFor();
    if(touch)await button.tap();else{await canvas.focus();await page.keyboard.press('KeyR');}
    await dialog.waitFor();assert(await play.evaluate(e=>e.inert));assert.equal(await training.count(),0);
   };
   const enter=async()=>{
    await hit(confirm);await training.waitFor();await dialog.waitFor({state:'detached'});
    assert(await play.evaluate(e=>e.inert));
    assert.equal(await training.getAttribute('data-training-mode'),'brief');
    assert.equal(await training.getAttribute('data-training-tick'),'0');
   };
   await launch();
   assert.equal(await button.count(),0);
   if(!touch){
    await canvas.focus();await page.keyboard.press('KeyR');assert.equal(await dialog.count(),0);
    await drive('w','Z','below',17.58);
   }
   await drive('d','X','above',4.94);
   await open();await hit(cancel);await dialog.waitFor({state:'detached'});
   assert(!await play.evaluate(e=>e.inert));assert.equal(await training.count(),0);
   if(!touch){
    await canvas.focus();await page.keyboard.press('Space');
    await page.locator('[data-fantasia-grounded=false]').waitFor();
    assert.equal(await button.count(),0);await button.waitFor();
   }
   await hit(page.getByRole('button',{name:save,exact:true}));
   await open();const frozen=await clock(),location=await posed(),hero=await field.getAttribute('data-fantasia-hero');
   if(process.env.FANTASIA_FIELD_TRAINING_SHOTS)await page.screenshot({path:join(output,'gakurodia-field-training-entry-'+lang+'.png')});
   await enter();const before=await stored();
   if(process.env.FANTASIA_FIELD_TRAINING_SHOTS)await page.screenshot({path:join(output,'gakurodia-field-training-brief-'+lang+'.png')});
   await hit(page.getByRole('button',{name:begin,exact:true}));
   await page.locator('[data-training-mode=running]').waitFor();
   if(!touch){
    await page.keyboard.press('Escape');
    await page.locator('[data-training-mode=paused]').waitFor();
    assert.equal(await clock(),frozen);assert.equal(await fieldTraining.count(),1);
    await hit(page.getByRole('button',{name:resume,exact:true}));
    // Let an ordinary round run to its genuine result; no runtime state injections.
    await page.locator('[data-training-outcome=try-again]').waitFor();
    assert.equal(await clock(),frozen);assert.deepEqual(await posed(),location);assert.equal(await stored(),before);
    if(process.env.FANTASIA_FIELD_TRAINING_SHOTS)await page.screenshot({path:join(output,'gakurodia-field-training-result-ja.png')});
    await hit(page.locator('[data-fantasia-training-outcome-exit]'));
   }else{
    await page.locator('[data-training-action=spark]').tap();
    await page.locator('[data-training-cast=true]').waitFor();
    assert.equal(await clock(),frozen);assert.deepEqual(await posed(),location);assert.equal(await stored(),before);
    await hit(page.locator('[data-fantasia-training-exit]'));
   }
   await fieldTraining.waitFor({state:'detached'});assert(!await play.evaluate(e=>e.inert));
   assert.equal(await field.getAttribute('data-fantasia-hero'),hero);assert.deepEqual(await posed(),location);
   assert(Math.abs((await clock())-frozen)<12,'same world clock resumes, without counting time in training');
   if(!touch)await page.waitForFunction(()=>document.activeElement?.matches('[data-testid=gakuro-fantasia-canvas]'));
   // The detour does not enter the v1 save even on a reload with training still open.
   await hit(page.getByRole('button',{name:save,exact:true}));
   await open();await enter();const beforeReload=await stored();
   await launch(true);assert.equal(await fieldTraining.count(),0);
   assert.equal(await field.getAttribute('data-fantasia-hero'),hero);
   const restored=JSON.parse(beforeReload);
   assert.deepEqual(await posed(),Object.values(restored.position));
   assert((await clock())>=restored.worldMinute&&(await clock())<restored.worldMinute+12);
   if(touch){assert.equal(restored.villageRequest,'inspected');assert.deepEqual(restored.discoveries,['inscription','lookout']);assert.equal(restored.hero,'magic-akari');}
   assert.equal(await stored(),beforeReload);
   await hit(page.locator('[data-fantasia-exit]'));await page.locator('[data-fantasia-title]').waitFor();
   const titleSlot=await stored();
   await hit(page.locator('[data-fantasia-open-training]'));await training.waitFor();
   assert.equal(await training.getAttribute('data-training-mode'),'brief');
   assert.equal(await fieldTraining.count(),0);
   await hit(training.getByRole('button',{name:originalBack,exact:true}));
   await page.locator('[data-fantasia-title]').waitFor();assert.equal(await stored(),titleSlot);
   assert.deepEqual(errors,[]);
   console.log('PASS',lang,width,height,touch?'real touch, same hero and live return':'PC walk, Escape handoff and ordinary result','cancel, detour, freeze, reload and original title route');
  }finally{await context.close();}
 }
}finally{await browser?.close();await server.close();}
