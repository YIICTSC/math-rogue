import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const tmp=await mkdtemp(join(tmpdir(),'island-shipping-entry-')),route='/island-produce-shipping';
const shots=process.env.ISLAND_SHIPPING_SHOTS;if(shots)await mkdir(shots,{recursive:true});
const first=new Date('2026-12-03T10:00:00+09:00'),next=new Date('2026-12-04T10:00:00+09:00');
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
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [lang,width,height,subject,unit,start,resume] of specs.filter(([lang])=>!process.env.ISLAND_SHIPPING_CASE||process.env.ISLAND_SHIPPING_CASE.split(',').includes(lang))){
  const touch=width<900,page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Asia/Tokyo',locale:lang==='en'?'en-US':'ja-JP'});
  const press=l=>touch?l.tap():l.click(),errors=[];
  page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const put=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){
    if(window.__failShipment&&key==='gakuro-island-save-v1'&&JSON.parse(value).state?.produceParcel?.status===window.__failShipment)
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
    .map(p=>({...base,position:{x:p.x,z:p.z},coins:17,inventory:{...base.inventory,tomato:1,carrot:1,tomisatoWatermelon:1}}))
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
   await press(page.locator('[data-island-service=ship]'));
   await page.locator('[data-island-produce-shipping]').waitFor();
  };
  const get=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
  const status=value=>page.locator('[data-island-shipping-status='+value+']');
  const ship=page.locator('[data-island-shipping-confirm]'),collect=page.locator('[data-island-shipping-collect]');
  const review=async()=>{await press(page.locator('[data-island-shipping-crop=tomato]'));await press(page.locator('[data-island-shipping-review]'));};
  await open();
  const before=await get();assert.equal(before.produceParcel,undefined);
  await review();await press(page.locator('[data-island-shipping-cancel-review]'));assert.equal((await get()).produceParcel,undefined);
  await page.evaluate(()=>window.__failShipment='pending');await review();await press(ship);await status('save-failed').waitFor();
  assert.equal((await get()).inventory.tomato,1);assert.equal((await get()).produceParcel,undefined);
  await page.evaluate(()=>window.__failShipment=null);await press(ship);await status('shipped').waitFor();
  const sent=await get();assert.deepEqual(sent.produceParcel,{revision:1,crop:'tomato',day:1,status:'pending'});assert.equal(sent.inventory.tomato,0);
  assert.equal(await collect.count(),0);assert.equal(sent.coins,before.coins);
  await page.reload();await open();
  assert.equal(await collect.count(),0);await press(page.locator('[data-island-shipping-recall]'));
  await status('recalled').waitFor();assert.equal((await get()).inventory.tomato,1);
  await review();await press(ship);await status('shipped').waitFor();
  await page.clock.setFixedTime(next);await collect.waitFor();
  await page.evaluate(()=>window.__failShipment='paid');await press(collect);await status('save-failed').waitFor();
  assert.equal((await get()).coins,before.coins);assert.equal((await get()).produceParcel.status,'pending');
  await page.evaluate(()=>window.__failShipment=null);await press(collect);await status('collected').waitFor();
  const paid=await get();assert.deepEqual(paid.produceParcel,{revision:4,crop:'tomato',day:1,status:'paid',closedDay:2});
  assert.equal(paid.coins,before.coins+24);assert.equal(paid.inventory.tomato,0);
  for(const k of ['energy','lodgeConstruction','winterResidentEvent','lodgeStayHistory','lodgeSouvenir','homeFurnishings'])assert.deepEqual(paid[k],before[k]);
  await page.reload();await open();
  assert.equal(await collect.count(),0);assert.deepEqual((await get()).produceParcel,paid.produceParcel);
  if(shots)await page.locator('[data-island-produce-shipping]').screenshot({path:join(shots,'island-shipping-'+lang+'-'+width+'.png')});
  assert.deepEqual(errors,[]);await page.close();console.log('PASS real launcher, market shipment/reload/recall/quota/next-day payout and no duplicate',lang,width);
 }
}finally{await browser?.close();await vite?.close();await rm(tmp,{recursive:true,force:true});}
