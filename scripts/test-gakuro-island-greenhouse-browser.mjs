import {checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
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
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test',key='gakuro-island-save-v1';
 const langs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',fail:'保存できなかったため作業は反映していません。'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',fail:'No ingredients, crops or energy were used'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',fail:'ざいりょうも エネルギーも そのままだよ。'},
 ];
 for(const spec of langs){
  if(process.env.GREENHOUSE_CASE&&spec.lang!==process.env.GREENHOUSE_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  await disableCivicWebgl(context);
  const page=await context.newPage(),errors=[],hero='magic-minato',wear='petal';
  await routeCivicHero(page,hero);
  const fallback=process.env.CIVIC_FALLBACK==='1';
  page.setDefaultTimeout(46000);page.on('pageerror',e=>errors.push(e.message));
  const activate=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const testTime=new Date(2026,11,5,12).valueOf();
  const payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(testTime);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const setup=await page.evaluate(({key,low,testTime,hero,wear})=>import('/src/mini-games/gakuro-island/engine.ts').then(e=>{
    const s=e.createIsland({seed:'ribbon-river',name:'こもれび島',playerName:'旅人',mode:'real',avatar:hero},testTime),world=e.getIslandForState(s);
    const p=e.islandFacilityDoor(world,'facility-greenhouse');
    if(!p)throw Error('No workshop approach');
    const plot=e.islandFarmSoil(world)[0],day=e.getConditions(s).day;
    s.position={x:p.x,z:p.z};s.energy=12;s.coins=70;
    Object.assign(s.inventory,{potatoSeed:1,carrotSeed:1,wateringCan:1,wood:8,stone:7});
    s.farmDay=day;s.farmPlants[plot.id]={crop:'tomato',plantedDay:day,waterings:0,lastWaterDay:0};
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};
    s.salonStyle={version:1,revision:1,look:{shape:'bow',tone:'mint'}};
    localStorage.setItem(key,e.writeIslandSave(s));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {position:s.position,outdoor:s.farmPlants};
   }),{key,testTime,hero,wear,low:spec.lang!=='ja'&&process.env.GREENHOUSE_FORCE_GL!=='1'});
   const open=async()=>{
    await page.reload();
    await activate(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await activate(picker.getByRole('button',{name:spec.math,exact:true}));
    await activate(picker.getByRole('button',{name:spec.unit}).first());
    await activate(picker.getByRole('button',{name:spec.start}));
    await activate(page.getByRole('button',{name:spec.resume}));
    await activate(page.locator('[data-island-facility-entry=facility-greenhouse]'));
   };
   const greenhouse=page.locator('[data-island-greenhouse]'),request=page.locator('[data-greenhouse-request]'),confirm=page.locator('[data-greenhouse-confirm]');
   const cell=(value)=>page.locator('[data-greenhouse-cell="'+value+'"]').waitFor();
   const goSouthwest=async()=>{
    for(const direction of ['ArrowUp','ArrowUp','ArrowLeft'])await page.keyboard.press(direction);
    await cell('2,3');await page.keyboard.press('ArrowLeft');await cell('2,3');
    await activate(page.locator('[data-greenhouse-tend=south-west]'));
   };
   const cancel=page.locator('[data-greenhouse-cancel]');
   await open();await page.locator('[data-island-greenhouse=locked]').waitFor();
   await activate(request);await activate(cancel);
   assert.equal((await payload()).greenhouse,undefined);assert.equal((await payload()).coins,70);
   await activate(request);
   await page.evaluate(key=>{
    const set=Storage.prototype.setItem;
    window.restoreGreenhouseQA=()=>{Storage.prototype.setItem=set;};
    Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.greenhouse)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
   },key);
   await activate(confirm);await greenhouse.getByRole('status').filter({hasText:spec.fail}).waitFor();
   let s=await payload();assert.equal(s.greenhouse,undefined);assert.equal(s.energy,12);assert.equal(s.coins,70);assert.equal(s.inventory.wood,8);
   await page.evaluate(()=>window.restoreGreenhouseQA());await activate(confirm);
   await page.locator('[data-island-greenhouse=open]').waitFor();
   s=await payload();assert.equal(s.energy,11);assert.equal(s.coins,30);assert.equal(s.inventory.wood,2);assert.equal(s.inventory.stone,3);
   assert.deepEqual(s.position,setup.position);assert.deepEqual(s.farmPlants,setup.outdoor);
   await cell('3,5');assert.equal(await page.locator('[data-greenhouse-tend]').count(),0);
   const show3d=!fallback&&(spec.lang==='ja'||process.env.GREENHOUSE_FORCE_GL==='1');
   await page.locator('[data-greenhouse-renderer="'+(show3d?'webgl':'2d')+'"]').waitFor();
   if(show3d)await greenhouse.locator('[data-island-room-avatar-style=model][data-room-look=satchel][data-room-hair=bow-mint][data-room-wear=petal]').waitFor();
   if(spec.lang!=='ja'){
    const stick=greenhouse.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
    const box=await stick.boundingBox();assert(box);
    const x=box.x+box.width/2,y=box.y+box.height/2;
    const cdp=await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-25,id:1}]});
    await cell('3,4');
    assert.equal(await stick.getAttribute('data-active'),'true','The move came from the held touch');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(await stick.getAttribute('data-active'),'false','The actual touch end releases the floating stick');
    // The last motion tick can already be queued in React when Chromium
    // acknowledges touchEnd. Establish the painted stop position, then sample
    // every rendered frame (not just its endpoint) for any further movement.
    const positions=await greenhouse.evaluate(el=>new Promise(resolve=>{
     requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const samples=[el.dataset.greenhousePosition];
      const until=performance.now()+155;
      const step=()=>{samples.push(el.dataset.greenhousePosition);if(performance.now()<until)requestAnimationFrame(step);else resolve(samples);};
      requestAnimationFrame(step);
     }));
    }));
    assert(positions[0]&&positions.length>=2);
    assert.deepEqual([...new Set(positions)],[positions[0]],'No greenhouse movement after releasing the stick');
    await activate(greenhouse.locator('[data-greenhouse-leave]'));
    await activate(page.locator('[data-island-facility-entry=facility-greenhouse]'));await cell('3,5');
   }
   await goSouthwest();
   const farm=greenhouse.locator('[data-island-farm-panel=south-west]');
   await activate(farm.locator('[data-farm-sow=potato]'));
   await greenhouse.locator('[data-farm-stage=planted]').waitFor();
   await activate(farm.locator('[data-farm-water]'));
   await greenhouse.locator('[data-farm-stage=sprout]').waitFor();
   assert(await farm.locator('[data-farm-water]').isDisabled());
   s=await payload();assert.equal(s.greenhouse.plants['south-west'].waterings,1);
   assert.deepEqual(s.farmPlants,setup.outdoor);assert.equal(s.energy,9);assert.equal(s.inventory.potatoSeed,0);
   await activate(greenhouse.locator('[data-greenhouse-back-walk]'));await cell('2,3');
   const beforeObservation=await payload();
   for(const direction of ['ArrowRight','ArrowUp','ArrowUp'])await page.keyboard.press(direction);
   await cell('3,1');
   assert.equal(await greenhouse.locator('[data-greenhouse-guide-open]').getAttribute('data-greenhouse-guide-open'),'true');
   await greenhouse.locator('[data-greenhouse-keeper=present]').waitFor();
   const compareButton=greenhouse.locator('[data-greenhouse-observe]');
   await activate(compareButton);
   const notes=page.locator('[data-facility-inspection][open]');
   await notes.locator('[data-greenhouse-observation-results]').waitFor();
   await activate(notes.locator('[data-greenhouse-observe-bed=south-west]'));
   await notes.locator('[data-greenhouse-observation-stage=sprout]').waitFor();
   const theme=notes.locator('[data-dining-theme=greenhouse]');
   await activate(theme);
   await theme.and(page.locator('[aria-pressed=true]')).waitFor();
   await activate(theme);
   await theme.and(page.locator('[aria-pressed=false]')).waitFor();
   assert.equal(await notes.locator('[data-greenhouse-observation-stage]').count(),2);
   await page.keyboard.press('ArrowUp');await cell('3,1');
   if(show3d)await civicScreenshot(context,page,output,'greenhouse-observation-'+spec.lang);
   await activate(notes.locator('[data-island-service-close]'));
   await notes.waitFor({state:'hidden'});await cell('3,1');
   const afterObservation=await payload();
   assert.deepEqual(afterObservation.greenhouse,beforeObservation.greenhouse);
   assert.deepEqual(afterObservation.inventory,beforeObservation.inventory);
   assert.equal(afterObservation.energy,beforeObservation.energy);
   if(show3d)await civicScreenshot(context,page,output,'greenhouse-guide-'+spec.lang);
   await page.clock.setFixedTime(testTime+7*3_600_000);
   await greenhouse.locator('[data-greenhouse-guide-open=false]').waitFor();
   assert.equal(await compareButton.count(),0);
   await greenhouse.locator('[data-greenhouse-keeper=away]').waitFor();
   for(const direction of ['ArrowDown','ArrowDown','ArrowLeft'])await page.keyboard.press(direction);
   await cell('2,3');
   await activate(greenhouse.locator('[data-greenhouse-tend=south-west]'));
   await greenhouse.locator('[data-island-farm-panel=south-west][data-farm-stage=sprout]').waitFor();
   await activate(greenhouse.locator('[data-greenhouse-back-walk]'));await cell('2,3');
   await activate(greenhouse.locator('[data-greenhouse-leave]'));
   assert.equal(await page.locator('[data-island-phase=field]').getAttribute('data-island-position'),setup.position.x+','+setup.position.z);
   await page.clock.setFixedTime(testTime+86_400_000);
   await open();await cell('3,5');await goSouthwest();
   await activate(farm.locator('[data-farm-water]'));await greenhouse.locator('[data-farm-stage=ripe]').waitFor();
   if(show3d)await civicScreenshot(context,page,output,'greenhouse-ripe-'+spec.lang);
   await activate(farm.locator('[data-farm-harvest]'));await greenhouse.locator('[data-farm-stage=empty]').waitFor();
   s=await payload();assert.equal(s.energy,7);assert.equal(s.inventory.potato,1);assert.equal(s.greenhouse.plants['south-west'],undefined);
   assert.deepEqual(s.position,setup.position);assert.deepEqual(s.farmPlants,setup.outdoor);assert.deepEqual(errors,[]);
   console.log('PASS greenhouse '+spec.lang+' '+spec.width+'×'+spec.height+': real construction, rollback, physical indoor bed approach, watering day boundary, dedicated staffed observation, nighttime access and separate save.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
