import {activateIslandNearby} from './fixtures/island-current-entry.mjs';
import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {armCivicStop,checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-clothes-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
 {lang:'hi',w:568,h:320,compact:true,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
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
  if(process.env.CLOTHES_CASE&&process.env.CLOTHES_CASE!==(q.compact?'compact':q.lang))continue;
  if(q.compact&&process.env.ISLANDCRAFT_LOOK_PROOF==='1')continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   const hero='magic-minato',wear='petal',id='facility-clothes';
   await disableCivicWebgl(context);
   if(q.lang==='ja')await context.addInitScript(()=>{
    const C=globalThis.AudioContext;window.clothesSongs=[];
    globalThis.AudioContext=class extends C{constructor(...args){super(...args);if(window.trackClothesTheme)window.clothesSongs.push(this);}};
   });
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
   },{key,time,hero,wear,low:q.lang==='en'||q.compact===true,id});
   const act=l=>q.touch?l.tap():l.click(),field=page.locator('[data-island-phase=field]'),door=page.locator('[data-island-facility-entry='+id+']');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-clothes]'),pane=page.locator('[data-island-construction]');
   const hit=s=>act(room.locator(s)),result=v=>room.locator('[data-clothes-result='+v+']');
   const shot=async n=>{if(q.lang==='ja'&&process.env.CIVIC_FALLBACK!=='1')await civicScreenshot(context,page,output,n);};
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
   await shot('clothes-exterior-ja');await act(door);await checkCivicView(room,'clothes',hero,wear);
   const full=await page.locator('.island-sheet[data-island-interior=clothes]').boundingBox();
   assert(full&&full.width>=q.w-2&&full.height>=q.h-2,'Clothes must open fullscreen');
   const indoor=await room.locator('[data-island-stick-floating=true]').boundingBox();
   assert(indoor&&outdoorPad&&Math.abs(indoor.x-outdoorPad.x)<6&&Math.abs(indoor.y-outdoorPad.y)<6,'Indoor control must match the outdoor lower-left position');


   await steer(3,2,0,-1,'KeyW');await room.and(page.locator('[data-clothes-station="1"]')).waitFor();
   const fallback=process.env.CIVIC_FALLBACK==='1',canvas=room.locator('[data-civic-room=clothes] canvas');
   const shown=async id=>{
    if(fallback){if(id==='none')assert.equal(await room.locator('[data-clothes-fallback-wear]').count(),0);else await room.locator('[data-clothes-fallback-wear='+id+']').waitFor();}
    else await room.locator('[data-room-look='+id+']').waitFor();
   };
   if(process.env.ISLANDCRAFT_LOOK_PROOF==='1'){
    await hit('[data-island-service=fitting]');
    const choices=room.locator('[data-clothes-pick]:not([data-clothes-pick=none])');
    const total=await page.evaluate(async()=>{const m=await import('/src/mini-games/gakuro-island/islandClothesData.ts');return m.LOOK_IDS.length;});
    assert(total>=423);
    assert.equal(await room.locator('[data-clothes-results]').getAttribute('data-clothes-results'),String(total));
    assert.equal(await choices.count(),24);
    const counts=new Map(),oldOutlines=new Set(),seen=new Set(),thumbnails=[];
    const nav=room.locator('[data-clothes-page]');
    const pages=Number(await nav.getAttribute('data-clothes-pages'));
    assert.equal(pages,Math.ceil(total/24));
    for(let pageIndex=1;pageIndex<=pages;pageIndex++){
     await room.locator('[data-clothes-page="'+pageIndex+'"]').waitFor();
     const cards=await choices.evaluateAll(nodes=>nodes.map(el=>{
      const svg=el.querySelector('svg'),d=p=>p?.getAttribute('d');
      return {id:el.dataset.clothesPick,hasIcon:!!svg,wave:svg?.dataset.tailoredWave,cut:svg?.dataset.tailoredCut,
       feature:svg?.dataset.tailoredFeature,first:d(svg?.querySelector(':scope > path:first-child')),silhouette:d(svg?.querySelector('[data-tailored-body]')),
       seam:d(svg?.querySelector('[data-tailored-seam]')),detail:d(svg?.querySelector('[data-tailored-detail]'))};
     }));
     assert.equal(cards.length,Math.min(24,total-(pageIndex-1)*24));
     for(const card of cards){
      assert(card.hasIcon&&!seen.has(card.id),card.id);seen.add(card.id);
      counts.set(card.wave,(counts.get(card.wave)??0)+1);
      if(!card.cut&&card.first)oldOutlines.add(card.first);
      if(card.wave==='6')thumbnails.push(card);
     }
     if(pageIndex<pages)await hit('[data-clothes-page-next]');
    }
    assert.equal(seen.size,total);assert.equal(oldOutlines.size,6);
    const baselineWaves={4:50,5:32,6:24,7:24,8:24,9:24,10:24,11:32,12:32,13:32,14:32,15:32,16:32};
    for(const [wave,count] of Object.entries(baselineWaves))assert.equal(counts.get(wave),count,wave);
    if(total===500)for(const [wave,count] of [['17',20],['18',20],['19',20],['20',17]])assert.equal(counts.get(wave),count,wave);
    assert.equal(new Set(thumbnails.map(card=>card.cut)).size,6);
    assert.equal(new Set(thumbnails.map(card=>card.silhouette)).size,6);
    assert.equal(new Set(thumbnails.map(card=>card.feature)).size,4);
    assert.equal(new Set(thumbnails.map(card=>card.detail)).size,4);
    assert.equal(new Set(thumbnails.map(card=>[card.silhouette,card.seam,card.detail].join('|'))).size,24);
    const picks={
     ja:process.env.CLOTHES_WAVE_28==='1'?['leadlightWindowLongVestTripleWindowPin',69,'色ガラス工房の窓格子ロングベスト・三つ窓の色ガラス留め','leadlightWindowLongVest','tripleWindowPin']:process.env.CLOTHES_WAVE_27_A?['potteryGuardKilnButton',57,'朝の窯の窯焼き釦窯場の前ガード服','potteryGuard','kilnButton']:['harborSignalSmockSemaphoreClip',64,'港の信号係スモック・信号旗留め','harborSignalSmock','semaphoreClip'],
     en:['drizzleDolmanRainFastener',62,'Drizzle station rain clasp drizzle dolman shell','drizzleDolman','rainFastener'],
     hi:['glacierSherpaAlpineLoop',69,'びゃくやの きろの さんがくむすび ひょうがボアトラベルふく','glacierSherpa','alpineLoop'],
    };
    const [chosen,price,localized,cut,feature]=picks[q.lang],before=await save();
    const search=room.locator('[data-clothes-search]');
    if(!q.touch){
     const beforeSearch=await room.getAttribute('data-clothes-pose');
     await search.focus();await page.keyboard.type('wasd');
     assert.equal(await search.inputValue(),'wasd');
     await room.locator('[data-clothes-results="0"]').waitFor();
     assert.equal(await room.getAttribute('data-clothes-pose'),beforeSearch,'typing search cannot move player');
    }
    const query=q.lang==='ja'&&!process.env.CLOTHES_WAVE_27_A&&!process.env.CLOTHES_WAVE_28?'スモック':localized;
    await search.fill(query);
    assert(Number(await room.locator('[data-clothes-results]').getAttribute('data-clothes-results'))<total);
    if(q.lang==='en')assert.equal(await room.locator('[data-clothes-results]').innerText(),'1 item');
    const pick=room.locator('[data-clothes-pick='+chosen+']');
    assert((await pick.innerText()).includes(localized));
    await pick.locator('svg[data-tailored-cut='+cut+'][data-tailored-feature='+feature+']').waitFor({state:'attached'});
    await pick.scrollIntoViewIfNeeded();
    await civicScreenshot(context,page,output,'islandcraft-shop-'+q.lang);
    const mirror=room.locator('[data-clothes-mirror]'),mirrorCanvas=mirror.locator('canvas');
    if(!fallback)await mirror.and(room.locator('[data-clothes-mirror=webgl][data-clothes-mirror-look=none]')).waitFor();
    const base=fallback?null:await mirrorCanvas.screenshot();
    await hit('[data-clothes-pick='+chosen+']');await shown(chosen);
    assert.equal(await mirror.getAttribute('data-clothes-mirror-selection'),chosen);
    if(base){
     await mirror.and(room.locator('[data-clothes-mirror=webgl][data-clothes-mirror-look='+chosen+']')).waitFor();
     assert(!(await mirrorCanvas.screenshot()).equals(base),'visible in-dialog 3D mirror redraws actual outfit pixels');
    }else assert.equal(await mirror.getAttribute('data-clothes-mirror'),'fallback');
    await civicScreenshot(context,page,output,'islandcraft-fitting-preview-'+q.lang);
    const quote=room.locator('[data-clothes-quote]');
    const priorQuote=await quote.getAttribute('data-clothes-quote');
    await search.fill('xx-zebra-spaceship-xx');
    await room.locator('[data-clothes-results="0"]').waitFor();
    await shown(chosen);
    assert.equal(await quote.getAttribute('data-clothes-quote'),priorQuote,'filter never changes preview or buy price');
    await hit('[data-clothes-clear-search]');
    assert.equal(await room.locator('[data-clothes-results]').getAttribute('data-clothes-results'),String(total));
    assert.equal(await choices.count(),24);
    await search.fill(query);
    await hit('[data-clothes-cancel]');await shown('none');
    assert.deepEqual((await save()).clothesWardrobe,before.clothesWardrobe);
    await hit('[data-clothes-pick='+chosen+']');await hit('[data-clothes-confirm]');await result('bought').waitFor();
    assert.equal((await save()).coins,before.coins-price);
    assert.deepEqual((await save()).clothesWardrobe,{version:1,revision:1,owned:[chosen],wear:chosen});
    await hit('[data-clothes-owned-only]');
    assert.equal(await choices.count(),1);
    assert.equal(await choices.first().getAttribute('data-clothes-pick'),chosen);
    await hit('[data-island-service-close]');await shown(chosen);
    await shot('islandcraft-worn-indoors-ja');
    await act(page.locator('.island-sheet[data-island-interior=clothes] > header > button[aria-label]').first());await door.waitFor();
    await field.locator('[data-island-look='+chosen+']').waitFor();
    if(!fallback)await field.locator('[data-island-look-mesh='+chosen+'][data-island-hero-ready='+hero+'][data-island-scarf-mesh='+wear+']').waitFor();
    await shot('islandcraft-worn-outside-ja');
    await resume(true);await door.waitFor();await field.locator('[data-island-look='+chosen+']').waitFor();
    assert.deepEqual((await save()).clothesWardrobe,{version:1,revision:1,owned:[chosen],wear:chosen});
    assert.deepEqual(errors,[]);
    console.log('PASS',q.lang,q.w,q.h,fallback?'2D':'WebGL',total+' real catalog pieces, newest batch selected, fitting/cancel, purchase, same avatar and scarf outdoors, persisted reload');
    continue;
   }
   await hit('[data-island-service=fitting]');
   const before=await save();
   await shown('none');
   const base=!fallback&&q.lang==='ja'?await canvas.screenshot():null;
   await hit('[data-clothes-pick=apron]');await shown('apron');
   if(q.compact){
    const visible=await room.locator('[data-clothes-mirror]').evaluate(mirror=>{
     const panel=mirror.closest('.island-service-scroll');
     const action=panel.querySelector('[data-clothes-confirm]');
     const viewport=panel.getBoundingClientRect();
     const within=el=>{
      const r=el.getBoundingClientRect();
      const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return r.top>=viewport.top-1&&r.bottom<=viewport.bottom+1&&el.contains(hit);
     };
     return {mirror:within(mirror),confirm:within(action)};
    });
    assert.deepEqual(visible,{mirror:true,confirm:true},'A real tap immediately reveals both the mirror and purchase button at 568×320');
    if(process.env.QA_OUTPUT)await civicScreenshot(context,page,output,'compact-fitting-after-tap');
   }
   if(base)assert(!(await canvas.screenshot()).equals(base),'3D fitting must change actual pixels');
   assert.deepEqual((await save()).clothesWardrobe,undefined);
   assert.equal((await save()).coins,before.coins);
   await hit('[data-clothes-cancel]');await shown('none');
   await hit('[data-clothes-pick=satchel]');await shown('satchel');
   await room.locator('[data-clothes-quote="12"]').waitFor();
   if(q.lang==='ja'){
    await page.evaluate(k=>{
      const orig=Storage.prototype.setItem;window.restoreClothesSet=()=>{Storage.prototype.setItem=orig;};
      Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.clothesWardrobe?.wear==='satchel')throw new DOMException('test','QuotaExceededError');return orig.call(this,key,value);};
    },key);
    await hit('[data-clothes-confirm]');await result('save-failed').waitFor();
    assert.equal((await save()).coins,before.coins);assert.equal((await save()).clothesWardrobe,undefined);
    await page.evaluate(()=>window.restoreClothesSet());
   }
   await hit('[data-clothes-confirm]');await result('bought').waitFor();await shown('satchel');
   await hit('[data-island-service-close]');await shot('clothes-fitting-ja');
   await hit('[data-island-service=fitting]');
   const bought=await save();
   assert.equal(bought.coins,before.coins-12);assert.deepEqual(bought.clothesWardrobe,{version:1,revision:1,owned:['satchel'],wear:'satchel'});
   for(const k of ['energy','avatar','wardrobe','clockMinutes','inventory'])assert.deepEqual(bought[k],before[k],k);
   await hit('[data-clothes-pick=none]');await shown('none');
   await hit('[data-clothes-confirm]');await result('removed').waitFor();
   await hit('[data-clothes-pick=satchel]');await room.locator('[data-clothes-quote="0"]').waitFor();
   await hit('[data-clothes-confirm]');await result('equipped').waitFor();await shown('satchel');
   assert.equal((await save()).coins,bought.coins);
   await hit('[data-island-service-close]');
   if(q.lang==='ja'){
    await page.evaluate(()=>{window.trackClothesTheme=true;});
    await hit('[data-clothes-music]');await page.waitForFunction(()=>window.clothesSongs.some(c=>c.state==='running'));
   }
   await act(page.locator('.island-sheet[data-island-interior=clothes] > header > button[aria-label]').first());await door.waitFor();
   const fieldWear=async()=>{
    await field.locator('[data-island-look=satchel]').waitFor();
    if(!fallback)await field.locator('[data-island-look-mesh=satchel][data-island-hero-ready='+hero+'][data-island-scarf-mesh='+wear+']').waitFor();
   };
   await fieldWear();await shot('clothes-worn-outside-ja');
   if(q.lang==='ja')await page.waitForFunction(()=>window.clothesSongs.length===1&&window.clothesSongs[0].state==='closed');
   await resume(true);await door.waitFor();await fieldWear();
   await act(door);await checkCivicView(room,'clothes',hero,wear);await shown('satchel');
   assert.deepEqual((await save()).position,{x:fixture.pick.x,z:fixture.pick.z+1});
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,fallback?'2D':'WebGL','physical mirror, free preview/cancel, seasonal buy/retry, no duplicate debit, outdoors + reload');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
