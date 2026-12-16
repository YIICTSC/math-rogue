import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;

try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three','three/addons/loaders/GLTFLoader.js','three/addons/utils/SkeletonUtils.js']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test',key='gakuro-island-save-v1';
 const langs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',fail:'料理もコインも変えていません'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',fail:'Meals and coins are unchanged'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',fail:'りょうりも コインも そのままです'},
 ];
 for(const spec of langs){
  if(process.env.DEEP_SEA_CASE&&spec.lang!==process.env.DEEP_SEA_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja',reducedMotion:spec.lang==='en'?'reduce':'no-preference'});
  if(spec.lang==='hi')await context.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(kind,...args){return /^webgl/.test(kind)?null:get.call(this,kind,...args);};
  });
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const start=await page.evaluate(async({key,time,lang})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real'},time);
    const w=e.getIslandForState(s),p=e.islandFacilityDoor(w,'facility-museum');
    s.position={x:p.x,z:p.z};s.coins=40;s.energy=17;s.avatar='magic-minato';
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return s.position;
   },{key,time,lang:spec.lang});
   const gallery=page.locator('[data-island-deep-gallery]');
   const enterGallery=async()=>{
    await act(page.locator('[data-island-facility-entry=facility-museum]'));
    await act(page.locator('[data-museum-deep-open]'));await gallery.waitFor();
   };
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));

   };
   const inspect=gallery.locator('[data-deep-inspect]'), lobby=gallery.locator('.island-deep-lobby-stage');
   const move=async(x,z,dx,dz,key)=>{
    const wait=()=>page.waitForFunction(({x,z})=>{
     const p=document.querySelector('[data-deep-pose]')?.getAttribute('data-deep-pose')?.split(',').map(Number);
     return p&&Math.abs(p[0]-x)<.31&&Math.abs(p[1]-z)<.31;
    },{x,z},{timeout:10000});
    if(spec.lang==='ja'){await page.keyboard.down(key);try{await wait();}finally{await page.keyboard.up(key);}return;}
    const stick=gallery.locator('.island-stick');await stick.scrollIntoViewIfNeeded();const b=await stick.boundingBox();assert(b);
    const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*31,y:cy+dz*31,id:1}]});
    try{await wait();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   };
   const openWindow=async id=>{
    await page.waitForFunction(id=>document.querySelector('[data-island-deep-gallery]')?.getAttribute('data-deep-near')===id,id);
    const pos=await gallery.getAttribute('data-deep-pose');
    if(spec.lang==='ja')await page.keyboard.press('e'); else await act(inspect);
    await gallery.locator('[data-deep-inspection='+id+']').waitFor();
    if(spec.width<=520){
     const header=gallery.locator('[data-facility-inspection] .island-service-header');
     const title=await header.locator('h3').boundingBox(),back=await header.locator('[data-island-service-close]').boundingBox();
     assert(title&&back&&title.width>=110&&back.height>=44,'mobile inspection keeps room for both the title and the return action');
    }
    assert.equal(await gallery.getAttribute('data-deep-pose'),pos);
   };
   const closeWindow=async()=>{
    const pos=await gallery.getAttribute('data-deep-pose');
    await act(gallery.locator('[data-island-service-close]'));
    assert.equal(await gallery.getAttribute('data-deep-pose'),pos);
   };
   const lamp=gallery.locator('[data-deep-toggle-lamp]'),record=gallery.locator('[data-deep-record]');
   const count=n=>gallery.locator('[data-deep-observed="'+n+'"]').waitFor();
   await open();await enterGallery();await count(0);
   assert(await inspect.isDisabled(),'no inspection from the doorway');
   const representation=spec.lang==='hi'?'plan':'webgl';
   await lobby.locator('xpath=self::*[@data-deep-lobby="'+representation+'"]').waitFor();
   if(spec.lang==='hi')assert(await lobby.locator('[data-island-room-avatar=magic-minato]').count());
   else await lobby.locator('xpath=self::*[@data-deep-hero="magic-minato" and @data-deep-hero-render="model"]').waitFor();
   await move(5,1.25,0,-1,'w');await move(2,1.25,-1,0,'a');
   await page.screenshot({path:join(output,'deep-sea-walk-'+spec.lang+'.png')});
   await openWindow('sunlit');
   const viewport=gallery.locator('.island-deep-porthole'),canvas=viewport.locator('canvas');
   if(spec.lang!=='hi'){
    await viewport.locator('[data-deep-render=webgl]').waitFor();
    assert(await canvas.isVisible());
    const size=await canvas.evaluate(x=>[x.width,x.height]);assert(size[0]>100&&size[1]>50);
    const first=await canvas.screenshot();await page.waitForTimeout(480);const second=await canvas.screenshot();
    assert.equal(first.equals(second),spec.lang==='en','Only the no-preference canvas should be animated');
   }else{
    await viewport.locator('[data-deep-render=illustration]').waitFor();
    assert(await viewport.locator('svg').isVisible());
   }
   await act(record);await count(1);
   await closeWindow();await move(5,1.25,1,0,'d');await openWindow('twilight');await act(lamp);assert(await record.isDisabled());
   await act(lamp);await act(record);await count(2);
   if(spec.lang==='ja'){
    await viewport.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'deep-sea-lantern-ja.png')});
   }
   await closeWindow();await move(8,1.25,1,0,'d');await openWindow('midnight');assert(await record.isDisabled());
   const dark=spec.lang==='en'?await canvas.screenshot():null;await act(lamp);
   if(dark)assert(!dark.equals(await canvas.screenshot()),'Lamp must change actual rendered pixels even with reduced motion');
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreDeepQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.deepSeaLog?.observed.includes('midnight'))throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(record);await gallery.locator('[data-deep-result=save-failed]').waitFor();await count(2);
    await page.evaluate(()=>window.restoreDeepQA());
   }
   await act(record);await count(3);await gallery.locator('[data-deep-result=recorded]').waitFor();
   const saved=await payload();
   assert.deepEqual(saved.deepSeaLog.observed,['sunlit','twilight','midnight']);assert.equal(saved.energy,17);assert.equal(saved.coins,40);assert.deepEqual(saved.position,start);
   await gallery.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'deep-sea-midnight-'+spec.lang+'.png')});
   if(spec.lang==='ja'){
    const didLose=await canvas.evaluate(c=>{const ext=c.getContext('webgl2')?.getExtension('WEBGL_lose_context');ext?.loseContext();return !!ext;});
    if(didLose){await viewport.locator('[data-deep-render=illustration]').waitFor();assert(await viewport.locator('svg').isVisible());await count(3);}
   }
   await closeWindow();await act(gallery.locator('[data-deep-back]'));assert.equal(await page.locator('.island-deep-canvas').count(),0);
   await open();await enterGallery();await count(3);
   await move(5,1.25,0,-1,'w');await move(8,1.25,1,0,'d');await openWindow('midnight');assert(await record.isDisabled());
   assert.deepEqual(errors,[]);
   console.log('PASS deep-sea gallery '+spec.lang+' '+spec.width+'×'+spec.height+': keyboard/touch walking, selected protagonist, three depths, light interaction, persistent observation, no inventory, currency or energy changes.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
