import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.FANTASIA_JOURNAL_SHOTS?resolve(process.env.FANTASIA_JOURNAL_SHOTS):await mkdtemp(join(tmpdir(),'fantasia-journal-'));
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
  {lang:'ja',width:1200,height:760,touch:false,title:'探索手帳',fresh:'新しく始める'},
  {lang:'en',width:390,height:844,touch:true,title:'Field journal',fresh:'Start over'},
  {lang:'hi',width:844,height:390,touch:true,title:'たんけんてちょう',fresh:'あたらしく はじめる'},
 ];
 for(const {lang,width,height,touch,title,fresh} of specs){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:lang==='en'?'en-US':'ja-JP'});
  const page=await context.newPage();page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try {
   await page.addInitScript(({key,touch})=>{
    const original=Storage.prototype.setItem;
    window.discoveryWrites=0;
    Storage.prototype.setItem=function(k,value){
     if(k===key){
      const notes=JSON.parse(value).discoveries??[];
      const old=JSON.parse(this.getItem(key)??'null')?.discoveries??[];
      if(JSON.stringify(notes)!==JSON.stringify(old)){
       window.discoveryWrites++;
       if(window.blockDiscoveryWrite)throw new DOMException('fixture quota','QuotaExceededError');
      }
     }
     return original.call(this,k,value);
    };
    if(touch&&!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,position:{x:27,z:-6.5,yaw:0,pitch:-.1},view:'third',worldMinute:600,villageRequest:'inspected',discoveries:{lookout:true}}));
   },{key:saveKey,touch});
   const launch=async(reload=false)=>{
    if(reload)await page.reload({waitUntil:'commit'});else await page.goto(url+'?debug=1&lang='+lang,{waitUntil:'commit'});
    await page.locator(entry).click();await page.locator(touch||reload?'[data-fantasia-continue]':'[data-fantasia-start]').click();
    await canvas.waitFor();
   };
   const field=page.locator('[data-fantasia-field]'),canvas=page.getByTestId('gakuro-fantasia-canvas');
   const dialog=page.getByRole('dialog',{name:title,exact:true}),button=page.locator('[data-fantasia-open-journal]');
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
   const check=async(expected,shot)=>{
    const coordinates=()=>page.locator('.gf-world').evaluate(e=>[e.dataset.fantasiaX,e.dataset.fantasiaZ,e.dataset.fantasiaYaw,e.dataset.fantasiaPitch]);
    if(touch)await button.tap();
    else{await button.focus();await page.keyboard.press('Enter');}
    await dialog.waitFor();
    const before=await coordinates(); // The fresh paused snapshot supersedes the throttled moving report.
    assert.equal(await dialog.locator('[data-fantasia-journal-count]').textContent(),expected.length+'/3');
    assert.deepEqual(await dialog.locator('[data-fantasia-journal-entry]').evaluateAll(items=>items.map(e=>e.dataset.fantasiaJournalEntry)),expected);
    const clueWords={ja:'北へ続く街道',en:'north road to Windpass Ridge',hi:'きたへ つづく みち'};
    assert.equal((await dialog.textContent()).includes(clueWords[lang]),expected.includes('inscription'));
    const text=await dialog.textContent();
    const northWords={ja:['重なる山影','街道がここで途切れ'],en:['Layers of mountains','The road ends here'],hi:['かさなる やまかげ','みちは ここで おわり']};
    for(const fragment of northWords[lang])assert.equal(text.includes(fragment),expected.includes('northOverlook'));
    assert(!text.includes({ja:'道の終わり',en:'Trail end',hi:'みちの おわり'}[lang]));
    assert(await page.locator('.gf-play-layer').evaluate(e=>e.inert));
    const area=await dialog.boundingBox();assert(area&&area.x>=0&&area.y>=0&&area.x+area.width<=width&&area.y+area.height<=height);
    const heading=await dialog.getByRole('heading',{name:title,exact:true}).boundingBox();
    const backBox=await dialog.locator('[data-fantasia-close-journal]').boundingBox();
    assert(heading&&heading.y>=area.y&&backBox&&backBox.y+backBox.height<=area.y+area.height,'journal title and Back fit together');
    assert(await dialog.evaluate(e=>e.scrollHeight<=e.clientHeight+1),'only the discovery list can scroll');
    if(shot&&process.env.FANTASIA_JOURNAL_SHOTS)await page.screenshot({path:join(output,shot)});
    if(touch)await dialog.locator('[data-fantasia-close-journal]').tap();
    else if(expected.length){
     await page.keyboard.press('Tab');
     assert(await dialog.locator('[data-fantasia-journal-list]').evaluate(e=>e===document.activeElement));
     await page.keyboard.press('Tab');await page.keyboard.press('Enter');
    }else await page.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});assert.equal(await field.getAttribute('data-fantasia-paused'),'false');
    assert.deepEqual(await coordinates(),before,'closing the journal keeps exploration position and view');
    if(!touch)await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-fantasia-open-journal'));
   };
   const locations={inscription:'inscription',lookout:'ridge',northOverlook:'north-overlook'};
   const open=async(id)=>{
    const prompt=page.locator('[data-fantasia-interact='+id+']');
    await prompt.waitFor();
    if(touch)await prompt.tap();else{await canvas.focus();await page.keyboard.press('KeyR');}
    const reading=page.locator('[data-fantasia-'+locations[id]+']');
    await reading.waitFor();return reading;
   };
   const close=async(id)=>{
    await hit(page.locator('[data-fantasia-close-'+locations[id]+']'));
   };
   await launch();await check([]);
   if(!touch){
    await drive('w','Z','below',-1.5);await drive('d','X','above',20);await drive('w','Z','below',-6.45);
   }
   await drive('d','X','above',34.5);
   // Seeing the interaction is not a discovery; an actual read must commit first.
   await check([]);
   if(!touch){
    await page.evaluate(()=>{window.blockDiscoveryWrite=true;});
    const reading=await open('inscription');
    await reading.locator('[data-fantasia-discovery-save-error]').waitFor();
    await close('inscription');await check([]);
    assert(!await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'null')?.discoveries,saveKey));
    await page.evaluate(()=>{window.blockDiscoveryWrite=false;});
   }
   await open('inscription');await close('inscription');await check(['inscription']);
   const writes=await page.evaluate(()=>window.discoveryWrites);
   await open('inscription');await close('inscription');await check(['inscription']);
   assert.equal(await page.evaluate(()=>window.discoveryWrites),writes,'duplicates do not write findings');
   await drive('a','X','below',26.8);await drive('s','Z','above',-1.6);await drive('a','X','below',0.1);
   await drive('w','Z','below',-23);await drive('a','X','below',-8);
   await drive('w','Z','below',-36);await drive('a','X','below',-10.8);await drive('w','Z','below',-48.4);
   const previous=['inscription','lookout'],all=[...previous,'northOverlook'];
   await open('lookout');await close('lookout');await check(previous);
   // This actual two-discovery v1 slot matches the old release shape exactly.
   await hit(page.locator('[data-fantasia-exit]'));await page.locator('[data-fantasia-title]').waitFor();
   assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).discoveries,saveKey),previous);
   await launch(true);await check(previous);
   await drive('w','Z','below',-57);await drive('d','X','above',-6);
   await drive('w','Z','below',-65);await drive('d','X','above',-2);
   await drive('w','Z','below',-69);await drive('d','X','above',4);
   await drive('w','Z','below',-72);await drive('d','X','above',7.35);await drive('w','Z','below',-74);
   await check(previous);
   const prompt=page.locator('[data-fantasia-interact=northOverlook]');
   await prompt.waitFor();
   if(!touch){
    await canvas.focus();
    await page.keyboard.press('Space');
    await page.locator('[data-fantasia-grounded=false]').waitFor();
    assert.equal(await prompt.count(),0,'no airborne observation');
    await prompt.waitFor();
    await page.evaluate(()=>{window.blockDiscoveryWrite=true;});
    const reading=await open('northOverlook');
    await reading.locator('[data-fantasia-discovery-save-error]').waitFor();
    await close('northOverlook');await check(previous);
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).discoveries,saveKey),previous);
    await page.evaluate(()=>{window.blockDiscoveryWrite=false;});
   }
   const view=await open('northOverlook');
   assert.equal(await view.locator('.gf-request-body').count(),2);
   if(process.env.FANTASIA_JOURNAL_SHOTS)await page.screenshot({path:join(output,'overlook-read-'+lang+'.png')});
   await close('northOverlook');await check(all,'journal-three-'+lang+'.png');
   const afterThirdWrites=await page.evaluate(()=>window.discoveryWrites);
   await open('northOverlook');await close('northOverlook');await check(all);
   assert.equal(await page.evaluate(()=>window.discoveryWrites),afterThirdWrites);
   await hit(page.locator('[data-fantasia-exit]'));await page.locator('[data-fantasia-title]').waitFor();
   const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
   assert.equal(saved.version,1);assert.equal(saved.villageRequest,touch?'inspected':undefined);
   assert.deepEqual(saved.discoveries,all);assert(saved.position.z < -73);
   await launch(true);await check(all);
   await hit(page.locator('[data-fantasia-exit]'));await hit(page.locator('[data-fantasia-start]'));
   await hit(page.getByRole('button',{name:fresh,exact:true}));await canvas.waitFor();await check([]);
   await hit(page.locator('[data-fantasia-exit]'));await page.locator('[data-fantasia-title]').waitFor();
   const clean=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
   assert.equal(clean.discoveries,undefined);assert.equal(clean.villageRequest,undefined);
   assert.deepEqual(errors,[]);
   console.log('PASS',lang,width,height,touch?'real touch':'keyboard/new spawn with quota failure and retry','0/3→2/3 legacy Continue→3/3, duplicate read, Continue and new voyage');
  }finally{await context.close();}
 }
}finally{await browser?.close();await server.close();}
