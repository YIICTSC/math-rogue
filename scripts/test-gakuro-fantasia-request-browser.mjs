import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.FANTASIA_REQUEST_SHOTS?resolve(process.env.FANTASIA_REQUEST_SHOTS):await mkdtemp(join(tmpdir(),'fantasia-request-'));
await mkdir(output,{recursive:true});
const entry='button[data-mini-game-id=GAKURO_FANTASIA]',saveKey='gakuro-fantasia:save:v1';
const fixture='/fantasia-request';
const server=await createServer({configFile:false,cacheDir:join(output,'vite'),appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'fantasia-request-fixture',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-request-entry.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+server.httpServer.address().port+fixture;
 const normal=await browser.newPage();
 await normal.goto(url,{waitUntil:'commit'});await normal.locator('.mini-game-select-grid').waitFor();
 assert.equal(await normal.locator(entry).count(),0);
 await normal.goto(url+'?direct',{waitUntil:'commit'});await normal.locator('[data-fantasia-unavailable]').waitFor();await normal.close();

 const specs=[
  {lang:'ja',width:1200,height:760,touch:false,action:'引き受ける',lantern:'灯りを確かめる',report:'報告する',done:'依頼を完了しました'},
  {lang:'en',width:390,height:844,touch:true,action:'Accept',lantern:'Check the lantern',report:'Report back',done:'Request complete'},
  {lang:'hi',width:844,height:390,touch:true,action:'ひきうける',lantern:'あかりを たしかめる',report:'ほうこくする',done:'おねがいを たっせいしたよ'},
 ];
 for(const {lang,width,height,touch,action,lantern,report,done} of specs){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:lang==='en'?'en-US':'ja-JP'});
  const page=await context.newPage();page.setDefaultTimeout(28000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try {
   await page.goto(url+'?debug=1&lang='+lang,{waitUntil:'commit'});
   await page.locator(entry).click();
   await page.locator('[data-fantasia-start]').click();
   const canvas=page.getByTestId('gakuro-fantasia-canvas'),world=page.locator('.gf-world');
   await canvas.waitFor();await page.locator('[data-fantasia-grounded=true]').waitFor();
   const dialog=page.locator('[data-fantasia-request-dialog]');
   const step=page.locator('[data-fantasia-request-stage]');
   const interact=target=>page.locator('[data-fantasia-interact="'+target+'"]');
   const button=name=>page.getByRole('button',{name,exact:true});
   const click=loc=>touch?loc.tap():loc.click();
   const cdp=touch?await context.newCDPSession(page):null;
   const drive=async(direction,until,condition)=>{
    if(cdp){
     const box=await page.locator('.gf-stick').boundingBox();assert(box);
     const dx=direction==='a'?-1:direction==='d'?1:0,dy=direction==='w'?-1:direction==='s'?1:0;
     const x=box.x+box.width*(.5+dx*.35),y=box.y+box.height*(.5+dy*.35);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     try{await page.waitForFunction(until,condition);}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    }else{
     await canvas.focus();await page.keyboard.down(direction);
     try{await page.waitForFunction(until,condition);}finally{await page.keyboard.up(direction);}
    }
   };
   const open=async target=>{
    await interact(target).waitFor();
    if(touch)await interact(target).tap();else{await canvas.focus();await page.keyboard.press('KeyR');}
    await dialog.waitFor();
   };
   assert.equal(await interact('resident').count(),0,'must walk to the resident');
   if(!touch){await page.keyboard.press('KeyR');assert.equal(await dialog.count(),0);}
   await drive('w',()=>Number(document.querySelector('.gf-world').dataset.fantasiaZ)<18.4);
   if(process.env.FANTASIA_REQUEST_SHOTS&&lang==='ja')await page.screenshot({path:join(output,'request-near-ja.png')});
   await open('resident');
   assert.equal(await page.locator('.gf-play-layer').evaluate(e=>e.inert),true);
   const before=await world.getAttribute('data-fantasia-z');
   const data=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
   const objective=stage=>page.locator('[data-fantasia-objective="'+stage+'"]');
   const close=async()=>{await click(dialog.locator('[data-fantasia-request-close]'));await dialog.waitFor({state:'detached'});};
   const resume=async(stage,refresh)=>{
    await click(page.locator('[data-fantasia-exit]'));await page.locator('[data-fantasia-title]').waitFor();
    const old=await data();assert.equal(old.villageRequest,stage);
    if(refresh){await page.reload({waitUntil:'commit'});await page.locator(entry).click();}
    await click(page.locator('[data-fantasia-continue]'));await canvas.waitFor();await objective(stage).waitFor();
    const actual=await world.evaluate(node=>({x:Number(node.dataset.fantasiaX),z:Number(node.dataset.fantasiaZ)}));
    assert(Math.hypot(actual.x-old.position.x,actual.z-old.position.z)<.12);
    assert.equal(await page.locator('[data-fantasia-field]').getAttribute('data-fantasia-view'),old.view);
    assert.equal((await data()).version,1);
   };
   const rejectWriteOnce=async(name,next,before)=>{
    await page.evaluate(({saveKey,next})=>{
     const old=Storage.prototype.setItem;
     window.undoQuestQuotaFailure=()=>{Storage.prototype.setItem=old;};
     Storage.prototype.setItem=function(key,value){
      if(key===saveKey&&JSON.parse(value).villageRequest===next)throw new DOMException('QA','QuotaExceededError');
      return old.call(this,key,value);
     };
    },{saveKey,next});
    await click(button(name));await dialog.getByRole('alert').waitFor();
    assert.equal((await data())?.villageRequest,before);
    await page.evaluate(()=>window.undoQuestQuotaFailure());
   };
   if(!touch){
    await page.keyboard.press('KeyW');assert.equal(await world.getAttribute('data-fantasia-z'),before);
    await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
    assert.equal(await page.locator('[data-fantasia-field]').getAttribute('data-fantasia-paused'),'false');
    await open('resident');
   }
   await click(dialog.locator('[data-fantasia-request-close]'));await dialog.waitFor({state:'detached'});
   assert.equal(await step.getAttribute('data-fantasia-request-stage'),'offered');
   await open('resident');
   if(process.env.FANTASIA_REQUEST_SHOTS)await page.screenshot({path:join(output,'request-offer-'+lang+'.png')});
   if(!touch)await rejectWriteOnce(action,'accepted',undefined);
   await click(button(action));await dialog.waitFor({state:'detached'});
   assert.equal(await step.getAttribute('data-fantasia-request-stage'),'accepted');
   assert.equal(await interact('lantern').count(),0);
   await objective('accepted').waitFor();
   if(process.env.FANTASIA_REQUEST_SHOTS&&lang==='ja')await page.screenshot({path:join(output,'request-objective-ja.png')});
   await resume('accepted',true);
   await drive('a',()=>Number(document.querySelector('.gf-world').dataset.fantasiaX)<-.9);
   await drive('w',()=>Number(document.querySelector('.gf-world').dataset.fantasiaZ)<10.7);
   assert.equal(await interact('resident').count(),0);
   await open('lantern');
   if(!touch)await rejectWriteOnce(lantern,'inspected','accepted');
   await click(button(lantern));await dialog.waitFor();
   assert.equal(await step.getAttribute('data-fantasia-request-stage'),'inspected');
   if(process.env.FANTASIA_REQUEST_SHOTS&&lang==='en')await page.screenshot({path:join(output,'request-inspected-en.png')});
   await close();await resume('inspected',false);
   await drive('d',()=>Number(document.querySelector('.gf-world').dataset.fantasiaX)>-.18);
   await drive('s',()=>Number(document.querySelector('.gf-world').dataset.fantasiaZ)>16.5);
   await open('resident');
   if(!touch)await rejectWriteOnce(report,'completed','inspected');
   await click(button(report));await dialog.getByText(done,{exact:true}).waitFor();
   assert.equal(await dialog.locator('[data-fantasia-request-action]').count(),0);
   if(process.env.FANTASIA_REQUEST_SHOTS)await page.screenshot({path:join(output,'request-done-'+lang+'.png')});
   await close();await resume('completed',true);
   // Once reported, the old quest NPC interaction intentionally becomes a
   // normal living resident. Check the actual permanent completion HUD and
   // use the live resident dialogue, including after a real reload.
   const completedSave=await data();
   assert.equal(completedSave.villageRequest,'completed','completion survives reopening the save');
   await objective('completed').waitFor();
   const doneHeading={ja:'依頼完了',en:'Request complete',hi:'おねがいを たっせいしたよ'}[lang];
   assert.equal((await objective('completed').locator('strong').innerText()).trim(),doneHeading);
   await interact('resident').waitFor({state:'detached'});
   assert.equal(await page.locator('[data-fantasia-request-action]').count(),0,'a completed quest never offers another report');
   const mina=page.locator('[data-living-nearby="mina"]');
   // Mina returns to her real clock-driven route on completion. If she is
   // no longer at the old static quest marker, walk towards her actual
   // current position through the existing keyboard/touch controls.
   for(let turn=0;turn<8&&!await mina.isVisible();turn++){
    const pos=await page.evaluate(async key=>{
     const {livingPoses}=await import('/src/mini-games/gakuro-fantasia/fantasiaLivingRoutes.ts');
     const {initialLivingWorld}=await import('/src/mini-games/gakuro-fantasia/fantasiaLivingWorld.ts');
     const v=document.querySelector('.gf-world').dataset;
     const player={x:Number(v.fantasiaX),z:Number(v.fantasiaZ),yaw:Number(v.fantasiaYaw)};
     const saved=JSON.parse(localStorage.getItem(key));
     const actor=livingPoses(saved.campaign?.living??initialLivingWorld(),Number(v.fantasiaTime),player).find(x=>x.id==='mina');
     return {x:player.x,z:player.z,tx:actor?.x,tz:actor?.z,task:actor?.task};
    },saveKey);
    assert(pos.task&&pos.task!=='sleep'&&Number.isFinite(pos.tx)&&Number.isFinite(pos.tz),'Mina has an available live field route');
    const dx=pos.tx-pos.x,dz=pos.tz-pos.z,axis=Math.abs(dx)>=Math.abs(dz)?'X':'Z';
    const delta=axis==='X'?dx:dz;
    if(Math.abs(delta)<.5){await page.waitForTimeout(150);continue;}
    const direction=axis==='X'?(delta>0?'d':'a'):(delta>0?'s':'w');
    const sign=Math.sign(delta),goal=(axis==='X'?pos.tx:pos.tz)-sign*.55;
    await drive(direction,({axis,sign,goal})=>{
     const target=document.querySelector('[data-living-nearby="mina"]');
     return !!target?.getClientRects().length||
      sign*(Number(document.querySelector('.gf-world').dataset['fantasia'+axis])-goal)>=0;
    },{axis,sign,goal});
   }
   await mina.waitFor();
   await click(mina);
   const livingDialog=page.locator('[data-living-dialog="mina"]');
   await livingDialog.waitFor();
   assert.equal(await dialog.count(),0,'normal living dialogue must not reopen the old quest');
   assert.equal(await page.locator('[data-fantasia-request-action]').count(),0,'cannot report a completed request again');
   await click(livingDialog.locator('[data-living-action="close"]'));
   await livingDialog.waitFor({state:'detached'});
   await objective('completed').waitFor();
   assert.equal((await data()).villageRequest,'completed');
   assert.deepEqual((await data()).campaign?.inventory,completedSave.campaign?.inventory,'opening and closing ordinary conversation cannot award the quest twice');
   if(!touch){
    await click(page.locator('[data-fantasia-exit]'));
    await click(page.locator('[data-fantasia-start]'));await click(button('新しく始める'));
    await canvas.waitFor();assert.equal(await page.locator('[data-fantasia-objective]').count(),0);
    await drive('w',()=>Number(document.querySelector('.gf-world').dataset.fantasiaZ)<18.4);
    await open('resident');await button(action).waitFor();await close();await click(page.locator('[data-fantasia-exit]'));
    assert.equal((await data()).villageRequest,undefined);
    const original=await data();
    await page.evaluate(k=>{
     const s=JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify({...s,villageRequest:{old:true}}));
    },saveKey);
    await page.reload({waitUntil:'commit'});await page.locator(entry).click();
    await click(page.locator('[data-fantasia-continue]'));await canvas.waitFor();await open('resident');await button(action).waitFor();
    assert.equal(await page.locator('[data-fantasia-objective]').count(),0);
    const x=Number(await world.getAttribute('data-fantasia-x'));
    assert(Math.abs(x-original.position.x)<.12);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',lang,width,height,touch?'touch':'keyboard','checkpoint reloads, Continue, one report, v1 and fresh journey');
  } finally{await context.close();}
 }
}finally{await browser?.close();await server.close();}
