import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.FANTASIA_SLUICE_SHOTS?resolve(process.env.FANTASIA_SLUICE_SHOTS):await mkdtemp(join(tmpdir(),'fantasia-sluice-'));
await mkdir(output,{recursive:true});
const entry='button[data-mini-game-id=GAKURO_FANTASIA]',saveKey='gakuro-fantasia:save:v1';
const fixture='/fantasia-request';
const server=await createServer({configFile:false,cacheDir:join(output,'vite'),appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'fantasia-sluice-fixture',configureServer(s){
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

 for(const [lang,width,height,touch] of [['ja',1200,760,false],['en',390,844,true],['hi',844,390,true]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const page=await ctx.newPage();
  page.setDefaultTimeout(35000);
  try{
   await page.addInitScript(key=>{
    const set=Storage.prototype.setItem;
    // Begin on the connected court, not in the interaction radius; keep the divider unread.
    if(!localStorage.getItem(key))set.call(localStorage,key,JSON.stringify({
     version:1,position:{x:36.6,z:-13,yaw:0,pitch:-.72},view:'first',worldMinute:625,
     villageRequest:'inspected',ruinVictory:'ruin-sentinel',discoveries:['inscription','courtRelief'],
    }));
    window.sluiceWrites=0;
    Storage.prototype.setItem=function(k,value){
     if(k===key&&window.dividerQuota&&JSON.parse(value).discoveries?.includes('waterDivider')){
      throw new DOMException('fixture divider quota','QuotaExceededError');
     }
     if(k===key&&JSON.parse(value).sluiceCompletion&&!JSON.parse(this.getItem(k)||'{}').sluiceCompletion){
      if(window.sluiceQuota)throw new DOMException('fixture quota','QuotaExceededError');
      window.sluiceWrites++;
     }
     return set.call(this,k,value);
    };
   },saveKey);
   const hit=loc=>touch?loc.tap():loc.click();
   const canvas=page.getByTestId('gakuro-fantasia-canvas'),world=page.locator('.gf-world');
   const launch=async()=>{
    await page.goto(url+'?debug=1&lang='+lang,{waitUntil:'commit'});
    await hit(page.locator(entry));await hit(page.locator('[data-fantasia-continue]'));await canvas.waitFor();
   };
   const cdp=touch?await ctx.newCDPSession(page):null;
   await launch();
   const trialButton=page.locator('[data-fantasia-open-sluice]');
   const divider=page.locator('[data-fantasia-interact=waterDivider]');
   assert.equal(await trialButton.count(),0);
   if(cdp){
    const {x,y,width,height}=await page.locator('.gf-stick').boundingBox();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width*.5,y:y+height*.14}]});
   }else{await canvas.focus();await page.keyboard.down('w');}
   try{
    await page.waitForFunction(()=>Number(document.querySelector('.gf-world').dataset.fantasiaZ)<-16.0);
   }finally{
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else await page.keyboard.up('w');
   }
   await divider.waitFor();assert.equal(await trialButton.count(),0);
   const openDivider=async()=>{
    if(touch)await divider.tap();
    else {await canvas.focus();await page.keyboard.press('KeyR');}
   };
   const dividerDialog=page.locator('[data-fantasia-water-divider]');
   if(!touch){
    await page.evaluate(()=>{window.dividerQuota=true;});
    await openDivider();
    await dividerDialog.locator('[data-fantasia-discovery-save-error]').waitFor();
    await hit(dividerDialog.locator('footer button'));
    assert.equal(await trialButton.count(),0);
    await page.evaluate(()=>{window.dividerQuota=false;});
   }
   await openDivider();await dividerDialog.waitFor();await hit(dividerDialog.locator('footer button'));
   if(touch)await trialButton.tap();
   else{await trialButton.focus();await page.keyboard.press('Enter');}
   const state=async expected=>page.locator('[data-fantasia-sluice="'+expected+'"]').waitFor();
   const back=page.locator('[data-fantasia-sluice-back]');
   const choose=async key=>{
    const choice=page.locator('[data-fantasia-sluice-choice="'+key+'"]');
    if(touch)await choice.tap();
    else{await choice.focus();await page.keyboard.press('Enter');}
   };
   const stored=()=>page.evaluate(key=>localStorage.getItem(key),saveKey);
   const startRaw=await stored();
   const openedPosition=await world.evaluate(node=>[node.dataset.fantasiaX,node.dataset.fantasiaZ]);
   await state('light');
   const rect=await back.boundingBox();
   assert(rect&&rect.y>=0&&rect.y+rect.height<=height,'back remains on-screen');
   await choose('both');await state('light');
   await page.locator('[data-fantasia-sluice] [role=status] p').waitFor();
   assert.equal(await canvas.getAttribute('data-fantasia-sluice-flow'),'dry');
   await choose('deep');await state('heavy');
   assert.equal(await canvas.getAttribute('data-fantasia-sluice-flow'),'deep');
   if(!touch){
    await page.keyboard.press('Escape');await back.waitFor({state:'detached'});
    assert.equal(await canvas.getAttribute('data-fantasia-sluice-flow'),'dry');
    assert.equal(await stored(),startRaw);
    await trialButton.focus();await page.keyboard.press('Enter');
    await choose('deep');await state('heavy');
   }
   if(process.env.FANTASIA_SLUICE_SHOTS)await page.screenshot({path:join(output,'sluice-trial-'+lang+'.png')});
   await choose('deep');await state('heavy');
   assert.equal(await stored(),startRaw);
   await page.evaluate(()=>{window.sluiceQuota=true;});
   await choose('both');await state('heavy');
   assert.equal(await canvas.getAttribute('data-fantasia-sluice-flow'),'deep');
   assert.equal(await stored(),startRaw);
   await page.evaluate(()=>{window.sluiceQuota=false;});
   await choose('both');await state('done');
   assert.equal(await canvas.getAttribute('data-fantasia-sluice-flow'),'both');
   const doneSave=JSON.parse(await stored());
   const check=JSON.parse(startRaw);
   assert.deepEqual(doneSave.discoveries,check.discoveries);
   assert.equal(doneSave.villageRequest,check.villageRequest);
   assert.equal(doneSave.ruinVictory,check.ruinVictory);
   assert.equal(doneSave.sluiceCompletion,'north-sluice-v1');
   assert.equal(await page.evaluate(()=>window.sluiceWrites),1);
   await hit(back);await back.waitFor({state:'detached'});
   assert.deepEqual(await world.evaluate(node=>[node.dataset.fantasiaX,node.dataset.fantasiaZ]),openedPosition);
   if(process.env.FANTASIA_SLUICE_SHOTS){
    if(!touch){
     await canvas.focus();await page.keyboard.down('s');
     try{await page.waitForFunction(()=>Number(document.querySelector('.gf-world').dataset.fantasiaZ)>-15.42);}
     finally{await page.keyboard.up('s');}
     await trialButton.waitFor({state:'hidden'});
    }
    await page.screenshot({path:join(output,'sluice-world-'+lang+'.png')});
    if(!touch){
     // Return to the interaction before pagehide writes the current exploration position.
     await page.keyboard.down('w');
     try{await page.waitForFunction(()=>Number(document.querySelector('.gf-world').dataset.fantasiaZ)<-16.0);}
     finally{await page.keyboard.up('w');}
     await trialButton.waitFor();
    }
   }
   await launch();await hit(trialButton);await state('done');
   assert.equal(await canvas.getAttribute('data-fantasia-sluice-flow'),'both');
   assert.equal(await page.locator('[data-fantasia-sluice-choice]').count(),0);
   assert.equal(await page.evaluate(()=>window.sluiceWrites),0);
   console.log('PASS '+lang+' '+width+'x'+height+': production launcher/router fixture, actual WebGL walking, retry, quota, save and reload');
  }finally{await ctx.close();}
 }
}finally{await browser?.close();await server.close();}
