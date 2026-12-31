import {activateIslandNearby} from './fixtures/island-current-entry.mjs';
import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {armCivicStop,checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-clothes-pagination-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:390,h:844,touch:true,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-clothes-pagination',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.CLOTHES_CASE&&process.env.CLOTHES_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   const hero='magic-minato',wear='petal',id='facility-clothes';
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(50000);
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(async({key,time,hero,wear,low,id})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const a=await import('/src/mini-games/gakuro-island/islandFacilityConstructionActions.ts');
    const s=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time);
    const w=e.getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
    const p={x:hall.x,z:hall.z+1};
    if(!e.canWalk(w,p))throw Error('Physical workshop door is blocked');
    s.position={x:p.x,z:p.z};s.coins=104;s.energy=17;s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.gathered=Object.fromEntries(w.entities.filter(e=>e.item).slice(0,6).map(e=>[e.id,1]));
    const dishes=await import('/src/mini-games/gakuro-island/farmCatalog.ts');
    s.recipeJournal={version:1,made:dishes.DISH_IDS.slice(0,12)};
    const fish=await import('/src/mini-games/gakuro-island/fishCatalog.ts');
    s.fishLog=Object.fromEntries(fish.FISH_IDS.slice(0,6).map(id=>[id,1]));
    const loaded=e.readIslandSave(e.writeIslandSave(s));
    if(!loaded||a.facilityAchievement(loaded).stage!==4)throw Error('Fixture lost the saved milestone: '+JSON.stringify(loaded&&a.facilityAchievement(loaded)));
    const plots=a.listConstructionParcels(loaded,id).filter(p=>a.prepareFacilityConstruction(loaded,a.constructionChoice(loaded,id,p.lot)).code==='built');
    const pick=plots.find(p=>p.lot===12)??plots[0];
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {pick,coins:s.coins,energy:s.energy};
   },{key,time,hero,wear,low:true,id});
   const act=l=>q.touch?l.tap():l.click(),field=page.locator('[data-island-phase=field]'),door=page.locator('[data-island-facility-entry='+id+']');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-clothes]'),pane=page.locator('[data-island-construction]');
   const hit=s=>act(room.locator(s)),result=v=>room.locator('[data-clothes-result='+v+']');
   async function resume(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await field.waitFor();
   }
   async function steer(x,z,dx,dz,key){
    const stick=room.locator('.island-stick');
    if(q.touch)await stick.scrollIntoViewIfNeeded();
    const stop=await armCivicStop(page,{attr:'data-clothes-pose',x,z,dx,dz,key,tolerance:.20,touch:q.touch,axisTolerance:.38});
    if(q.touch){
     const b=await stick.boundingBox(),c=await context.newCDPSession(page),cx=b.x+b.width/2+9,cy=b.y+b.height/2-8;
     try{
      await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
      await page.waitForFunction(({cx,cy})=>{
       const p=document.querySelector('[data-island-clothes] [data-island-stick][data-active="true"]')?.getBoundingClientRect();
       return p&&Math.abs(p.x+p.width/2-cx)<3&&Math.abs(p.y+p.height/2-cy)<3;
      },{cx,cy},{timeout:5500});
      await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*27,y:cy+dz*27,id:1}]});
      await stop();
     }catch(e){
      const info=await page.evaluate(({cx,cy})=>({target:document.elementFromPoint(cx,cy)?.outerHTML.slice(0,260),pose:document.querySelector('[data-clothes-pose]')?.getAttribute('data-clothes-pose')}),{cx,cy});
      console.error('CLOTHES_TOUCH',x,z,info);await civicScreenshot(context,page,output,'clothes-touch-diagnostic');
      throw e;
     }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    }else{await page.keyboard.down(key);try{await stop();}finally{await page.keyboard.up(key);}}
   }
   await resume();
   const workshop=page.locator('[data-island-door-entry=hall]');
   await activateIslandNearby(page,workshop,act);
   await act(page.locator('[data-island-guide-workbench] [data-island-service=construction]').first());
   await act(page.locator('[data-open-island-construction]'));
   await pane.locator('[data-construction-facility]').selectOption(id);
   await pane.locator('[data-construction-plot]').selectOption(String(fixture.pick.lot));
   await act(pane.locator('[data-construction-confirm]'));await pane.locator('[data-construction-result=built]').waitFor();
   await act(pane.locator('[data-construction-back]'));await act(page.locator('.island-sheet > header > button'));
   await walkToIslandFacility(page,id);await door.waitFor();
   if(q.lang==='ja')await page.waitForFunction(({x,z})=>{
    const p=document.querySelector('[data-island-phase=field]')?.getAttribute('data-island-pose')?.split(',').map(Number);
    return p&&Math.hypot(p[0]-x,p[1]-z-1)<.15;
   },fixture.pick);
   const outdoorPad=await page.locator('.gakuro-island > .island-stick-slot .island-stick, .island-controls .island-stick, .island-stick[data-island-stick-floating=true]').first().boundingBox();
   await act(door);await checkCivicView(room,'clothes',hero,wear);
   const full=await page.locator('.island-sheet[data-island-interior=clothes]').boundingBox();
   assert(full&&full.width>=q.w-2&&full.height>=q.h-2,'Clothes must open fullscreen');
   const indoor=await room.locator('[data-island-stick-floating=true]').boundingBox();
   assert(indoor&&outdoorPad&&Math.abs(indoor.x-outdoorPad.x)<6&&Math.abs(indoor.y-outdoorPad.y)<6,'Indoor control must match the outdoor lower-left position');


   await steer(3,2,0,-1,'KeyW');await room.and(page.locator('[data-clothes-station="1"]')).waitFor();
   await hit('[data-island-service=fitting]');
   const search=room.locator('[data-clothes-search]'),items=room.locator('[data-clothes-pick]:not([data-clothes-pick=none])');
   const mirror=room.locator('[data-clothes-mirror]'),pageStatus=room.locator('[data-clothes-page]');
   const next=room.locator('[data-clothes-page-next]'),prev=room.locator('[data-clothes-page-prev]');
   const quote=room.locator('[data-clothes-quote]');
   const meta=await page.evaluate(async()=>{
    const m=await import('/src/mini-games/gakuro-island/islandClothesData.ts');
    return Object.fromEntries(m.LOOK_IDS.map(id=>[id,m.LOOKS[id].names]));
   });
   const total=Object.keys(meta).length,pageCount=Math.ceil(total/24);
   const visibleIds=()=>items.evaluateAll(nodes=>nodes.map(node=>node.dataset.clothesPick));
   assert(total>=423);
   assert.equal(await room.locator('[data-clothes-results]').getAttribute('data-clothes-results'),String(total));
   assert.equal(await pageStatus.getAttribute('data-clothes-pages'),String(pageCount));
   assert.equal(await prev.getAttribute('aria-disabled'),'true');
   assert.deepEqual(await visibleIds(),Object.keys(meta).slice(0,24));
   assert(((box)=>box.width>=44&&box.height>=44)(await next.boundingBox()));
   assert(((box)=>box.width>=44&&box.height>=44)(await prev.boundingBox()));

   // Select an existing legacy item from page 1, then browse farther without dropping the fitting.
   const before=await save(),chosen='satchel';
   await hit('[data-clothes-pick='+chosen+']');
   const price=Number(await quote.getAttribute('data-clothes-quote'));
   assert(price>0);
   assert.equal(await mirror.getAttribute('data-clothes-mirror-selection'),chosen);
   await act(next);assert.equal(await pageStatus.getAttribute('data-clothes-page'),'2');
   assert.deepEqual(await visibleIds(),Object.keys(meta).slice(24,48));
   assert.equal(await mirror.getAttribute('data-clothes-mirror-selection'),chosen);
   assert.equal(await quote.getAttribute('data-clothes-quote'),String(price));
   await prev.focus();await prev.press('Space');
   assert.equal(await pageStatus.getAttribute('data-clothes-page'),'1');
   assert.equal(await prev.evaluate(el=>el===document.activeElement),true,'page-edge retains keyboard focus');
   await prev.press('Enter');assert.equal(await pageStatus.getAttribute('data-clothes-page'),'1','edge cannot page backwards');
   await act(next);

   const newest=Object.keys(meta).at(-1);
   await search.fill(meta[newest][q.lang==='ja'?0:1]);
   assert((await visibleIds()).includes(newest));
   assert.equal(await pageStatus.count(),0,'one result has no pager');
   assert.equal(await mirror.getAttribute('data-clothes-mirror-selection'),chosen);
   await search.fill('xx-no-such-outfit-slug');
   assert.equal(await items.count(),0);
   assert.equal(await pageStatus.count(),0,'no results have no pager');
   assert.equal(await quote.getAttribute('data-clothes-quote'),String(price));
   const playerPose=await room.getAttribute('data-clothes-pose');
   await search.focus();await search.pressSequentially('wasd');
   assert.equal(await room.getAttribute('data-clothes-pose'),playerPose,'typing search never walks away from the fitting');
   await hit('[data-clothes-clear-search]');
   assert.equal(await pageStatus.getAttribute('data-clothes-page'),'1');
   assert.deepEqual((await save()).clothesWardrobe,before.clothesWardrobe,'browsing did not write the save');
   await civicScreenshot(context,page,output,'clothes-catalog-paged-'+q.lang);
   await hit('[data-clothes-confirm]');await result('bought').waitFor();
   assert.equal((await save()).coins,before.coins-price);
   assert.deepEqual((await save()).clothesWardrobe,{version:1,revision:1,owned:[chosen],wear:chosen});
   await hit('[data-clothes-owned-only]');
   assert.deepEqual(await visibleIds(),[chosen]);
   assert.equal(await pageStatus.count(),0);
   await hit('[data-clothes-clear-search]');
   assert.equal(await pageStatus.getAttribute('data-clothes-page'),'1');
   await hit('[data-island-service-close]');
   await act(page.locator('.island-sheet[data-island-interior=clothes] > header > button[aria-label]').first());
   await field.locator('[data-island-look='+chosen+']').waitFor();
   await resume(true);
   await field.locator('[data-island-look='+chosen+']').waitFor();
   assert.deepEqual((await save()).clothesWardrobe,{version:1,revision:1,owned:[chosen],wear:chosen});
   assert.deepEqual(errors,[]);
   console.log('PASS '+q.lang+' portrait touch '+total+' outfits: catalog pages, preview/quote persistence, localized find, legacy item buy and resume.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
