import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {armCivicStop,checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-seed-shop-'));
await mkdir(output,{recursive:true});
const time=Date.parse('2026-12-05T11:00:00+09:00'),key='gakuro-island-save-v1',legacy=process.env.LEGACY_FACILITY_SAVE==='1',prepared=process.env.SEED_STAFF_PROOF==='1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-seed-shop',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.SEED_SHOP_CASE&&process.env.SEED_SHOP_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch,timezoneId:'Asia/Tokyo'});
  try{
   const hero='magic-minato',wear='petal',id='facility-seed-shop';
   await disableCivicWebgl(context);
   if(q.lang==='ja')await context.addInitScript(()=>{
    const C=globalThis.AudioContext;window.seedSongs=[];
    globalThis.AudioContext=class extends C{constructor(...args){super(...args);if(window.trackSeedTheme)window.seedSongs.push(this);}};
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const value=await page.evaluate(async({key,time,hero,wear,low,id,legacy,prepared})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const a=await import('/src/mini-games/gakuro-island/islandFacilityConstructionActions.ts');
    let s=(legacy?e.createIsland:e.createIslandWithFacilityPlan)({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time);
    const w=e.getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
    const p=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(hall.x-p.x)+Math.abs(hall.z-p.z)===1);
    s.position={x:p.x,z:p.z};s.coins=105;s.energy=17;s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.gathered=Object.fromEntries(w.entities.filter(e=>e.item).slice(0,3).map(e=>[e.id,1]));
    if(legacy){
     const d=await import('/src/mini-games/gakuro-island/islandDistrictActions.ts');
     const prior=d.availableDistrictLots(s,'facility-weather-lab').map(to=>d.prepareDistrictMove(s,d.newDistrictHistory(),d.districtChoice(s,'move',{id:'facility-weather-lab',from:'original',to}))).find(r=>r.code==='moved');
     if(!prior)throw Error('No legacy relocation fixture');
     s=prior.next;
    }
    const options=a.listConstructionParcels(s,id).filter(p=>a.prepareFacilityConstruction(s,a.constructionChoice(s,id,p.lot)).code==='built');
    if(options.length<2)throw Error('Not enough viable plots');
    const first=options[0];
    if(legacy)s.customPaths={[first.x+','+first.z]:'stone'};
    const pick=options.slice(1).find(p=>p.lot===12)??options[1];
    if(prepared){const built=a.prepareFacilityConstruction(s,a.constructionChoice(s,id,pick.lot));if(built.code!=='built'||!built.next)throw Error('Could not prepare nursery fixture');s=built.next;}
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {pick,first,oldBuildings:e.getIslandForState(s).entities.filter(f=>f.kind==='facility')};
   },{key,time,hero,wear,low:process.env.CIVIC_FALLBACK==='1',id,legacy,prepared});
   const act=l=>q.touch?l.tap():l.click(),field=page.locator('[data-island-phase=field]'),door=page.locator('[data-island-facility-entry='+id+']');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-seed-shop]'),pane=page.locator('[data-island-construction]');
   const shot=async name=>{if(q.lang==='ja'&&process.env.CIVIC_FALLBACK!=='1')await civicScreenshot(context,page,output,name);};
   async function resume(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await field.waitFor();
   }
   console.log('START',q.lang,prepared?'existing facility':'construction');
   await resume();
   if(!prepared){
   await act(page.getByRole('button',{name:/^(工作台を開く|Open workshop|こうさくだいを ひらく)$/}));
   await act(page.locator('[data-island-interior=workshop] [data-island-service=construction]').filter({visible:true}));
   await act(page.locator('[data-open-island-construction]'));
   if(legacy){
    assert.equal((await save()).facilityConstruction,undefined);
    await pane.locator('[data-construction-legacy]').waitFor();
    await pane.locator('[data-construction-facility]').selectOption('facility-weather-lab');
    await pane.locator('[data-construction-protected]').waitFor();
    assert.equal(await pane.locator('[data-construction-plot]').count(),0);
   }
   await pane.locator('[data-construction-facility]').selectOption(id);
   if(legacy){
    await pane.locator('[data-construction-plot]').selectOption(String(value.first.lot));
    await pane.locator('[data-construction-result=occupied]').waitFor();
    assert.equal((await save()).facilityConstruction,undefined);
   }
   await pane.locator('[data-construction-plot]').selectOption(String(value.pick.lot));
   if(legacy){
    await pane.locator('[data-construction-preview]').waitFor();
    await shot('nursery-legacy-plot-ja');
   }
   await act(pane.locator('[data-construction-confirm]'));await pane.locator('[data-construction-result=built]').waitFor();
   if(legacy){
    const s=await save();
    assert.deepEqual(s.facilityConstruction,{version:1,revision:1,lots:{[id]:value.pick.lot},legacy:true});
    assert.equal(s.customPaths[value.first.x+','+value.first.z],'stone');
    assert(s.districtLayout.sites['facility-weather-lab']);
    const buildings=await page.evaluate(async key=>{
     const e=await import('/src/mini-games/gakuro-island/engine.ts');
     return e.getIslandForState(e.readIslandSave(localStorage.getItem(key))).entities.filter(f=>f.kind==='facility'&&f.id!=='facility-seed-shop');
    },key);
    assert.deepEqual(buildings,value.oldBuildings);
   }
   await act(pane.locator('[data-construction-back]'));await act(page.locator('.island-sheet > header > button'));
   }
   await walkToIslandFacility(page,id);await door.waitFor();
   if(process.env.CIVIC_FALLBACK!=='1')await field.locator('canvas').first().waitFor();
   if(q.lang==='ja')await page.waitForFunction(({x,z})=>{
    const p=document.querySelector('[data-island-phase=field]')?.getAttribute('data-island-pose')?.split(',').map(Number);
    return p&&Math.hypot(p[0]-x,p[1]-z-1)<.15;
   },value.pick);
   await shot('nursery-exterior-ja');await act(door);await checkCivicView(room,'seedShop',hero,wear);
   assert.equal(await room.locator('[data-seed-quote]').count(),0);
   const staff=visible=>process.env.CIVIC_FALLBACK==='1'
    ? room.locator('svg [data-seed-keeper]').waitFor({state:visible?'visible':'hidden'})
    : room.locator('[data-civic-room=seedShop] [data-room-keeper='+(visible?'present':'away')+']').waitFor();
   if(prepared){await staff(true);await shot('nursery-open');}
   const stop=await armCivicStop(page,{attr:'data-seed-pose',x:3,z:2,dx:0,dz:-1,key:'KeyW',tolerance:.18,touch:q.touch,axisTolerance:.27});
   if(q.touch){
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();
    const b=await stick.boundingBox(),c=await context.newCDPSession(page),x=b.x+b.width/2,y=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await room.locator('[data-island-stick][data-active=true]').waitFor();
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-28,id:1}]});
    try{await stop();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }else{await page.keyboard.down('KeyW');try{await stop();}finally{await page.keyboard.up('KeyW');}}
   await room.and(page.locator('[data-seed-stand="1"]')).waitFor();
   await act(room.locator('[data-island-service="1"]').filter({visible:true}));
   await act(room.locator('[data-seed-crop=cabbage]'));await act(room.locator('[data-seed-quantity="3"]'));
   const before=await save(),hit=s=>act(room.locator(s));
   await hit('[data-seed-quote]');await hit('[data-seed-cancel]');
   assert.equal((await save()).coins,before.coins);
   if(q.lang==='ja'){
    await page.evaluate(k=>{
     const set=Storage.prototype.setItem;window.restoreSeedShop=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.retailRevision===1)throw new DOMException('QA','QuotaExceededError');return set.call(this,key,value);};
    },key);
    await hit('[data-seed-quote]');await hit('[data-seed-confirm]');
    await room.locator('[data-seed-result=save-failed]').waitFor();
    assert.deepEqual((await save()).inventory,before.inventory);assert.equal((await save()).coins,before.coins);
    await page.evaluate(()=>window.restoreSeedShop());
   }
   await hit('[data-seed-quote]');await hit('[data-seed-confirm]');await room.locator('[data-seed-result=bought]').waitFor();
   const after=await save();assert.equal(after.inventory.cabbageSeed,before.inventory.cabbageSeed+3);
   assert.equal(after.coins,before.coins-30);assert.equal(after.energy,before.energy);
   await act(room.locator('[data-island-service-close]'));
   await room.locator('[data-civic-room=seedShop]').scrollIntoViewIfNeeded();await shot('nursery-interior-ja');
   if(q.lang==='ja'){
    await page.evaluate(()=>{window.trackSeedTheme=true;});
    await hit('[data-seed-music]');await page.waitForFunction(()=>window.seedSongs.some(c=>c.state==='running'));
   }
   if(prepared){
    await page.clock.setFixedTime(Date.parse('2026-12-05T18:00:00+09:00'));
    await room.locator('[data-seed-closed]').waitFor();await staff(false);
    assert.equal(await room.locator('[data-seed-music]').isDisabled(),true);
    if(q.lang==='ja')await page.waitForFunction(()=>window.seedSongs.length===1&&window.seedSongs[0].state==='closed');
    const closed=await save();
    for(const k of ['coins','energy','inventory','retailRevision','position'])assert.deepEqual(closed[k],after[k]);
    await shot('nursery-closed');
    await page.clock.setFixedTime(time);
    await room.locator('[data-seed-closed]').waitFor({state:'hidden'});await staff(true);
   }
   await act(page.locator('.island-sheet[data-island-interior=seedShop]').getByRole('button',{name:/^(外へ出る|Go outside|そとへ でる)$/}));await door.waitFor();
   if(q.lang==='ja')await page.waitForFunction(()=>window.seedSongs.length===1&&window.seedSongs[0].state==='closed');
   await resume(true);await door.waitFor();await act(door);await checkCivicView(room,'seedShop',hero,wear);
   assert.deepEqual((await save()).position,{x:value.pick.x,z:value.pick.z+1});
   assert.equal((await save()).inventory.cabbageSeed,after.inventory.cabbageSeed);assert.equal((await save()).coins,after.coins);
   if(legacy)assert.deepEqual((await save()).districtLayout,after.districtLayout);
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,process.env.CIVIC_FALLBACK==='1'?'2D':'WebGL',legacy?'legacy overlay, keep all venues and paths, walk, purchase and reload':'select lot, walk in, move to shelf, cancel, seasonal purchase and reload');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
