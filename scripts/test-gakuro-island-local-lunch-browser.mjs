import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-local-lunch-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-local-lunch',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const labels={
  ja:['工作台を開く','料理台を開く'],en:['Open workshop','Open cooking station'],hi:['こうさくだいを ひらく','りょうりだいを ひらく']
 };
 for(const q of spec){
  if(process.env.LOCAL_LUNCH_CASE&&process.env.LOCAL_LUNCH_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  let page;const errors=[];
  try{
   page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
   const act=loc=>q.touch?loc.tap():loc.click(),id='facility-lunch';
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた'},time);
    const w=e.getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
    const p=w.tiles.find(p=>Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1&&e.canWalk(w,p));
    s.position={x:p.x,z:p.z};s.coins=40;s.energy=18;
    Object.assign(s.inventory,{whiteRice:3,chickenThigh:3,gingerSoyGlaze:3,gardenRootMiso:3,cabbageSlaw:3,tomisatoWatermelon:3});
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return {door:e.islandFacilityDoor(w,'facility-lunch')};
   },{key,time});
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const doorButton=page.locator('[data-island-facility-entry='+id+']');
   async function open(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());await act(picker.getByRole('button',{name:q.start}));
    await act(page.getByRole('button',{name:q.resume}));
   }
   await open();
   await act(page.getByRole('button',{name:labels[q.lang][0],exact:true}));
   await act(page.getByRole('button',{name:labels[q.lang][1],exact:true}));
   const kitchen=page.locator('[data-island-interior=kitchen]');
   await kitchen.locator('[data-island-recipes-total="250"]').waitFor();
   await act(kitchen.locator('[data-kitchen-chapter=local]'));assert.equal(await kitchen.locator('[data-farm-cook]').count(),16);
   await act(kitchen.locator('[data-kitchen-batch="3"]'));
   for(const dish of ['toriteriMixedRice','freshWatermelonSlice','tomisatoSummerTray']){
    await act(kitchen.locator('[data-farm-cook='+dish+']'));
    const saved=await save();assert.equal(saved.inventory[dish],3);assert.ok(saved.recipeJournal.made.includes(dish));
   }
   assert.equal((await save()).inventory.toriteriMixedRice,0);assert.equal((await save()).energy,9);
   await act(kitchen.locator(':scope > header > button'));
   await walkToIslandFacility(page,id);
   await act(doorButton);
   const room=page.locator('[data-island-lunch]'),dialog=page.locator('[data-island-interior=lunch]');
   await act(room.locator('[data-lunch-menu="4"]'));await room.locator('[data-lunch-local]').waitFor();
   const review=room.locator('[data-lunch-review]');assert.equal(await review.isDisabled(),true);
   const atCounter=()=>page.waitForFunction(()=>document.querySelector('[data-island-lunch]')?.getAttribute('data-lunch-pos')==='3,2',null,{timeout:8000});
   if(!q.touch){await page.keyboard.down('KeyW');try{await atCounter();}finally{await page.keyboard.up('KeyW');}}
   else{
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();const b=await stick.boundingBox();assert(b);
    const c=await context.newCDPSession(page),x=b.x+b.width/2,y=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-23,id:1}]});
    try{await atCounter();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   await act(review);await act(room.locator('[data-lunch-cancel]'));
   assert.equal((await save()).lunchReceipt,undefined);assert.equal((await save()).inventory.tomisatoSummerTray,3);
   await act(review);
   if(q.lang==='ja'){
    await page.evaluate(k=>{
     const set=Storage.prototype.setItem;window.restoreLunchQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.lunchReceipt)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};
    },key);
    await act(room.locator('[data-lunch-confirm]'));await room.locator('[data-lunch-confirm]').waitFor();
    assert.equal((await save()).lunchReceipt,undefined);assert.equal((await save()).inventory.freshWatermelonSlice,3);
    await page.evaluate(()=>window.restoreLunchQA());
   }
   await act(room.locator('[data-lunch-confirm]'));await room.locator('[data-lunch-served]').waitFor();
   const finished=await save();assert.equal(finished.lunchReceipt.menu,4);assert.equal(finished.inventory.tomisatoSummerTray,1);assert.equal(finished.inventory.freshWatermelonSlice,1);
   assert.equal(finished.energy,9);assert.equal(finished.coins,496);assert.deepEqual(finished.position,baseline.door);
   assert.equal(await room.locator('[data-lunch-menu="5"]').isDisabled(),true);
   if(q.lang==='ja')await page.screenshot({path:join(output,'tomisato-lunch-ja.png'),timeout:6000,animations:'disabled'}).catch(()=>{});
   await act(dialog.locator(':scope > header > button'));await open(true);await act(doorButton);
   await room.locator('[data-lunch-served]').waitFor();
   assert.equal(await room.locator('[data-lunch-menu="4"]').getAttribute('aria-pressed'),'true');
   assert.equal((await save()).inventory.freshWatermelonSlice,1);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'cook new chicken rice and fruit, walk to actual lunch room, two servings, cancel/no-stock-loss, one receipt and reload');
  }catch(error){console.log('FAIL',q.lang,errors,error);await page?.screenshot({path:join(output,'local-lunch-diagnostic-'+q.lang+'.png'),timeout:2500,animations:'disabled'}).catch(()=>{});throw error;}
  finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
