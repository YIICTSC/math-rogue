import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.FANTASIA_INN_SHOTS?resolve(process.env.FANTASIA_INN_SHOTS):await mkdtemp(join(tmpdir(),'fantasia-journal-'));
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
  {lang:'ja',width:1200,height:760,touch:false,title:'宿の受付'},
  {lang:'en',width:390,height:844,touch:true,title:'Inn reception'},
  {lang:'hi',width:844,height:390,touch:true,title:'やどの うけつけ'},
 ];
 for(const {lang,width,height,touch,title} of specs){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:lang==='en'?'en-US':'ja-JP'});
  const page=await context.newPage();page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try {
   await page.addInitScript(({key,touch})=>{
    const original=Storage.prototype.setItem;
    if(touch&&!localStorage.getItem(key))original.call(localStorage,key,JSON.stringify({version:1,position:{x:0,z:13.3,yaw:0,pitch:-.1},view:'third',worldMinute:1260,villageRequest:'inspected',discoveries:['inscription','lookout']}));
    window.restWrites=0;
    Storage.prototype.setItem=function(k,value){
     if(k===key&&JSON.parse(value).worldMinute===1770){
      if(window.denyRest)throw new DOMException('fixture quota','QuotaExceededError');
      window.restWrites++;
     }
     return original.call(this,k,value);
    };
   },{key:saveKey,touch});
   const launch=async(reload=false)=>{
    if(reload)await page.reload({waitUntil:'commit'});else await page.goto(url+'?debug=1&lang='+lang,{waitUntil:'commit'});
    await page.locator(entry).click();await page.locator(touch||reload?'[data-fantasia-continue]':'[data-fantasia-start]').click();
    await canvas.waitFor();
   };
   const canvas=page.getByTestId('gakuro-fantasia-canvas'),world=page.locator('.gf-world');
   const dialog=page.getByRole('dialog',{name:title,exact:true}),button=page.locator('[data-fantasia-interact=inn]');
   const rest=page.locator('[data-fantasia-rest]'),close=page.locator('[data-fantasia-close-inn]');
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
   const stored=async()=>await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
   const open=async()=>{
    await button.waitFor();
    if(touch)await button.tap();else{await canvas.focus();await page.keyboard.press('KeyR');}
    await dialog.waitFor();assert.equal(await dialog.getAttribute('data-fantasia-inn'),'offer');
    assert(await page.locator('.gf-play-layer').evaluate(e=>e.inert));
   };
   await launch();
   assert.equal(await button.count(),0);
   if(!touch)await drive('w','Z','below',13.35);
   await drive('a','X','below',-6.52);
   await open();const beforeCancel=await clock();
   await hit(close);await dialog.waitFor({state:'detached'});assert((await clock())-beforeCancel<10);
   await open();const before=await clock();
   const posed=await world.evaluate(e=>[e.dataset.fantasiaX,e.dataset.fantasiaZ,e.dataset.fantasiaYaw,e.dataset.fantasiaPitch].map(Number));
   if(!touch){
    await page.evaluate(()=>{
     Object.defineProperty(document,'hidden',{configurable:true,value:true});
     document.dispatchEvent(new Event('visibilitychange'));
     document.querySelector('[data-fantasia-rest]').click();
    });
    assert.equal(await dialog.getAttribute('data-fantasia-inn'),'offer');assert.equal(await clock(),before);
    await page.evaluate(()=>{delete document.hidden;window.denyRest=true;});
    await hit(rest);assert.equal(await dialog.getAttribute('data-fantasia-inn'),'failed');
    assert.equal(await clock(),before);assert.notEqual((await stored())?.worldMinute,1770);
    await page.evaluate(()=>{window.denyRest=false;});
   }
   if(touch)await rest.tap();else await rest.evaluate(button=>{button.click();button.click();});
   await page.locator('[data-fantasia-inn=rested]').waitFor();
   assert.equal(await clock(),1770);assert.equal(await world.getAttribute('data-fantasia-phase'),'dawn');
   const saved=await stored();
   assert.equal(saved.worldMinute,1770);assert.equal(saved.version,1);assert.equal(saved.view,'third');
   assert.deepEqual(Object.values(saved.position),posed);
   assert.equal(saved.villageRequest,touch?'inspected':undefined);
   assert.deepEqual(saved.discoveries,touch?['inscription','lookout']:undefined);
   assert.equal(await rest.count(),0);assert.equal(await page.evaluate(()=>window.restWrites),1);
   await close.focus();
   if(process.env.FANTASIA_INN_SHOTS)await page.screenshot({path:join(output,'gakurodia-inn-'+lang+'.png')});
   // Reload while the completed modal has the clock frozen exactly at dawn.
   await launch(true);
   await page.waitForFunction(()=>{const t=Number(document.querySelector('.gf-world')?.dataset.fantasiaTime);return t>=1770&&t<1790;});
   await open();const beforeForeign=await clock();
   const foreign={...saved,worldMinute:845};
   const other=await context.newPage();
   try{
    await other.goto(new URL('/inn-storage-writer',url).href,{waitUntil:'domcontentloaded'});
    await other.evaluate(({key,foreign})=>localStorage.setItem(key,JSON.stringify(foreign)),{key:saveKey,foreign});
   }finally{await other.close();}
   await hit(rest);assert.equal(await dialog.getAttribute('data-fantasia-inn'),'foreign');
   assert.equal(await clock(),beforeForeign);assert.equal(await rest.count(),0);assert.deepEqual(await stored(),foreign);
   await hit(close);await hit(page.locator('[data-fantasia-exit]'));await page.locator('[data-fantasia-title]').waitFor();
   assert.deepEqual(await stored(),foreign,'old screen must not overwrite the replacement on exit');
   assert.deepEqual(errors,[]);
   console.log('PASS',lang,width,height,touch?'real touch':'PC walk + hidden/quota retry','cancel, exact dawn, v1 Continue, duplicate guard, stale owner');
  }finally{await context.close();}
 }
}finally{await browser?.close();await server.close();}
