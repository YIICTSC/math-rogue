import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {civicScreenshot} from './fixtures/island-civic-room-proof.mjs';
const tmp=await mkdtemp(join(tmpdir(),'island-meal-sale-entry-')),route='/island-meal-sale';
const shots=process.env.ISLAND_MEAL_SALE_SHOTS;if(shots)await mkdir(shots,{recursive:true});
const first=new Date('2026-12-03T10:00:00+09:00');
const specs=[
 ['ja',1280,800,'計算',/1(?:けた|ケタ)のたし算/,'この条件で開始',/つづきから/],
 ['en',390,844,'Math',/Math G1: Addition and Subtraction/i,'Start with These Settings',/Continue/],
 ['hi',844,390,'けいさん',/1(?:けた|ケタ)の *たし(?:算|ざん)/,/この\s*じょうけんで\s*(?:はじめる|かいし)/,/つづきから/],
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(tmp,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-shipping-launcher',configureServer(s){s.middlewares.use(route,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 for(const [lang,width,height,subject,unit,start,resume] of specs.filter(([lang])=>!process.env.ISLAND_MEAL_SALE_CASE||process.env.ISLAND_MEAL_SALE_CASE.split(',').includes(lang))){
  const touch=width<900,page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Asia/Tokyo',locale:lang==='en'?'en-US':'ja-JP'});
  const press=l=>touch?l.tap():l.click(),errors=[];
  page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const put=Storage.prototype.setItem;
   if(new URLSearchParams(location.search).get('lang')==='hi'){const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:ctx.call(this,t,...a);};}
   Storage.prototype.setItem=function(key,value){
    if(window.__failSale&&key==='gakuro-island-save-v1'&&JSON.parse(value).state?.coins>17)
     throw new DOMException('test quota','QuotaExceededError');
    return put.call(this,key,value);
   };
  });
  await page.clock.setFixedTime(first);
  await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+route+'?lang='+lang);
  await page.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor();
  await page.evaluate(async()=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const base=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた'});
   const world=e.getIsland(base.seed),shop=world.entities.find(p=>p.id==='shop');
   const s=world.tiles.filter(p=>e.canWalk(world,p)&&Math.abs(shop.x-p.x)+Math.abs(shop.z-p.z)===1)
    .map(p=>({...base,position:{x:p.x,z:p.z},coins:17,energy:9,recipeJournal:{version:1,made:['tomatoSalad','potatoFlatbread']},inventory:{...base.inventory,tomato:1,tomatoSalad:4,potatoFlatbread:8}}))
    .find(test=>e.interact(test).code==='shop');
   if(!s)throw Error('no actual reachable shop route');
   localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(s));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
  });
  const open=async()=>{
   await press(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const chooser=page.locator('[data-island-problem-entry]');
   await press(chooser.getByRole('button',{name:subject,exact:true}));await press(chooser.getByRole('button',{name:unit}).first());
   await press(chooser.getByRole('button',{name:start,exact:typeof start==='string'}));await press(page.getByRole('button',{name:resume}));
   if(touch)await press(page.locator('.island-use'));else await page.keyboard.press('e');
   await page.locator('[data-island-meal-sale]').waitFor();
  };
  const get=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
  const panel=page.locator('[data-island-meal-sale]'),hit=id=>press(panel.locator('[data-meal-sale-'+id+']'));
  const status=value=>panel.locator('[data-meal-sale-status='+value+']');
  await open();
  const before=await get();assert.equal(before.energy,9);
  assert.equal(await panel.locator('select option').count(),2);
  await hit('filter=bakery');assert.equal(await panel.locator('select').inputValue(),'potatoFlatbread');
  await hit('recipe');const learning=panel.locator('[data-island-recipe-learning=potatoFlatbread]');await learning.waitFor();
  await press(learning.locator('summary'));assert.equal(await learning.locator('[data-recipe-total=proofedDough]').textContent(),'1 × 1 = 1');
  await press(learning.locator('summary'));
  await hit('more');await hit('more');
  assert.equal(await panel.locator('[data-meal-sale-total]').textContent(),'141');
  await hit('review');await hit('cancel');assert.deepEqual((await get()).inventory,before.inventory);
  await hit('review');
  if(shots&&lang==='ja')await civicScreenshot(page.context(),page,shots,'meal-sale-review-ja');
  if(lang==='ja'){
   await page.evaluate(()=>window.__failSale=true);await hit('confirm');await status('save-failed').waitFor();
   const failed=await get();assert.equal(failed.coins,17);assert.equal(failed.energy,9);
   assert.deepEqual(failed.inventory,before.inventory);await page.evaluate(()=>window.__failSale=false);
  }
  await hit('confirm');await status('sold').waitFor();
  const sold=await get();assert.equal(sold.coins,158);assert.equal(sold.energy,8);
  assert.equal(sold.inventory.potatoFlatbread,5);assert.equal(sold.inventory.tomatoSalad,4);
  assert.deepEqual(sold.recipeJournal,before.recipeJournal);assert.equal(sold.produceParcel,undefined);
  await page.reload();await open();
  assert.equal(await panel.locator('select option[value=potatoFlatbread]').textContent().then(s=>s.endsWith('× 5')),true);
  await hit('filter=kitchen');assert.equal(await panel.locator('select').inputValue(),'tomatoSalad');
  await hit('max');assert.equal(await panel.locator('[data-meal-sale-total]').textContent(),'160');
  await hit('review');await hit('confirm');await status('sold').waitFor();
  const after=await get();assert.equal(after.coins,318);assert.equal(after.energy,7);
  assert.equal(after.inventory.tomatoSalad,0);assert.equal(after.inventory.tomato,1);
  assert.equal(after.inventory.potatoFlatbread,5);assert.deepEqual(after.recipeJournal,before.recipeJournal);
  assert.equal(await panel.locator('[data-meal-sale-empty]').count(),1);
  assert.equal(await page.locator('[data-island-shipping-crop=tomato]').isEnabled(),true);
  if(shots&&lang==='en'){await status('sold').scrollIntoViewIfNeeded();await civicScreenshot(page.context(),page,shots,'meal-sale-result-en');}
  assert.deepEqual(errors,[]);await page.close();console.log('PASS real launcher, scroll/touch, bread/meal, sums and stock, cancel, save/restart and crop shipping intact',lang,width);
 }
}finally{await browser?.close();await vite?.close();await rm(tmp,{recursive:true,force:true});}
