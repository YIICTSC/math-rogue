import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.FANTASIA_COURT_SHOTS?resolve(process.env.FANTASIA_COURT_SHOTS):await mkdtemp(join(tmpdir(),'fantasia-field-training-'));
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
  {lang:'ja',width:1200,height:760,touch:false,title:'石門の番人',begin:'対決を始める',resume:'対決を再開',originalBack:'タイトルへ戻る',save:'保存'},
  {lang:'en',width:390,height:844,touch:true,title:'Sentinel of the Stone Gate',begin:'Begin encounter',resume:'Resume encounter',originalBack:'Return to title',save:'Save'},
  {lang:'hi',width:844,height:390,touch:true,title:'いしもんの ばんにん',begin:'たいけつを はじめる',resume:'たいけつを さいかい',originalBack:'タイトルへ もどる',save:'ほぞん'},
 ];
 for(const {lang,width,height,touch,title,begin,resume,originalBack,save} of specs){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:lang==='en'?'en-US':'ja-JP'});
  const page=await context.newPage();page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try {
   await page.addInitScript(({key,touch})=>{
    const write=Storage.prototype.setItem;
    if(touch&&!localStorage.getItem(key))write.call(localStorage,key,JSON.stringify({version:1,position:{x:21,z:-7.9,yaw:0,pitch:-.1},view:'third',hero:'magic-akari',worldMinute:625,villageRequest:'inspected',discoveries:['inscription','lookout']}));
    window.victoryWrites=0;
    window.discoveryWriteBlocks=[];
    Storage.prototype.setItem=function(k,value){
     if(k===key&&JSON.parse(value).ruinVictory&&!JSON.parse(this.getItem(k)||'{}').ruinVictory){
      if(window.denyVictory)throw new DOMException('fixture quota','QuotaExceededError');
      window.victoryWrites++;
     }
     if(k===key){
      const newIds=JSON.parse(value).discoveries??[],oldIds=JSON.parse(this.getItem(k)||'{}').discoveries??[];
      if(window.discoveryWriteBlocks.some(id=>newIds.includes(id)&&!oldIds.includes(id)))throw new DOMException('discovery quota','QuotaExceededError');
     }
     return write.call(this,k,value);
    };
   },{key:saveKey,touch});
   // Exercise the selected hero flag independently of optional large GLB assets.
   await page.route('**/models/protagonists/magic-akari-transformed.glb',route=>route.fulfill({status:404}));
   const launch=async(reload=false)=>{
    if(reload)await page.reload({waitUntil:'commit'});else await page.goto(url+'?debug=1&lang='+lang,{waitUntil:'commit'});
    await page.locator(entry).click();await page.locator(touch||reload?'[data-fantasia-continue]':'[data-fantasia-start]').click();
    await canvas.waitFor();
   };
   const canvas=page.getByTestId('gakuro-fantasia-canvas'),world=page.locator('.gf-world');
   const field=page.locator('[data-fantasia-field]'),play=page.locator('.gf-play-layer');
   const dialog=page.getByRole('dialog',{name:title,exact:true}),button=page.locator('[data-fantasia-interact=ruin-entry]');
   const confirm=page.locator('[data-fantasia-training-confirm]'),cancel=page.locator('[data-fantasia-training-cancel]');
   const training=page.locator('[data-fantasia-encounter=ruin-sentinel]'),fieldTraining=page.locator('[data-fantasia-field-encounter=ruin-sentinel]');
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
   const courtPrompt=page.locator('[data-fantasia-interact=courtRelief]');
   const courtDialog=page.locator('[data-fantasia-court-relief]');
   const toCourt=async()=>{await drive('w','Z','below',-12.05);await drive('d','X','above',35.45);};
   const backToGate=async()=>{await drive('a','X','below',27.2);await drive('s','Z','above',-8.1);};
   const assertLocked=async()=>{
    await toCourt();
    assert.equal(await courtPrompt.count(),0);
    await canvas.focus();await page.keyboard.press('KeyR');
    assert.equal(await courtDialog.count(),0);
    assert(!JSON.parse((await stored())||'{}').discoveries?.includes('courtRelief'));
    await backToGate();
   };
   await launch();
   assert.equal(await button.count(),0);
   if(!touch){
    await canvas.focus();await page.keyboard.press('KeyR');assert.equal(await dialog.count(),0);
    await drive('w','Z','below',-1.5);await drive('d','X','above',20);await drive('w','Z','below',-7.9);
   }
   await drive('d','X','above',26.72);
   await open();await hit(cancel);await dialog.waitFor({state:'detached'});
   assert(!await play.evaluate(e=>e.inert));assert.equal(await training.count(),0);
   if(!touch){
    await canvas.focus();await page.keyboard.press('Space');
    await page.locator('[data-fantasia-grounded=false]').waitFor();
    assert.equal(await button.count(),0);await button.waitFor();
   }
   await assertLocked();
   await hit(page.getByRole('button',{name:save,exact:true}));
   await open();const frozen=await clock(),location=await posed(),hero=await field.getAttribute('data-fantasia-hero');
   if(process.env.FANTASIA_COURT_SHOTS)await page.screenshot({path:join(output,'gakurodia-ruin-entry-'+lang+'.png')});
   await enter();const before=await stored();
   if(process.env.FANTASIA_COURT_SHOTS)await page.screenshot({path:join(output,'gakurodia-ruin-brief-'+lang+'.png')});
   await hit(page.getByRole('button',{name:begin,exact:true}));
   await page.locator('[data-training-mode=running]').waitFor();
   if(!touch){
    await page.keyboard.press('Escape');
    await page.locator('[data-training-mode=paused]').waitFor();
    assert.equal(await clock(),frozen);assert.equal(await fieldTraining.count(),1);
    await hit(page.getByRole('button',{name:resume,exact:true}));
    await page.locator('[data-training-outcome=try-again]').waitFor();
    assert.equal(await stored(),before);assert.equal(await page.locator('[data-ruin-victory-status]').count(),0);
    await hit(page.locator('[data-fantasia-training-outcome-exit]'));
    await fieldTraining.waitFor({state:'detached'});await assertLocked();
    await hit(page.getByRole('button',{name:save,exact:true}));
    await open();await enter();await hit(page.getByRole('button',{name:begin,exact:true}));
    const snapshotBeforeVictory=await stored();
    await page.evaluate(()=>{window.denyVictory=true;});
    const win=async()=>{
     await page.keyboard.down('w');
     try{await page.waitForFunction(()=>Number(document.querySelector('[data-fantasia-encounter]').dataset.trainingZ)<1.22);}
     finally{await page.keyboard.up('w');}
     for(const health of [3,1,0]){
      await page.keyboard.down('l');
      await page.locator('[data-guardian-phase=recover][data-training-player-phase=ready]').waitFor();
      await page.keyboard.up('l');await page.keyboard.press('j');
      await page.locator('[data-guardian-resolve="'+health+'"]').waitFor();
      if(health>0)await page.locator('[data-guardian-phase=tell]').waitFor();
     }
     await page.locator('[data-training-outcome=complete]').waitFor();
    };
    await win();
    await page.locator('[data-ruin-victory-status=failed]').waitFor();assert.equal(await stored(),snapshotBeforeVictory);assert.equal(await page.locator('[data-ruin-court-hint]').count(),0);
    await page.evaluate(()=>{window.denyVictory=false;});await hit(page.locator('[data-ruin-victory-retry]'));
    await page.locator('[data-ruin-victory-status=saved]').waitFor();await page.locator('[data-ruin-court-hint]').waitFor();
    assert.equal(await page.evaluate(()=>window.victoryWrites),1);
    assert.equal(JSON.parse(await stored()).ruinVictory,'ruin-sentinel');
    if(process.env.FANTASIA_COURT_SHOTS)await page.screenshot({path:join(output,'gakurodia-ruin-result-ja.png')});
    await hit(training.locator('.gf-training-message button').first());await win();
    await page.locator('[data-ruin-victory-status=previous]').waitFor();
    assert.equal(await page.evaluate(()=>window.victoryWrites),1,'repeat victory writes no additional achievement');
    await hit(page.locator('[data-fantasia-training-outcome-exit]'));
   }else{
    await page.locator('[data-training-action=spark]').tap();
    await page.locator('[data-training-cast=true]').waitFor();
    assert.equal(await clock(),frozen);assert.deepEqual(await posed(),location);assert.equal(await stored(),before);
    await hit(page.locator('[data-fantasia-training-exit]'));
   }
   await fieldTraining.waitFor({state:'detached'});assert(!await play.evaluate(e=>e.inert));
   assert.equal(await field.getAttribute('data-fantasia-hero'),hero);
   if(touch)assert.deepEqual(await posed(),location);
   if(touch)assert(Math.abs((await clock())-frozen)<12,'same world clock resumes, without counting time in training');
   if(!touch)await page.waitForFunction(()=>document.activeElement?.matches('[data-testid=gakuro-fantasia-canvas]'));
   // The detour does not enter the v1 save even on a reload with training still open.
   await hit(page.getByRole('button',{name:save,exact:true}));
   await open();await enter();const beforeReload=await stored();
   await launch(true);assert.equal(await fieldTraining.count(),0);
   assert.equal(await field.getAttribute('data-fantasia-hero'),hero);
   const restored=JSON.parse(beforeReload);
   assert.deepEqual(await posed(),Object.values(restored.position));
   assert((await clock())>=restored.worldMinute&&(await clock())<restored.worldMinute+12);
   assert.equal(restored.ruinVictory,touch?undefined:'ruin-sentinel');
   if(touch){assert.equal(restored.villageRequest,'inspected');assert.deepEqual(restored.discoveries,['inscription','lookout']);assert.equal(restored.hero,'magic-akari');}
   assert.equal(await stored(),beforeReload);
   await hit(page.locator('[data-fantasia-exit]'));await page.locator('[data-fantasia-title]').waitFor();
   const titleSlot=await stored();
   await hit(page.locator('[data-fantasia-open-training]'));const titleTraining=page.locator('[data-fantasia-training]');await titleTraining.waitFor();
   assert.equal(await titleTraining.getAttribute('data-training-mode'),'brief');
   assert.equal(await fieldTraining.count(),0);
   await hit(titleTraining.getByRole('button',{name:originalBack,exact:true}));
   await page.locator('[data-fantasia-title]').waitFor();assert.equal(await stored(),titleSlot);
   if(touch){
    // After proving the unfinished slot stays locked, exercise the same victory-gated route with a valid v1 fixture.
    await page.evaluate(key=>{const data=JSON.parse(localStorage.getItem(key));data.ruinVictory='ruin-sentinel';localStorage.setItem(key,JSON.stringify(data));},saveKey);
   }
   await launch(true);await toCourt();await courtPrompt.waitFor();
   const dividerPrompt=page.locator('[data-fantasia-interact=waterDivider]');
   const dividerDialog=page.locator('[data-fantasia-water-divider]');
   const toDivider=()=>drive('w','Z','below',-16.92);
   const backToCourt=()=>drive('s','Z','above',-12.58);
   const openDiscovery=async(prompt,dialog)=>{
    await prompt.waitFor();
    if(touch)await prompt.tap();else{await canvas.focus();await page.keyboard.press('KeyR');}
    await dialog.waitFor();
   };
   const closeDiscovery=async(dialog)=>{
    await hit(dialog.locator('footer button'));
    await dialog.waitFor({state:'detached'});
   };
   const ids=async()=>JSON.parse(await stored()).discoveries??[];
   await toDivider();assert.equal(await dividerPrompt.count(),0,'winning alone does not reveal the divider');
   await backToCourt();await courtPrompt.waitFor();
   if(!touch){
    await page.evaluate(()=>{window.discoveryWriteBlocks=['courtRelief'];});
    await openDiscovery(courtPrompt,courtDialog);
    await courtDialog.locator('[data-fantasia-discovery-save-error]').waitFor();
    assert.equal(await courtDialog.locator('[data-fantasia-divider-hint]').count(),0);
    await closeDiscovery(courtDialog);await toDivider();assert.equal(await dividerPrompt.count(),0);
    assert(!(await ids()).includes('courtRelief'));await backToCourt();
    await page.evaluate(()=>{window.discoveryWriteBlocks=[];});
   }
   const courtLocation=await posed();
   await openDiscovery(courtPrompt,courtDialog);
   await courtDialog.locator('[data-fantasia-divider-hint]').waitFor();
   if(process.env.FANTASIA_COURT_SHOTS)await page.screenshot({path:join(output,'gakurodia-court-'+lang+'.png')});
   await closeDiscovery(courtDialog);assert.deepEqual(await posed(),courtLocation);assert((await ids()).includes('courtRelief'));
   await launch(true);await toDivider();await dividerPrompt.waitFor();
   const dividerLocation=await posed();
   if(!touch){
    await page.evaluate(()=>{window.discoveryWriteBlocks=['waterDivider'];});
    await openDiscovery(dividerPrompt,dividerDialog);
    await dividerDialog.locator('[data-fantasia-discovery-save-error]').waitFor();
    assert(!(await ids()).includes('waterDivider'));
    await closeDiscovery(dividerDialog);
    await page.evaluate(()=>{window.discoveryWriteBlocks=[];});
   }
   await openDiscovery(dividerPrompt,dividerDialog);
   const names={ja:'二つに分かれる水路',en:'Where the Water Splits',hi:'ふたつに わかれる みずのみち'};
   await dividerDialog.getByRole('heading',{name:names[lang],exact:true}).waitFor();
   if(process.env.FANTASIA_COURT_SHOTS)await page.screenshot({path:join(output,'gakurodia-water-divider-'+lang+'.png')});
   await closeDiscovery(dividerDialog);assert.deepEqual(await posed(),dividerLocation);
   assert((await ids()).includes('waterDivider'));
   await launch(true);
   await hit(page.locator('[data-fantasia-open-journal]'));
   await page.locator('[data-fantasia-journal-entry=waterDivider]').waitFor();
   assert.equal(await page.locator('[data-fantasia-journal-entry=waterDivider]').count(),1);
   assert.equal(await page.locator('[data-fantasia-journal-entry=courtRelief]').count(),1);
   assert.deepEqual(errors,[]);
   console.log('PASS',lang,width,height,touch?'real touch, same hero and live return':'PC walk, genuine loss and victory, quota retry and repeat guard','two prerequisites, walkable divider, unchanged position and durable journal');
  }finally{await context.close();}
 }
}finally{await browser?.close();await server.close();}
