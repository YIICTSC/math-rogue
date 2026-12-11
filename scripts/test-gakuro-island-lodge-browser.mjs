import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=await mkdtemp(join(tmpdir(),'island-lodge-'));
const shots=process.env.ISLAND_LODGE_SHOTS||output;
await mkdir(shots,{recursive:true});
const path='/island-lodge-test';
const errors=[];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-lodge-test',configureServer(s){s.middlewares.use(path,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(path,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const cases=[
  ['none','ja',390,844,'計算',/1(?:けた|ケタ)のたし算/,'この条件で開始',/つづきから/,'工作台を開く','宿の受付'],
  ['normal','ja',1280,800,'計算',/1(?:けた|ケタ)のたし算/,'この条件で開始',/つづきから/,'工作台を開く','宿の受付'],
  ['failure','en',390,844,'Math',/Math G1: Addition and Subtraction/i,'Start with These Settings',/Continue/,'Open workshop','Lodge desk'],
  ['no-webgl','en',390,844,'Math',/Math G1: Addition and Subtraction/i,'Start with These Settings',/Continue/,'Open workshop','Lodge desk'],
  ['low','hi',844,390,'けいさん',/1(?:けた|ケタ)の *たし(?:算|ざん)/,/この\s*じょうけんで\s*(?:はじめる|かいし)/,/つづきから/,'こうさくだいを ひらく','やどの うけつけ'],
 ];
 for(const [variant,locale,width,height,subject,addition,start,resume,hall,title] of cases.filter(c=>!process.env.ISLAND_LODGE_CASE||process.env.ISLAND_LODGE_CASE.split(',').includes(c[0]))){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,locale:locale==='en'?'en-US':'ja-JP'});
   const press=locator=>width<900?locator.tap():locator.click();
   const capture=file=>process.env.ISLAND_LODGE_SHOTS?page.screenshot({path:join(shots,file),timeout:90000}):Promise.resolve();
   if(variant==='no-webgl')await page.addInitScript(()=>{
    const orig=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
     return /webgl/i.test(type)?null:orig.call(this,type,...args);
    };
   });
   page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
   let counters=0,beds=0,exteriors=0;
   await page.route('**/island-hotel-seaside-inn.glb*',route=>{
    exteriors++;return variant==='failure'?route.fulfill({status:404,body:''}):route.continue();
   });
   await page.route('**/island-hotel-reception-counter.glb*',route=>{
     counters++;
     return variant==='failure'?route.fulfill({status:404,body:''}):route.continue();
   });
   await page.route('**/island-home-round-bed.glb*',route=>{
     beds++;
     return variant==='failure'?route.fulfill({status:404,body:''}):route.continue();
   });
   await page.clock.setFixedTime(new Date('2026-11-23T04:00:00Z'));
   await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+path+'?lang='+locale);
   await page.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor();
   await page.evaluate(async variant=>{
     const e=await import('/src/mini-games/gakuro-island/engine.ts');
     const s=e.createIsland({mode:'real',name:'こもれび島',playerName:'ひなた',seed:variant==='none'?'clover-shores':'ribbon-river'});
     const world=e.getIsland(s.seed),hall=world.entities.find(x=>x.id==='hall');
     const adjacent=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)<=1);
     s.position={x:adjacent.x,z:adjacent.z};
     localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(s));
     localStorage.setItem('learning-rogue:gakuro-island:quality:v2',variant==='low'?'low':'normal');
   },variant);
   const enterHall=async()=>{
    await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
    const entry=page.locator('[data-island-problem-entry]');
    await entry.getByRole('button',{name:subject,exact:true}).click();
    await entry.getByRole('button',{name:addition}).first().click();
    await entry.getByRole('button',{name:start,exact:true}).click();
    await page.getByRole('button',{name:resume}).click();
    await page.getByRole('button',{name:hall,exact:true}).click();
   };
   const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
   await enterHall();
   const before=await read();
   assert.equal(counters+beds+exteriors,0,'assets are not fetched before invoking the lodge');
   const openSite=page.locator('[data-island-open-lodge-site]');
   if(width<900)await openSite.tap();else {await openSite.focus();await page.keyboard.press('Enter');}
   const location=page.locator('[data-island-lodge="site"]');
   await location.waitFor();
   if(variant==='none'){
    await location.locator('[data-island-lodge-site="unavailable"]').waitFor();
    assert.equal(await location.locator('[data-island-lodge-scene="site"]').count(),0);
    assert.equal(exteriors,0,'no viable site must not mount or request the exterior');
   }else{
    assert.equal(await location.locator('[data-island-lodge-site-cell]').count(),6);
    assert.equal(await location.locator('[data-island-lodge-site-front]').count(),1);
    await location.locator('[data-island-lodge-site-route]').waitFor();
    const mode=variant==='normal'?'ready':variant==='low'?'low':'fallback';
    const stage=location.locator('[data-island-lodge-scene="site"]');
    await stage.scrollIntoViewIfNeeded();
    await location.locator('[data-island-lodge-scene="site"][data-island-lodge-model="'+mode+'"]').waitFor();
    if(variant==='low'||variant==='no-webgl')assert.equal(exteriors,0);
    else assert(exteriors>=1);
   }
   await capture('lodge-site-'+variant+'.png');
   await press(location.locator('[data-island-lodge-back]'));
   await openSite.waitFor();
   assert.equal(await openSite.evaluate(e=>e===document.activeElement),true);
   assert.equal(counters+beds,0,'site preview never preloads desk or bed');
   if(['normal','failure','low'].includes(variant)){
    await press(openSite);
    const remember=location.locator('[data-island-lodge-bookmark-action="remember"]');
    await page.evaluate(()=>{
     const original=Storage.prototype.setItem;
     Storage.prototype.setItem=function(key,value){
      if(key==='gakuro-island-save-v1'&&JSON.parse(value).state?.lodgeBookmark)
       throw new DOMException('Test primary write failure','QuotaExceededError');
      return original.apply(this,[key,value]);
     };
     window.restoreBookmarkStorage=()=>{Storage.prototype.setItem=original;};
    });
    await press(remember);
    await location.locator('[data-island-lodge-bookmark-status="save-failed"]').waitFor();
    assert.equal(await location.locator('[data-island-lodge-bookmark]').count(),0);
    assert.equal((await read()).lodgeBookmark,undefined);
    await page.evaluate(()=>window.restoreBookmarkStorage());
    await press(remember);
    await location.locator('[data-island-lodge-bookmark-status="saved"]').waitFor();
    const saved=(await read()).lodgeBookmark;
    await capture('lodge-site-bookmarked-'+variant+'.png');
    assert(Number.isInteger(saved.x)&&Number.isInteger(saved.z));
    await page.reload();
    await enterHall();
    await press(openSite);
    const persisted=location.locator('[data-island-lodge-bookmark]');
    await persisted.waitFor();
    assert.equal(await persisted.getAttribute('data-island-lodge-bookmark'),saved.x+','+saved.z);
    assert.equal(await remember.count(),0);
    await press(location.locator('[data-island-lodge-bookmark-action="forget"]'));
    await location.locator('[data-island-lodge-bookmark-status="removed"]').waitFor();
    assert.equal((await read()).lodgeBookmark,undefined);
    await press(location.locator('[data-island-lodge-back]'));
    await openSite.waitFor();
   }
   const exteriorBeforeRoom=exteriors;
   const open=page.locator('[data-island-open-lodge]');
   if(width<900)await open.tap();else {await open.focus();await page.keyboard.press('Enter');}
   const lodge=page.locator('[data-island-lodge]');
   await lodge.getByRole('heading',{name:title,exact:true}).waitFor();
   const mode=variant==='normal'||variant==='none'?'ready':variant==='low'?'low':'fallback';
   await lodge.locator('[data-island-lodge-model="'+mode+'"]').waitFor();
   assert.equal(beds,0,'guest room model does not preload at reception');
   await press(lodge.locator('[data-island-lodge-bell]'));
   await lodge.locator('[data-island-lodge-guest="greeted"]').waitFor();
   assert.equal(await lodge.locator('[data-island-lodge-guest="greeted"] p').count(),1);
   await capture('reception-'+variant+'.png');
   await press(lodge.locator('[data-island-lodge-room]'));
   await page.locator('[data-island-lodge="room"] [data-island-lodge-model="'+mode+'"]').waitFor();
   await capture('guest-room-'+variant+'.png');
   const roomPanel=page.locator('[data-island-lodge="room"]');
   const renderer=roomPanel.locator('[data-island-lodge-model="'+mode+'"]');
   const firstResponse=await roomPanel.locator('[data-island-lodge-theme-guest="lamplight"]').innerText();
   const roomRequests=beds;
   const woodland=roomPanel.locator('[data-island-lodge-theme-choice="woodland"]');
   if(width<900)await woodland.tap();else{await woodland.focus();await page.keyboard.press('Enter');}
   await roomPanel.locator('[data-island-lodge-current-theme="woodland"]').waitFor();
   assert.equal(await woodland.getAttribute('aria-pressed'),'true');
   assert.notEqual(await roomPanel.locator('[data-island-lodge-theme-guest="woodland"]').innerText(),firstResponse);
   if(mode==='ready'){
    await page.locator('[data-island-lodge-rendered-theme="woodland"]').waitFor();
    assert.equal(await renderer.locator('canvas').count(),1);
   }else await roomPanel.locator('[data-island-lodge-sketch-prop="planter"]').waitFor();
   await capture('guest-room-woodland-'+variant+'.png');
   const lamplight=roomPanel.locator('[data-island-lodge-theme-choice="lamplight"]');
   await press(lamplight);
   assert.equal(await lamplight.getAttribute('aria-pressed'),'true');
   if(mode==='ready')await page.locator('[data-island-lodge-rendered-theme="lamplight"]').waitFor();
   else await roomPanel.locator('[data-island-lodge-sketch-prop="lamp"]').waitFor();
   assert.equal(beds,roomRequests,'theme changes must reuse the existing bed asset');

   if(variant==='low'||variant==='no-webgl')assert.equal(counters+beds,0,'2D / missing WebGL makes no asset requests');
   else assert(counters>=1&&beds>=1,'WebGL tries each viewed model');
   await press(lodge.locator('[data-island-lodge-back]'));
   await lodge.locator('[data-island-lodge-guest="greeted"]').waitFor();
   await press(lodge.locator('[data-island-lodge-back]'));
   await open.waitFor();
   assert.equal(await lodge.count(),0);
   assert.equal(await open.evaluate(e=>e===document.activeElement),true);
   assert.equal(exteriors,exteriorBeforeRoom,'ordinary reception and rooms never preload the exterior');
   const after=await read();
   for(const key of ['inventory','energy','coins','position','homeFurnishings','friendships'])assert.deepEqual(after[key],before[key]);
   console.log('PASS',variant,locale,width,height,counters,beds);
   await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS Island launcher/learning picker/hall/lodge, bell/guest/room, normal/404/no-WebGL/2D render, no unnecessary fetch or state changes');
}finally{await browser?.close();await vite?.close();}
