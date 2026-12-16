import assert from 'node:assert/strict';
import {armCivicStop,checkCivicView,civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-wearable-browser-'));
await mkdir(output,{recursive:true});
const time=Date.parse('2026-12-05T11:00:00+09:00'),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-clothes',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.WEARABLE_CASE&&process.env.WEARABLE_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch,timezoneId:'Asia/Tokyo'});
  let page,stage='boot';
  try{
   const hero='magic-minato',wear='petal',id='facility-clothes';
   const fallback=process.env.CIVIC_FALLBACK==='1';
   if(fallback)await context.addInitScript(()=>{
    const orig=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return /^webgl/.test(kind)?null:orig.call(this,kind,...args);};
   });
   page=await context.newPage();const errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(50000);
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'commit'});
   const fixture=await page.evaluate(async({key,time,hero,wear,low,id})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const a=await import('/src/mini-games/gakuro-island/islandFacilityConstructionActions.ts');
    const s=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time);
    const w=e.getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
    const p=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(hall.x-p.x)+Math.abs(hall.z-p.z)===1);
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
    if(!pick)throw Error('Could not build real outfit shop fixture');
    const built=a.prepareFacilityConstruction(loaded,a.constructionChoice(loaded,id,pick.lot));
    if(built.code!=='built')throw Error('Could not place outfit shop');
    const ready={...built.next,position:built.door,clothesWardrobe:{version:1,revision:2,owned:['satchel','apron'],wear:'apron'}};
    const design=await import('/src/mini-games/gakuro-island/islandDesignCanvasData.ts');
    const decor=await import('/src/mini-games/gakuro-island/islandWearableDesignData.ts');
    const art=Array.from({length:32**2},(_,i)=>((i%32>>2)+(Math.floor(i/32)>>2))%2?'1':'4').join('');
    const editorKey=design.islandDesignCanvasKey(ready),ledgerKey=decor.wearableKey(ready);
    localStorage.setItem(editorKey,design.serializeIslandDesign(art));
    const serialized=e.writeIslandSave(ready);
    if(!serialized||!e.readIslandSave(serialized))throw Error('Fixture could not serialize the built shop and owned wardrobe');
    localStorage.setItem(key,serialized);localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {editorKey,ledgerKey,art,door:built.door,coins:ready.coins,energy:ready.energy};
   },{key,time,hero,wear,low:fallback,id});
   const act=l=>q.touch?l.tap():l.click(),field=page.locator('[data-island-phase=field]'),door=page.locator('[data-island-facility-entry='+id+']');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-clothes]');
   const shot=n=>civicScreenshot(context,page,output,n+'-'+q.lang);
   async function resume(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:/^(計算|Math|けいさん)$/}));await act(picker.getByRole('button',{name:/1(?:けた|ケタ)のたし算|Math G1: Addition and Subtraction/}).first());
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
   const pickArt=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),fixture.editorKey);
   const ledger=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),fixture.ledgerKey);
   const visual=room.locator('[data-civic-room=clothes]');
   const model=visual.locator('[data-room-hero='+hero+']');
   const canvas=visual.locator('canvas');
   const shown=async id=>{
    if(fallback)await room.locator('[data-clothes-fallback-wear='+id+']').waitFor();
    else await visual.locator('[data-room-look='+id+']').waitFor();
   };
   const service=room.locator('dialog[data-island-service-dialog]');
   const showMirrorControls=async()=>{
    if(!(await service.isVisible()))await act(room.locator('[data-island-service-interact][data-island-service=fitting]'));
    await service.and(room.locator('dialog[open]')).waitFor();
    await service.locator('[data-clothes-design-controls]').waitFor();
   };
   const hideMirrorControls=async()=>{
    if(await service.isVisible())await act(service.locator('[data-island-service-close]'));
    await service.waitFor({state:'hidden'});
   };
   const mirrorHit=selector=>act(service.locator(selector));
   const chooseDesign=async target=>{
    await showMirrorControls();
    await mirrorHit('[data-clothes-design-apply='+target+']');
    await service.locator('[data-clothes-design-status=applied]').waitFor();
    await hideMirrorControls();
   };
   const enter=async (look)=>{
    await door.waitFor();await act(door);await checkCivicView(room,'clothes',hero,wear);
    await steer(3,2,0,-1,'KeyW');await room.and(page.locator('[data-clothes-station="1"]')).waitFor();
    await shown(look);
   };
   const leave=async()=>{await hideMirrorControls();await act(page.locator('.island-sheet[data-island-interior=clothes] > header > button').first());await door.waitFor();};
   const outside=async()=>{
    const scene=field.locator('[data-island-scene][data-island-look=satchel][data-island-umbrella=open]');
    await scene.waitFor();
    if(!fallback)await scene.locator('[data-island-look-mesh=satchel][data-island-umbrella-mesh=patterned][data-island-hero-ready='+hero+'][data-island-scarf-mesh='+wear+']').waitFor();
    assert.equal((await save()).avatar,hero);
   };
   stage='resume';await resume(true);const before=await save();
   stage='32 apron at fitting mirror';await enter('apron');
   const plain=!fallback?await canvas.screenshot():null;
   await chooseDesign('apron');
   assert.equal((await ledger()).patterns.apron,fixture.art);
   if(plain)assert(!(await canvas.screenshot()).equals(plain),'Applying a 32×32 apron must change visible pixels');
   else await room.locator('[data-clothes-fallback-pattern]').waitFor();
   await shot('wearable-32-apron');
   stage='editor enlargement';await leave();
   await act(page.getByRole('button',{name:q.touch?'Island notebook':'アイランドノート',exact:true}));
   await act(page.locator('[data-island-design-open]'));
   const design=page.locator('[data-island-design]');
   await act(design.locator('[data-island-design-enlarge]'));
   await design.locator('[data-island-design-resolution="64"]').waitFor();
   await act(design.locator('[data-island-design-color="5"]'));
   await act(design.locator('[data-island-design-paint]'));
   await act(design.locator('[data-island-design-save]'));
   await design.locator('[data-island-design-status=saved]').waitFor();
   const upgraded=await pickArt();assert.equal(upgraded.version,2);assert.equal(upgraded.pixels.length,4096);
   await act(design.locator('[data-island-design-close]'));
   await act(page.locator('.island-sheet > header > button').first());
   stage='64 satchel and umbrella fitting';await enter('apron');
   await showMirrorControls();
   await mirrorHit('[data-clothes-pick=satchel]');
   await service.locator('[data-clothes-quote="0"]').waitFor();
   await mirrorHit('[data-clothes-confirm]');await service.locator('[data-clothes-result=equipped]').waitFor();
   await hideMirrorControls();
   await shown('satchel');const secondPlain=!fallback?await canvas.screenshot():null;
   await chooseDesign('satchel');
   if(secondPlain)assert(!(await canvas.screenshot()).equals(secondPlain),'Applying a 64×64 satchel must change visible pixels');
   await chooseDesign('umbrella');
   await showMirrorControls();
   await mirrorHit('[data-clothes-umbrella-preview]');
   await hideMirrorControls();
   assert.equal((await ledger()).umbrellaOpen,false,'Fitting preview must not equip the umbrella');
   if(fallback)await room.locator('[data-clothes-fallback-umbrella-pattern]').waitFor();
   else await visual.locator('[data-room-umbrella=open]').waitFor();
   await showMirrorControls();
   await mirrorHit('[data-clothes-umbrella-toggle]');
   await service.locator('[data-clothes-design-status=opened]').waitFor();
   await hideMirrorControls();
   const persisted=await ledger();
   assert.deepEqual(persisted.patterns,{apron:fixture.art,satchel:upgraded.pixels,umbrella:upgraded.pixels});
   assert.equal(persisted.umbrellaOpen,true);
   if(!fallback)await model.waitFor();
   await shot('wearable-64-fitting');
   stage='outdoor same hero';await leave();await outside();await shot('wearable-64-outdoors');
   stage='reload and reopen';await resume(true);await outside();
   await enter('satchel');
   if(fallback)await room.locator('[data-clothes-fallback-umbrella-pattern]').waitFor();
   else await visual.locator('[data-room-umbrella=open]').waitFor();
   await shot('wearable-64-reopened');
   assert.deepEqual(await ledger(),persisted);
   const after=await save();
   assert.deepEqual(after.position,fixture.door);
   for(const key of ['coins','inventory','energy','avatar','wardrobe','clockMinutes'])assert.deepEqual(after[key],before[key],key);
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,fallback?'2D':'WebGL','same hero, real fitting mirror, 32×32 apron and 64×64 satchel/umbrella, no charge, outdoor and reload');
  }catch(error){
   console.error('WEARABLE BROWSER FAILED',q.lang,stage);
   if(page)await civicScreenshot(context,page,output,'wearable-failure-'+q.lang).catch(()=>{});
   throw error;
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
