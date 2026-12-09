import {routeCivicHero,civicScreenshot} from './fixtures/island-civic-room-proof.mjs';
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
 const mixedProof=process.env.DINING_MIXED_PROOF==='1';
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test',key='gakuro-island-save-v1';
 const specs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',fail:'料理はそのままです。',build:'ビルド',walk:'室内を歩く',craft:'作る'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',fail:'The food is unchanged.',build:'Build',walk:'Walk',craft:'Craft'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',fail:'りょうりは そのままです。',build:'ビルド',walk:'へやを あるく',craft:'つくる'},
 ];
 for(const spec of specs){
  if(process.env.DINING_CASE&&spec.lang!==process.env.DINING_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(Number(process.env.DINING_BROWSER_TIMEOUT)||26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const b=(name)=>page.getByRole('button',{name,exact:typeof name==='string'});
  const payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  const tryClose=async()=>{await page.locator('[data-gakuro-island] [role=dialog] > header button').last().click();};
  const dish='harborGardenSoupSet';
  try{
   await routeCivicHero(page,'magic-minato');
   const time=new Date(2026,11,5,11).valueOf();await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const route=await page.evaluate(async({key,time,low,dish,mixedProof})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real',avatar:'magic-minato'},time),world=e.getIslandForState(s),hall=world.entities.find(p=>p.id==='hall');
    const start=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
    s.position={x:start.x,z:start.z};s.energy=12;s.inventory.wood=7;s.inventory.stone=4;s.inventory[dish]=4;
    if(mixedProof){s.energy=13;s.inventory.carrot=1;s.inventory.barleyIcedTea=1;}
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    const target=h.homeEntrance(s),seen=new Set([start.x+','+start.z]),q=[[s.position,[]]];
    for(const [p,keys] of q){
     if(Math.abs(p.x-target.x)+Math.abs(p.z-target.z)<=1)return keys;
     for(const [dx,dz,key] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
      const n={x:p.x+dx,z:p.z+dz},id=n.x+','+n.z;
      if(!seen.has(id)&&e.canWalk(world,n)){seen.add(id);q.push([n,[...keys,key]]);}
     }
    }
    throw Error('Home route not found');
   },{key,time,low:spec.lang!=='ja',dish,mixedProof});
   const launch=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(b(spec.resume));
   };
   await launch();
   await act(b(spec.work));
   await act(page.locator('[data-island-interior=workshop] [data-island-service=craft]').filter({visible:true}));
   await act(page.locator('[data-island-recipe=diningTable]').getByRole('button',{name:spec.craft,exact:true}));
   assert.equal((await payload()).inventory.diningTable,1);assert.equal((await payload()).inventory.wood,3);assert.equal((await payload()).inventory.stone,3);
   if(mixedProof){
    await act(page.locator('[data-island-interior=workshop] [data-island-service=life]').filter({visible:true}));
    const openKitchen={ja:'料理台を開く',en:'Open cooking station',hi:'りょうりだいを ひらく'}[spec.lang];
    await act(b(openKitchen));
    await page.locator('[data-island-kitchen-search]').fill({en:'Carrot soup',ja:'ニンジンスープ',hi:'ニンジンスープ'}[spec.lang]);
    await act(page.locator('[data-farm-cook=carrotSoup]'));
    const cooked=await payload();assert.equal(cooked.inventory.carrot,0);assert.equal(cooked.inventory.carrotSoup,1);assert.equal(cooked.energy,12);
   }else await act(page.locator('[data-island-service-dialog][open] [data-island-service-close]'));
   await tryClose();
   for(const dir of route)await page.keyboard.press(dir);
   const enter=page.locator('[data-island-enter-home]');await act(enter);
   const home=page.locator('[data-home-mode]'),dining=home.locator('[data-home-dining]');
   const ctl=(s)=>home.locator('[data-dining-'+s+']');
   const state=()=>home.getAttribute('data-island-home-position');
   async function walkUp(){
    const cell=await state();
    assert.equal(cell,'3,6');
    if(spec.lang==='ja'){
     await page.keyboard.down('ArrowUp');
     await page.locator('[data-island-home-position="3,5"]').waitFor();
     await page.keyboard.up('ArrowUp');
    }else{
     const stick=home.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
     const box=await stick.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2,cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-26,id:1}]});
     await page.locator('[data-island-home-position="3,5"]').waitFor();
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
    }
    await dining.waitFor();
   }
   await act(b(spec.build));
   await act(home.locator('[data-home-tile="2,5"]'));await act(home.locator('[data-home-place=diningTable]'));
   assert.equal((await payload()).homeFurnishings[0].item,'diningTable');assert.equal((await payload()).inventory.diningTable,0);
   await act(b(spec.walk));assert.equal(await dining.count(),0);
   await walkUp();
   await home.locator('[data-island-home-renderer='+ (spec.lang==='ja'?'webgl':'grid') +']').waitFor({state:spec.lang==='ja'?'visible':'attached'});
   if(mixedProof)await ctl('choice').selectOption(dish);
   await act(ctl('increase'));await act(ctl('increase'));assert.equal(await ctl('quantity').innerText(),'3');
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreDining=()=>{Storage.prototype.setItem=set};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.homeFurnishings.some(f=>f.meal))throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v)};
    },key);
    await act(ctl('plate'));await home.getByRole('status').filter({hasText:spec.fail}).waitFor();
    assert.equal((await payload()).homeFurnishings[0].meal,undefined);assert.equal((await payload()).inventory[dish],4);
    await page.evaluate(()=>window.restoreDining());
   }
   await act(ctl('plate'));await home.locator('[data-home-dining-servings="3"]').waitFor();
   assert.equal((await payload()).inventory[dish],1);assert.equal((await payload()).energy,12);
   const learn=dining.locator('[data-island-recipe-learning='+dish+']');
   await act(learn.locator('summary'));await learn.locator('[data-recipe-serving-count="3"]').waitFor();
   await act(learn.locator('[data-recipe-unit=count]'));await learn.locator('[data-recipe-unit-result=correct]').waitFor();
   await learn.locator('[data-recipe-clue=produce]').waitFor();await act(learn.locator('summary'));
   await dining.scrollIntoViewIfNeeded();
   if(spec.lang==='ja'&&process.env.ISLAND_HERO_ASSETS)await home.locator('[data-island-home-avatar=magic-minato][data-island-home-avatar-render=model]').waitFor();
   await civicScreenshot(context,page,output,'dining-plated-'+spec.lang);
   await act(ctl('eat'));await act(ctl('cancel'));assert.equal((await payload()).homeFurnishings[0].meal.servings,3);
   await act(ctl('eat'));await act(ctl('confirm'));
   assert.equal((await payload()).homeFurnishings[0].meal.servings,2);assert.equal((await payload()).energy,14);
   await tryClose();await enter.waitFor();
   const outside=await page.locator('[data-island-phase=field]').getAttribute('data-island-position');
   assert.equal(outside,(await payload()).position.x+','+(await payload()).position.z);
   await launch();await act(enter);
   await walkUp();await home.locator('[data-home-dining-servings="2"]').waitFor();
   assert.equal((await payload()).energy,14);
   await act(ctl('return'));await home.locator('[data-home-dining-servings="0"]').waitFor();
   assert.equal((await payload()).inventory[dish],3);
   assert.equal((await payload()).homeFurnishings[0].meal,undefined);
   if(mixedProof){
    const portions=async()=>{const meal=(await payload()).homeFurnishings[0].meal;
     return meal?[{dish:meal.dish,servings:meal.servings},...(meal.extra??[])]:[];};
    const kitchenDish='carrotSoup',drink='barleyIcedTea';
    const select=ctl('choice'),dishChip=id=>dining.locator('[data-dining-dish='+id+']');
    const first={dish,servings:1},second={dish:kitchenDish,servings:1},third={dish:drink,servings:1};
    async function plate(id){await select.selectOption(id);await act(ctl('plate'));await dishChip(id).waitFor();}
    await plate(dish);assert.deepEqual(await portions(),[first]);
    if(spec.lang==='ja'){
     // A failed mixed save may neither add the dish model nor debit the bag.
     await select.selectOption(kitchenDish);const before=await payload();
     await page.evaluate(key=>{
      const set=Storage.prototype.setItem;window.restoreDining=()=>{Storage.prototype.setItem=set;};
      Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.homeFurnishings.some(f=>f.meal?.extra?.length))throw new DOMException('Synthetic save failure','QuotaExceededError');return set.call(this,k,v);};
     },key);
     await act(ctl('plate'));await home.getByRole('status').filter({hasText:spec.fail}).waitFor();
     assert.deepEqual(await portions(),[first]);assert.equal(await dishChip(kitchenDish).count(),0);
     assert.deepEqual((await payload()).inventory,before.inventory);assert.equal((await payload()).energy,before.energy);
     await page.evaluate(()=>window.restoreDining());
    }
    await plate(kitchenDish);await plate(drink);
    await home.locator('[data-home-dining-servings="3"]').waitFor();assert.equal(await ctl('plate').count(),0);
    assert.deepEqual(await portions(),[first,second,third]);assert.equal((await payload()).inventory[kitchenDish],0);
    assert.equal((await payload()).energy,14);
    if(spec.lang==='ja')await home.locator('[data-island-home-renderer=webgl][data-island-home-meal-models="'+[dish,kitchenDish,drink].join(',')+'"]').waitFor();
    await dining.scrollIntoViewIfNeeded();
    const stickBox=await home.locator('[data-island-stick]').boundingBox();
    assert(stickBox,'the normal room movement stick stays in place');
    for(const control of [dishChip(dish),ctl('eat'),ctl('return-one'),ctl('return'),
      dining.locator('[data-island-recipe-learning] summary')]){
     const box=await control.boundingBox();
     assert(box&&box.x>=stickBox.x+stickBox.width+6,'keep the dish controls clear of the movement stick');
    }
    await civicScreenshot(context,page,output,'dining-mixed-menu-'+spec.lang);
    await tryClose();await enter.waitFor();await launch();await act(enter);await walkUp();
    await home.locator('[data-home-dining-servings="3"]').waitFor();
    assert.deepEqual(await portions(),[first,second,third]);
    if(spec.lang==='ja')await home.locator('[data-island-home-renderer=webgl][data-island-home-meal-models="'+[dish,kitchenDish,drink].join(',')+'"]').waitFor();
    await act(dishChip(kitchenDish));const lesson=dining.locator('[data-island-recipe-learning='+kitchenDish+']');
    await lesson.waitFor();await act(ctl('eat'));await act(ctl('cancel'));
    assert.deepEqual(await portions(),[first,second,third]);
    await act(ctl('eat'));await act(ctl('confirm'));await home.locator('[data-home-dining-servings="2"]').waitFor();
    assert.deepEqual(await portions(),[first,third]);assert.equal((await payload()).energy,16);
    await act(dishChip(drink));await act(ctl('return-one'));await home.locator('[data-home-dining-servings="1"]').waitFor();
    assert.deepEqual(await portions(),[first]);assert.equal((await payload()).inventory[drink],1);
    await act(ctl('return'));await home.locator('[data-home-dining-servings="0"]').waitFor();
    assert.equal((await payload()).inventory[dish],3);assert.equal((await payload()).inventory[kitchenDish],0);
    assert.deepEqual(await portions(),[]);assert.equal((await payload()).energy,16);
    console.log('PASS '+spec.lang+' mixed table: cook a vegetable dish, distinct menu, failed-save protection, restart, selective eat and return, and return all');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS home dining '+spec.lang+' '+spec.width+'×'+spec.height+': craft, outdoor route, build, physical adjacency, plate three, cancel/eat, persisted plates, leftovers.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
