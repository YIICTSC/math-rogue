import {activateIslandNearby,verifyIslandPickerHeading} from './fixtures/island-current-entry.mjs';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
let vite,browser;
const errors=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 const chooseIsland=async()=>{
   await card.click();
   await verifyIslandPickerHeading(page);
   const entry=page.locator('[data-island-problem-entry]');
     await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card.waitFor();
 const requested=[];
 page.on('request',r=>{if(r.url().includes('/models/gakuro-island/cooking/'))requested.push(r.url().split('/').at(-1));});
 await page.evaluate(async()=>{
   const {createIsland,getIsland,canWalk,writeIslandSave,ISLAND_SAVE_KEY}=await import('/src/mini-games/gakuro-island/engine.ts');
   const state=createIsland({seed:'ribbon-river',name:'こもれび島',playerName:'ひなた',mode:'real'});
   const world=getIsland(state.seed),hall=world.entities.find(e=>e.id==='hall');
   const goal={x:hall.x,z:hall.z+1};
   if(!canWalk(world,goal))throw Error('No workshop approach');
   state.position=goal;state.inventory.tomato=1;state.inventory.carrot=1;state.inventory.tomisatoWatermelon=1;
   localStorage.setItem(ISLAND_SAVE_KEY,writeIslandSave(state));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
 });
 const loadGame=async()=>{await page.reload();await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();};
 const kitchen=page.getByRole('dialog',{name:'料理台'});
 const openKitchen=async()=>{await activateIslandNearby(page,'工作台を開く',l=>l.click());await page.locator('[data-island-service=life]').click();await button('料理台を開く').click();await kitchen.waitFor();};
 const closeKitchen=async()=>{await kitchen.getByRole('button',{name:'外へ出る',exact:true}).click();await kitchen.waitFor({state:'detached'});};
 const selection=(id)=>kitchen.locator('[data-kitchen-preview='+id+']');
 const cook=(id)=>kitchen.locator('[data-farm-cook='+id+']');
 const stage=(dish,status)=>kitchen.locator('[data-kitchen-dish='+dish+'][data-kitchen-visual='+status+']');
 const canvas=page.locator('.island-kitchen-picture canvas');
 const counts=()=>Object.fromEntries([...new Set(requested)].map(x=>[x,requested.filter(k=>k===x).length]));
 await loadGame();
 assert.deepEqual(requested,[],'No preview requests in the island scene');
 await openKitchen();await page.waitForTimeout(140);
 assert.deepEqual(requested,[],'No preload before a choice');
 assert.equal(await canvas.count(),0);
 const outside=await page.addStyleTag({content:'.island-kitchen-picture{position:fixed!important;left:150vw!important;top:0;width:180px}'});
 await selection('tomatoSalad').click();
 await stage('tomatoSalad','loading').waitFor();
 await page.waitForTimeout(220);
 assert.deepEqual(requested,[],'An offscreen preview must not fetch models');
 await outside.evaluate(el=>el.remove());
 await stage('tomatoSalad','ready').waitFor();
 assert.deepEqual(counts(),{'island-kitchen-station.glb':1,'dish-tomato-salad.glb':1});
 const oldEnergy=Number(await page.locator('[data-island-energy]').getAttribute('data-island-energy'));
 await cook('watermelonSorbet').click();
 await kitchen.getByRole('status').filter({hasText:'料理ができました！'}).waitFor();
 await stage('watermelonSorbet','ready').waitFor();
 assert.equal(await selection('watermelonSorbet').getAttribute('aria-pressed'),'true');
 assert.equal(Number(await page.locator('[data-island-energy]').getAttribute('data-island-energy')),oldEnergy-1);
 assert(await cook('watermelonSorbet').isDisabled(),'Ingredients consumed via the real cooking action');
 assert.deepEqual(counts(),{'island-kitchen-station.glb':1,'dish-tomato-salad.glb':1,'dish-watermelon-sorbet.glb':1});
 // The stage caches models while visible. Verify reuse before a viewport change can dispose it.
 await selection('tomatoSalad').click();await stage('tomatoSalad','ready').waitFor();
 assert.equal(requested.length,3,'Selected dish and station are reused in the same visible stage');
 await selection('watermelonSorbet').click();await stage('watermelonSorbet','ready').waitFor();

 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:join(output,'island-kitchen-sorbet-phone.png')});
 await page.setViewportSize({width:760,height:420});
 await page.screenshot({path:join(output,'island-kitchen-sorbet-landscape.png')});
 const categories=kitchen.locator('[data-kitchen-filters]');
 await categories.scrollIntoViewIfNeeded();
 const category=await kitchen.locator('[data-kitchen-group=sweet]').boundingBox();
 assert(category&&category.height>=44&&category.y+category.height<=420,'Category controls are reachable in the short landscape viewport');
 await selection('tomatoSalad').click();await stage('tomatoSalad','ready').waitFor();
 // The preview can leave view during rotation; after that its WebGL stage is allowed to reload.
 assert.equal(await selection('tomatoSalad').getAttribute('aria-pressed'),'true');
 await page.route('**/models/gakuro-island/cooking/dish-carrot-soup.glb',route=>route.abort());
 await selection('carrotSoup').click();await stage('carrotSoup','fallback').waitFor();
 await stage('carrotSoup','fallback').getByText('ニンジンスープ',{exact:true}).waitFor();
 assert(await cook('carrotSoup').isEnabled(),'Missing GLB does not disable cooking');
 await cook('carrotSoup').click();
 await kitchen.getByRole('status').filter({hasText:'料理ができました！'}).waitFor();
 assert(await cook('carrotSoup').isDisabled(),'Fallback cooking still consumes one ingredient normally');
 await closeKitchen();
 await canvas.waitFor({state:'detached'});
 await page.unroute('**/models/gakuro-island/cooking/dish-carrot-soup.glb');
 await openKitchen();
 await page.evaluate(()=>{
   const original=window.fetch;
   window.kitchenTestAborted=0;
   window.fetch=function(input,init){
     if(String(input).endsWith('/dish-tomato-salad.glb'))init?.signal?.addEventListener('abort',()=>window.kitchenTestAborted++,{once:true});
     return original.call(window,input,init);
   };
 });
 let delayed;
 const hit=page.waitForRequest(r=>r.url().endsWith('/dish-tomato-salad.glb'));
 await page.route('**/models/gakuro-island/cooking/dish-tomato-salad.glb',r=>{delayed=r;});
 await selection('tomatoSalad').click();await hit;await stage('tomatoSalad','loading').waitFor();
 await closeKitchen();await canvas.waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>window.kitchenTestAborted),1,'The active dish request is cancelled on leaving the panel');
 if(delayed)await delayed.abort().catch(()=>{});
 await page.unroute('**/models/gakuro-island/cooking/dish-tomato-salad.glb');
 await page.evaluate(()=>localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low'));
 await loadGame();await openKitchen();
 const previous=requested.length;
 await selection('tomatoSalad').click();await stage('tomatoSalad','low').waitFor();
 assert.equal(await canvas.count(),0);
 assert.equal(requested.length,previous,'Low quality does not request models on selection');
 assert(await cook('tomatoSalad').isEnabled());
 await cook('tomatoSalad').click();
 await kitchen.getByRole('status').filter({hasText:'料理ができました！'}).waitFor();
 assert(await cook('tomatoSalad').isDisabled());
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:join(output,'island-kitchen-low-phone.png')});
 assert.equal(requested.length,previous);
 assert.deepEqual(errors,[]);
 console.log('PASS real game: explicit selection, no offscreen load, station/dish lazy load and cache, cook success preview, energy/ingredient, portrait and small landscape, failed GLB, delayed close/disposal, low graphics no fetches, no page errors');
 console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
