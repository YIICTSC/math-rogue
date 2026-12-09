import {armCivicStop,routeCivicHero,civicScreenshot,disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';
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
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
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
  if(process.env.HISTORY_GALLERY_CASE&&spec.lang!==process.env.HISTORY_GALLERY_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  await disableCivicWebgl(context);
  const page=await context.newPage(),errors=[],hero='magic-minato',fallback=process.env.CIVIC_FALLBACK==='1';
  await routeCivicHero(page,hero);
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const start=await page.evaluate(async({key,time,lang})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real',avatar:'magic-minato'},time);
    s.wardrobe={version:1,revision:1,owned:['petal'],wear:'petal'};
    const w=e.getIslandForState(s),p=e.islandFacilityDoor(w,'facility-museum');
    s.position={x:p.x,z:p.z};s.coins=40;s.energy=17;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return s.position;
   },{key,time,lang:spec.lang});
   const gallery=page.locator('[data-island-history-gallery]');
   const enterGallery=async()=>{
    await act(page.locator('[data-island-facility-entry=facility-museum]'));
    await act(page.locator('[data-museum-history-open]'));await gallery.waitFor();
    const stage=gallery.locator('[data-store-room=history][data-store-renderer='+(fallback?'map':'webgl')+']');
    await stage.waitFor();
    if(fallback)await stage.locator('.island-history-floor').waitFor();
    else {
     const chosen=stage.locator('[data-room-hero='+hero+'][data-room-wear=petal]');
     await chosen.waitFor();
     if(process.env.ISLAND_HERO_ASSETS)await chosen.and(stage.locator('[data-room-hero-render=model]')).waitFor();
     const canvas=await stage.locator('canvas').boundingBox();
     assert(canvas&&canvas.width>=140&&canvas.height>=125);
    }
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
   async function move(x,z,dx,dz,k){
    const touch=spec.lang!=='ja';
    const exact=await armCivicStop(page,{attr:'data-history-pose',x,z,dx,dz,key:k,tolerance:.16,axisTolerance:.25,touch});
    if(!touch){
     await page.keyboard.down(k);try{await exact();}finally{await page.keyboard.up(k);}
    }else{
     const stick=gallery.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
     const box=await stick.boundingBox(),sx=box.x+box.width/2,sy=box.y+box.height/2,cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+dx*26,y:sy+dz*26,id:1}]});
     try{await exact();}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    }
   }
   const inspect=id=>act(gallery.locator('[data-history-inspect='+id+']'));
   const submit=gallery.locator('[data-history-submit]'),status=id=>gallery.locator('[data-history-status='+id+']').waitFor();
   await open();await enterGallery();assert(await submit.isDisabled());
   await move(2,5,-1,0,'KeyA');await move(2,2,0,-1,'KeyW');await move(1,2,-1,0,'KeyA');
   await inspect('ferry');await gallery.locator('[data-history-evidence=ferry]').waitFor();
   await gallery.locator('.island-history-map').scrollIntoViewIfNeeded();
   await civicScreenshot(context,page,output,'history-reading-'+spec.lang);
   await move(3,2,1,0,'KeyD');await inspect('bridge');
   await move(5,2,1,0,'KeyD');await inspect('market');
   assert.deepEqual((await payload()).islandHistory.read,['ferry','bridge','market']);
   await move(4,2,-1,0,'KeyA');await move(4,4,0,1,'KeyS');
   await act(submit);await status('try-again');assert.equal((await payload()).islandHistory.timeline,false);
   await act(gallery.locator('[data-history-down=market]'));await act(gallery.locator('[data-history-down=market]'));
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreHistoryQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.islandHistory?.timeline)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(submit);await status('save-failed');assert.equal((await payload()).islandHistory.timeline,false);
    await page.evaluate(()=>window.restoreHistoryQA());
   }
   await act(submit);await status('arranged');await gallery.locator('[data-history-table=saved]').waitFor();
   const final=await payload();assert(final.islandHistory.timeline);assert.equal(final.avatar,hero);assert.equal(final.energy,17);assert.equal(final.coins,40);assert.deepEqual(final.position,start);
   await gallery.scrollIntoViewIfNeeded();await civicScreenshot(context,page,output,'history-timeline-'+spec.lang);
   await act(gallery.locator('[data-history-back]'));await gallery.waitFor({state:'detached'});
   await open();await enterGallery();await gallery.locator('[data-history-table=saved]').waitFor();
   if(spec.lang==='ja'){
    await page.keyboard.down('KeyS');
    try{await gallery.waitFor({state:'detached',timeout:5000});}finally{await page.keyboard.up('KeyS');}
    await page.locator('[data-museum-history-open]').waitFor();
   }
   assert.deepEqual(errors,[]);
   console.log('PASS history gallery '+spec.lang+' '+spec.width+'×'+spec.height+': actual source visits, timeline rearrangement, conservation and persisted reload.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
