import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'market-harvest-'));
await mkdir(output,{recursive:true});
const cases=[
 {lang:'ja',w:1200,h:760,season:'summer',date:'2026-08-03',crop:'tomisatoWatermelon',notOwned:'eggplant',choices:4,m:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,season:'spring',date:'2026-04-03',crop:'strawberry',notOwned:'potato',choices:2,m:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,season:'autumn',date:'2026-10-03',crop:'pumpkin',notOwned:'carrot',choices:2,m:'けいさん',unit:/1(?:けた|ケタ)の *たし(?:算|ざん)/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
const key='gakuro-island-save-v1',hero='magic-minato';
let server,browser;
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-market-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 for(const q of cases.filter(c=>!process.env.MARKET_BOARD_CASE||c.lang===process.env.MARKET_BOARD_CASE)){
  const touch=q.lang!=='ja',flat=process.env.CIVIC_FALLBACK==='1',now=new Date(q.date+'T23:00:00+09:00').valueOf();
  const context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:touch,timezoneId:'Asia/Tokyo',locale:touch&&q.lang==='en'?'en-US':'ja-JP'});
  await disableCivicWebgl(context);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(40000);
  try{
   await routeCivicHero(page,hero);await page.clock.setFixedTime(now);
   const url='http://127.0.0.1:'+server.httpServer.address().port+'/island-test?lang='+q.lang;
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(async({key,now,crop,flat,hero})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const {CROP_CATALOG}=await import('/src/mini-games/gakuro-island/farmCatalog.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'潮風島',playerName:'旅人',mode:'real',avatar:hero},now);
    const w=e.getIslandForState(s),m=w.entities.find(x=>x.id==='shop');
    // A generic adjacent entity tile can be behind the shop. Current field
    // entry uses the south-facing stand tile, exposed by the actual door HUD.
    const approach={x:m.x,z:m.z+1};
    if(!e.canWalk(w,approach))throw Error('The base shop front doorway is not walkable');
    s.position=approach;s.inventory[crop]=2;s.coins=52;s.energy=17;
    s.wardrobe={version:1,revision:1,owned:['petal'],wear:'petal'};
    localStorage.setItem(key,e.writeIslandSave(s));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',flat?'low':'normal');
    return {pos:s.position,price:CROP_CATALOG[crop].price,initial:s.inventory};
   },{key,now,crop:q.crop,flat,hero});
   const click=loc=>touch?loc.tap():loc.click();
   const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const menu=page.locator('[data-island-interior=market]'),board=menu.locator('[data-market-harvest]');
   const open=async()=>{
    await click(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const p=page.locator('[data-island-problem-entry]');
    await click(p.getByRole('button',{name:q.m,exact:true}));await click(p.getByRole('button',{name:q.unit}).first());
    await click(p.getByRole('button',{name:q.start}));await click(page.getByRole('button',{name:q.resume}));
    const field=page.locator('[data-island-phase=field]');
    await field.waitFor();
    assert.equal(await field.getAttribute('data-island-position'),fixture.pos.x+','+fixture.pos.z,'Resume at the physical market entrance');
    await click(field.locator('[data-island-door-entry=shop]'));
    await menu.waitFor();
   };
   const select=id=>click(menu.locator('[data-island-service='+id+']').filter({visible:true}));
   const closeActions=()=>click(menu.locator('[data-island-service-dialog][open] [data-island-service-close]'));
   await open();
   for(const id of ['seeds','pantry','sell','meals','ship'])await menu.locator('[data-island-service='+id+']').filter({visible:true}).waitFor();
   if(flat)await menu.locator('[data-store-room=market][data-store-renderer=map]').waitFor();
   else{
    await menu.locator('[data-store-room=market][data-store-renderer=webgl] [data-room-hero='+hero+'][data-room-hero-render=model][data-room-wear=petal]').waitFor();
    const bg=menu.locator('[data-dining-theme=islandMarket]');
    assert.equal(await bg.isEnabled(),true,'Optional shop theme works at night too');
    await click(bg);assert.equal(await bg.getAttribute('aria-pressed'),'true');
    await click(bg);assert.equal(await bg.getAttribute('aria-pressed'),'false');
    await civicScreenshot(context,page,output,'market-room-'+q.lang);
   }
   await select('harvest-board');
   await board.waitFor();assert.equal(await board.getAttribute('data-market-harvest'),q.season);
   assert.equal(await board.locator('[data-market-harvest-crop]').count(),q.choices);
   await click(board.locator('[data-market-harvest-crop='+q.notOwned+']'));
   await board.locator('[data-market-harvest-details='+q.notOwned+'] [role=status]').waitFor();
   assert(await board.locator('[data-island-shipping-review]').isDisabled());
   const item=board.locator('[data-market-harvest-crop='+q.crop+']');
   await click(item);await board.locator('[data-market-harvest-details='+q.crop+']').waitFor();
   assert.equal((await read()).inventory[q.crop],2,'Inspecting a crate is free');
   assert.equal((await read()).produceParcel,undefined);
   assert.equal(await board.locator('[data-island-shipping-crop='+q.crop+']').getAttribute('aria-pressed'),'true');
   assert.equal(await board.locator('[data-island-shipping-crop]').count(),1,'A seasonal crate previews only its own shipping choice');
   await civicScreenshot(context,page,output,'market-board-'+q.lang);
   await click(board.locator('[data-island-shipping-review]'));
   await click(board.locator('[data-island-shipping-cancel-review]'));
   assert.equal((await read()).inventory[q.crop],2);
   await click(board.locator('[data-island-shipping-review]'));
   await page.evaluate(key=>{
    const write=Storage.prototype.setItem;
    window.restoreMarketQA=()=>{Storage.prototype.setItem=write;};
    Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state?.produceParcel)throw new DOMException('QA','QuotaExceededError');return write.call(this,k,v);};
   },key);
   await click(board.locator('[data-island-shipping-confirm]'));await board.locator('[data-island-shipping-status=save-failed]').waitFor();
   assert.equal((await read()).inventory[q.crop],2);assert.equal((await read()).produceParcel,undefined);
   await page.evaluate(()=>window.restoreMarketQA());
   await click(board.locator('[data-island-shipping-confirm]'));await board.locator('[data-island-shipping-status=shipped]').waitFor();
   assert.equal((await read()).inventory[q.crop],1);assert.equal((await read()).coins,52);
   await closeActions();await select('ship');
   assert.equal(await menu.locator('[data-island-shipping-receipt=pending]').count(),1);
   assert.equal(await menu.locator('[data-island-shipping-collect]').count(),0);
   await page.clock.setFixedTime(now+86_400_000);
   await menu.locator('[data-island-shipping-collect]').waitFor();await click(menu.locator('[data-island-shipping-collect]'));
   const paid=await read();assert.equal(paid.coins,52+fixture.price);assert.equal(paid.energy,17);assert.deepEqual(paid.position,fixture.pos);
   await page.reload({waitUntil:'domcontentloaded'});await open();await select('ship');
   assert.equal(await menu.locator('[data-island-shipping-collect]').count(),0);
   for(const k of ['inventory','produceParcel','coins','energy'])assert.deepEqual((await read())[k],paid[k]);
   if(!touch){
    await closeActions();await page.clock.setFixedTime(new Date('2026-12-03T23:00:00+09:00').valueOf());
    await select('harvest-board');
    await board.locator('[data-market-harvest-crop=cabbage]').waitFor();
    assert.equal(await board.getAttribute('data-market-harvest'),'winter');
    assert.equal(await board.locator('[data-market-harvest-crop]').count(),1);
    assert.deepEqual((await read()).produceParcel,paid.produceParcel);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,q.season,flat?'2D':'hero GLB','night entry, real seasonal crates, preview unchanged, cancel, save failure/retry, old shipping counter, next day one payment, resume');
  }catch(e){
   await page.screenshot({path:join(output,'diagnostic-'+q.lang+'.png'),timeout:3500}).catch(()=>{});
   throw e;
  }finally{await context.close();}
 }
}finally{await browser?.close();await server?.close();}
