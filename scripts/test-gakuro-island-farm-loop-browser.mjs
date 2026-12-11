import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-farm-loop-'));
await mkdir(output,{recursive:true});
const key='gakuro-island-save-v1',dayMs=86_400_000;
const specs=[
 {lang:'ja',w:1200,h:760,seed:'ribbon-river',date:'2026-08-03',crop:'tomato',dish:'tomatoSalad',recipe:'トマトサラダ',action:'eat',subject:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,farm:'畑をみる',work:'工作台を開く',kitchen:'料理台を開く',note:'アイランドノート',close:'閉じる'},
 {lang:'en',w:390,h:844,seed:'sunrise-mile',date:'2026-10-03',crop:'carrot',dish:'carrotSoup',recipe:'Carrot soup',action:'sell',subject:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,farm:'Tend plot',work:'Open workshop',kitchen:'Open cooking station',note:'Island notebook',close:'Close'},
 {lang:'hi',w:844,h:390,seed:'clover-shores',date:'2026-08-03',crop:'tomisatoWatermelon',dish:'watermelonSorbet',recipe:'スイカシャーベット',action:'sell',subject:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,farm:'はたけを みる',work:'こうさくだいを ひらく',kitchen:'りょうりだいを ひらく',note:'アイランドノート',close:'とじる'},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-farm-loop',configureServer(s){
   s.middlewares.use('/island-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 for(const q of specs.filter(q=>!process.env.FARM_LOOP_CASE||process.env.FARM_LOOP_CASE===q.lang)){
  const touch=q.lang!=='ja',fallback=process.env.CIVIC_FALLBACK==='1';
  const context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:touch,timezoneId:'Asia/Tokyo',locale:q.lang==='en'?'en-US':'ja-JP'});
  try{
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[];
   if(process.env.ISLAND_HERO_ASSETS)await routeCivicHero(page,'magic-minato');
   page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
   if(q.action==='sell')await page.addInitScript(()=>{
    // Deterministically exercise walking up and selling before the next
    // periodic position save. Explicit gameplay writes stay enabled.
    const schedule=window.setInterval.bind(window);
    window.setInterval=(fn,ms,...rest)=>schedule(fn,ms===3500?600_000:ms,...rest);
   });
   const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test?lang='+q.lang;
   const first=new Date(q.date+'T10:00:00+09:00').valueOf();
   await page.clock.setFixedTime(first);
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(async ({key,q,first,fallback})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),f=await import('/src/mini-games/gakuro-island/farm.ts'),c=await import('/src/mini-games/gakuro-island/farmCatalog.ts'),u=await import('/src/mini-games/gakuro-island/recipeLessonData.ts');
    const s=e.createIsland({seed:q.seed,mode:'real',name:'そよかぜ島',playerName:'ひなた',avatar:'magic-minato'},first),plots=f.farmPlots(s),world=e.getIslandForState(s),hall=world.entities.find(t=>t.id==='hall');
    const d=(p,q)=>Math.abs(p.x-q.x)+Math.abs(p.z-q.z);
    const spot=world.tiles.find(t=>d(t,hall)>1&&e.canWalk(world,t)&&plots.some(p=>d(t,p)<=1));
    if(!spot)throw Error('No garden separated from hall');const p=plots.find(p=>d(spot,p)<=1);
    const {seedItem,wateringDays,price}=c.CROP_CATALOG[q.crop];
    s.position={x:spot.x,z:spot.z};s.inventory[seedItem]=1;s.inventory.wateringCan=1;s.energy=24;s.coins=15;
    const old=JSON.parse(e.writeIslandSave(s));
    for(const field of ['recipeJournal','produceParcel','facilityConstruction','springJournal','campJournal','townJournal'])delete old.state[field];
    old.state.bank={version:1,balance:17,revision:1,receipts:[{action:'deposit',amount:17,day:1,minute:600,balance:17}]};
    localStorage.setItem(key,JSON.stringify(old));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',fallback?'low':'normal');
    return {plot:p.id,seedItem,wateringDays,price,dishPrice:c.DISH_CATALOG[q.dish].price,unit:u.recipeLearningCard(q.dish,1).mathExample.unit};
   },{key,q,first,fallback});
   const a=l=>touch?l.tap():l.click(),b=(name,root=page)=>root.getByRole('button',{name,exact:typeof name==='string'});
   const field=page.locator('[data-island-phase=field]'),read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const close=()=>a(page.locator('.island-sheet:visible > header > button'));
   async function enter(reload=false){
    if(reload)await page.reload({waitUntil:'commit'});
    await a(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const pick=page.locator('[data-island-problem-entry]');
    await a(b(q.subject,pick));await a(b(q.unit,pick).first());await a(b(q.start,pick));await a(b(q.resume));
    await field.waitFor();
   }
   async function walkTo(goal){
    const found=await field.getAttribute('data-island-position');
    const route=await page.evaluate(async({goal,found,key})=>{
     const e=await import('/src/mini-games/gakuro-island/engine.ts'),s=e.readIslandSave(localStorage.getItem(key)),map=e.getIslandForState(s);
     const [x,z]=found.split(',').map(Number),start={x,z},k=p=>p.x+','+p.z;
     const d=(p,q)=>Math.abs(p.x-q.x)+Math.abs(p.z-q.z);
     const entity=map.entities.find(t=>t.id===goal);
     const done=p=>d(p,entity)===1&&(goal!=='shop'||e.interact({...s,position:p}).code==='shop');
     const queue=[start],prev=new Map([[k(start),null]]);
     const directions=[['ArrowLeft',-1,0],['ArrowRight',1,0],['ArrowUp',0,-1],['ArrowDown',0,1]];
     for(let ix=0;ix<queue.length;ix++){
      const p=queue[ix],at=k(p);
      if(done(p)){const out=[];for(let t=at;t!==k(start);){const [from,label]=prev.get(t);out.push({label,tile:t});t=from;}return out.reverse();}
      for(const [label,dx,dz] of directions){
       const step={x:p.x+dx,z:p.z+dz},t=k(step);
       if(!prev.has(t)&&e.canStepIslandSurface(s,p,step)){prev.set(t,[at,label]);queue.push(step);}
      }
     }
     throw Error('No walking approach: '+goal);
    },{goal,found,key});
    assert(route.length>0,goal+' route should include at least one real move');
    for(const {label,tile} of route){await page.keyboard.press(label);await field.and(page.locator('[data-island-position="'+tile+'"]')).waitFor();}
    return route.length;
   }
   await enter();
   const farm=page.locator('[data-island-farm-panel]');
   await a(b(q.farm));await a(farm.locator('[data-farm-sow='+q.crop+']'));
   assert.equal((await read()).inventory[fixture.seedItem],0);
   for(let i=0;i<fixture.wateringDays;i++){
    if(i===1){await page.clock.setFixedTime(first+i*dayMs);await enter(true);await a(b(q.farm));}
    else if(i)await page.clock.setFixedTime(first+i*dayMs);
    await a(farm.locator('[data-farm-water]'));
    assert.equal((await read()).farmPlants[fixture.plot].waterings,i+1);
   }
   await farm.and(page.locator('[data-farm-stage=ripe]')).waitFor();
   if(q.lang==='ja'&&!fallback)await civicScreenshot(context,page,output,'farm-loop-ripe-'+q.lang);
   await a(farm.locator('[data-farm-harvest]'));
   assert.equal((await read()).inventory[q.crop],2,'harvest should supply one serving and one shippable crop in season');
   assert.equal((await read()).farmPlants[fixture.plot],undefined);
   const receipt=farm.locator('[data-farm-harvest-receipt='+q.crop+']');
   await receipt.waitFor();assert.match(await receipt.locator('strong').textContent(),/× 2$/);
   assert((await receipt.textContent()).includes(q.recipe));
   if(q.lang==='ja'&&!fallback){await receipt.scrollIntoViewIfNeeded();await civicScreenshot(context,page,output,'farm-loop-harvest-'+q.lang);}

   await close();
   const hallSteps=await walkTo('hall');
   await a(b(q.work));
   await a(page.locator('[data-island-interior=workshop] [data-island-service=life]').filter({visible:true}));
   await a(b(q.kitchen));
   const filter=page.locator('[data-island-kitchen-search]');
   await filter.fill(q.recipe);
   const cook=page.locator('[data-farm-cook='+q.dish+']');
   await a(cook);
   const cooked=await read();
   assert.equal(cooked.inventory[q.crop],1);assert.equal(cooked.inventory[q.dish],1);
   assert.deepEqual(cooked.recipeJournal.made,[q.dish]);
   const lesson=page.locator('[data-island-recipe-learning='+q.dish+']');
   await a(lesson.locator('summary'));
   assert.equal(await lesson.locator('[data-recipe-total='+q.crop+']').getAttribute('data-recipe-units'),'1');
   await a(lesson.locator('[data-recipe-unit='+fixture.unit+']'));await lesson.locator('[data-recipe-unit-result=correct]').waitFor();
   assert.deepEqual((await read()).inventory,cooked.inventory,'learning card is optional and does not spend ingredients');
   if(q.lang==='ja'&&!fallback){
    await lesson.locator('[data-recipe-serving-count]').scrollIntoViewIfNeeded();
    await civicScreenshot(context,page,output,'farm-loop-recipe-'+q.lang);
   }
   await close();
   if(q.action==='eat'){
    await a(b(q.note));await a(page.locator('[data-island-meal-select='+q.dish+']'));await a(page.locator('[data-island-meal-cancel]'));
    assert.equal((await read()).inventory[q.dish],1);
    await a(page.locator('[data-island-meal-select='+q.dish+']'));await a(page.locator('[data-island-meal-confirm]'));
    assert.equal((await read()).inventory[q.dish],0);assert((await read()).energy>cooked.energy);
    await close();
   }
   const shopSteps=await walkTo('shop');
   const shop=page.locator('[data-island-interior=market]');
   const selectShop=id=>a(shop.locator('[data-island-service='+id+']').filter({visible:true}));
   const openShop=async()=>{if(touch)await a(page.locator('.island-use'));else await page.keyboard.press('e');await shop.waitFor();};
   await openShop();
   if(q.action==='sell'){
    await selectShop('meals');
    const persisted=(await read()).position;
    assert.notEqual(persisted.x+','+persisted.z,await field.getAttribute('data-island-position'),'prior autosave is intentionally still at the hall');
    await page.locator('[data-meal-sale-dish]').selectOption(q.dish);
    await a(page.locator('[data-meal-sale-review]'));
    await a(page.locator('[data-meal-sale-cancel]'));
    assert.equal((await read()).inventory[q.dish],1);
    await a(page.locator('[data-meal-sale-review]'));await a(page.locator('[data-meal-sale-confirm]'));
    const result=page.locator('[data-meal-sale-status]');
    await result.waitFor();
    assert.equal(await result.getAttribute('data-meal-sale-status'),'sold',await result.innerText());
    assert.equal((await read()).inventory[q.dish],0);
    assert.equal((await read()).coins,15+fixture.dishPrice);
    if(process.env.FARM_LOOP_CAPTURE==='1'){
     await result.scrollIntoViewIfNeeded();
     await civicScreenshot(context,page,output,'farm-loop-sale-'+q.lang);
    }
   }
   await selectShop('ship');
   const before=await read();
   await a(page.locator('[data-island-shipping-crop='+q.crop+']'));await a(page.locator('[data-island-shipping-review]'));
   await a(page.locator('[data-island-shipping-confirm]'));await page.locator('[data-island-shipping-status=shipped]').waitFor();
   const sent=await read();assert.equal(sent.inventory[q.crop],0);assert.equal(sent.coins,before.coins);
   assert.deepEqual(sent.produceParcel,{revision:1,crop:q.crop,day:fixture.wateringDays,status:'pending'});
   await enter(true);await openShop();await selectShop('ship');
   assert.equal(await page.locator('[data-island-shipping-collect]').count(),0);
   await page.clock.setFixedTime(first+fixture.wateringDays*dayMs);
   await a(page.locator('[data-island-shipping-collect]'));
   await page.locator('[data-island-shipping-status=collected]').waitFor();
   const paid=await read();assert.equal(paid.coins,before.coins+fixture.price);
   assert.equal(paid.energy,before.energy);assert.equal(paid.bank?.balance,17);
   assert.equal(paid.produceParcel.closedDay,fixture.wateringDays+1);assert.equal(paid.produceParcel.status,'paid');
   if(q.lang==='ja'&&!fallback){
    await page.locator('[data-island-shipping-status=collected]').scrollIntoViewIfNeeded();
    await civicScreenshot(context,page,output,'farm-loop-shipping-'+q.lang);
   }
   await enter(true);await openShop();await selectShop('ship');
   const reopened=await read();
   for(const k of ['inventory','coins','produceParcel','bank','recipeJournal','farmPlants','farmWatered'])assert.deepEqual(reopened[k],paid[k],k);
   assert.equal(await page.locator('[data-island-shipping-collect]').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,fallback?'2D':'WebGL',q.crop,q.dish,q.action,'sow / water / harvest 2; lesson / eat or sell / ship rest / collect once / reopen; walked',hallSteps,shopSteps);
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
