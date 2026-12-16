import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.FANTASIA_RIDGE_SHOTS?resolve(process.env.FANTASIA_RIDGE_SHOTS):await mkdtemp(join(tmpdir(),'fantasia-ridge-'));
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
  {lang:'ja',width:1200,height:760,touch:false,title:'風渡りの稜線'},
  {lang:'en',width:390,height:844,touch:true,title:'Windpass Ridge'},
  {lang:'hi',width:844,height:390,touch:true,title:'かぜわたりの おね'},
 ];
 for(const {lang,width,height,touch,title} of specs){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:lang==='en'?'en-US':'ja-JP'});
  const page=await context.newPage();page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try {
   if(touch)await page.addInitScript(key=>{
    // Resume beyond the reading radius and use the actual stick to approach.
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,position:{x:-10.8,z:-44,yaw:0,pitch:-.1},view:'third',worldMinute:600,villageRequest:'inspected'}));
   },saveKey);
   await page.goto(url+'?debug=1&lang='+lang,{waitUntil:'commit'});
   await page.locator(entry).click();await page.locator(touch?'[data-fantasia-continue]':'[data-fantasia-start]').click();
   const field=page.locator('[data-fantasia-field]'),canvas=page.getByTestId('gakuro-fantasia-canvas');
   const dialog=page.getByRole('dialog',{name:title,exact:true}),prompt=page.locator('[data-fantasia-interact=lookout]');
   const close=page.locator('[data-fantasia-close-ridge]');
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
   await canvas.waitFor();assert.equal(await prompt.count(),0);
   if(!touch){
    await canvas.focus();await page.keyboard.press('KeyR');assert.equal(await dialog.count(),0);
    // Follow the actual clue from the stone, retrace to the village fork, then go north.
    await drive('w','Z','below',-1.5);await drive('d','X','above',20);
    await drive('w','Z','below',-6.45);await drive('d','X','above',34.5);
    await page.locator('[data-fantasia-interact=inscription]').waitFor();
    assert.equal(await prompt.count(),0);
    await canvas.focus();await page.keyboard.press('KeyR');
    const stone=page.locator('[data-fantasia-inscription]');
    await stone.getByText('探索の手がかり',{exact:true}).waitFor();
    await page.keyboard.press('Escape');await stone.waitFor({state:'detached'});
    await drive('a','X','below',26.8);await drive('s','Z','above',-1.6);
    await drive('a','X','below',0.1);
    await drive('w','Z','below',-23);await drive('a','X','below',-8);
    await drive('w','Z','below',-36);await drive('a','X','below',-10.8);
   }
   await drive('w','Z','below',-48.4);await prompt.waitFor();
   assert.equal(await page.locator('[data-fantasia-interact=inscription]').count(),0);
   if(!touch){
    await canvas.focus();await page.keyboard.down('w');
    await prompt.waitFor({state:'detached'});await page.keyboard.up('w');await prompt.waitFor();
    await page.keyboard.press('Space');await page.locator('[data-fantasia-grounded=false]').waitFor();
    assert.equal(await prompt.count(),0,'cannot read airborne');await prompt.waitFor();
   }
   if(process.env.FANTASIA_RIDGE_SHOTS&&lang==='ja')await page.screenshot({path:join(output,'ridge-approach-ja.png')});
   const show=async()=>{if(touch)await prompt.tap();else{await canvas.focus();await page.keyboard.press('KeyR');}await dialog.waitFor();};
   await show();assert.equal(await dialog.locator('.gf-request-body').count(),2);
   const area=await dialog.boundingBox();assert(area&&area.x>=0&&area.y>=0&&area.x+area.width<=width&&area.y+area.height<=height);
   assert(await page.locator('.gf-play-layer').evaluate(e=>e.inert));
   if(process.env.FANTASIA_RIDGE_SHOTS)await page.screenshot({path:join(output,'ridge-read-'+lang+'.png')});
   if(touch)await close.tap();else await page.keyboard.press('Escape');
   await dialog.waitFor({state:'detached'});assert.equal(await field.getAttribute('data-fantasia-paused'),'false');
   await drive('s','Z','above',-46);assert.equal(await prompt.count(),0);
   await drive('w','Z','below',-48.4);await prompt.waitFor();await show();await hit(close);
   await dialog.waitFor({state:'detached'});await hit(page.locator('[data-fantasia-exit]'));
   const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
   assert.equal(saved.version,1);assert.equal(saved.villageRequest,touch?'inspected':undefined);
   assert(!Object.keys(saved).some(k=>/inscription|ruin|clue|ridge|lookout/i.test(k)));
   assert.deepEqual(errors,[]);
   console.log('PASS',lang,width,height,touch?'touch approach from Continue':'keyboard from spawn via stone and village fork','read, close, leave/reapproach, v1 quest save unchanged');
  }finally{await context.close();}
 }
}finally{await browser?.close();await server.close();}
