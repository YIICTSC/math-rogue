import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
const wave13=process.env.FLOWER_WAVE==='13';
const wave12=process.env.FLOWER_WAVE==='12';
const wave9=process.env.FLOWER_WAVE==='9';
const wave8=process.env.FLOWER_WAVE==='8',wave7=process.env.FLOWER_WAVE==='7',nextWave=process.env.FLOWER_WAVE==='6';
const lifecycle=wave9||wave12||wave13;
const seedSet=wave13?['blackBamboo','sensitivePlant','lunaria','beehiveGinger','staghornFern','fuchsia','fanFlower']:wave12?['edelweiss','jadeVine','batFlower','lithops','balloonFlower','stapelia','hareTailGrass']:wave9?['nasturtium','snakeHeadFritillary','sweetPea','bottlebrush','pineappleLily','spiderFlower','yarrow']:wave8?['callaLily','kangarooPaw','capeSundew','globeAmaranth','saffronCrocus','cockscomb','cyclamen']:wave7?['spiderLily','mothOrchid','globeThistle','passionflower','morningGlory','kingProtea','waterHyacinth']:nextWave?['snowdrop','columbine','foxglove','dahlia','birdOfParadise','redHotPoker','bleedingHeart']:
 ['sunflower','lily','lavender','poppy','iris','daisy','bellflower'];
const seedColors=wave13?['yellow','red','white','yellow','white','red','white']:wave12?['white','yellow','red','yellow','white','red','white']:wave9?['yellow','red','red','red','white','white','white']:wave8?['white','yellow','white','red','white','red','red']:wave7?['red','white','white','white','red','red','white']:nextWave?['white','red','red','white','yellow','red','red']:
 ['yellow','white','red','red','white','white','white'];
const primary=wave13?'pricklyPear':wave12?'pitcherPlant':wave9?'nightCereus':wave8?'venusFlytrap':wave7?'wisteria':nextWave?'anthurium':'lotus',growth=wave13?4:wave12?3:wave9||wave8||wave7?4:nextWave?2:3;
let vite,browser;

try{
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test',key='gakuro-island-save-v1';
 const langs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',fail:'料理もコインも変えていません'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',fail:'Meals and coins are unchanged'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',fail:'りょうりも コインも そのままです'},
 ];
 for(const spec of langs.slice(0,2)){
  if(process.env.FLOWER_CASE&&spec.lang!==process.env.FLOWER_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  await disableCivicWebgl(context);
  const page=await context.newPage(),errors=[];
  const hero='magic-minato',wear='petal';
  await routeCivicHero(page,hero);
  page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const position=await page.evaluate(async({key,time,hero,wear,seedSet,seedColors})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    let s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real',avatar:hero},time-4*86400000),world=e.getIslandForState(s),hall=world.entities.find(p=>p.id==='hall');
    const p=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.position={x:p.x,z:p.z};s.energy=17;s.coins=40;s.inventory.wateringCan=1;
    const actions=await import('/src/mini-games/gakuro-island/flowerGardenActions.ts');
    const data=await import('/src/mini-games/gakuro-island/flowerGardenData.ts');
    const {day}=e.getConditions(s);
    s.coins=120;
    for(const [site,id] of seedSet.entries()){
     const pot=data.FLOWER_POTS[site],position={x:pot.x,z:pot.z+1};
     for(const a of [{kind:'plant',species:id,color:seedColors[site]},{kind:'water'}]){
      const r=actions.workFlowerGarden(s,position,{...a,day,site});
      if(r.code!=='done')throw Error('Invalid fixture: '+id+' '+r.code);
      s=r.state;
     }
    }
    localStorage.setItem(key,e.writeIslandSave(s));
    if(hero==='high-school-warrior')localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return s.position;
   },{key,time,hero,wear,seedSet,seedColors});
   const garden=page.locator('[data-flower-garden]'),water=garden.locator('[data-flower-water]');
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));
    await act(page.getByRole('button',{name:spec.work,exact:true}));
    const life=page.locator('[data-island-service=life]').filter({visible:true});
    await life.or(page.locator('[data-island-open-flower]')).first().waitFor();
    if(await life.count())await act(life);
    const flowerButton=page.locator('[data-island-open-flower]');
    if(spec.lang==='ja')await flowerButton.press('Enter');else await act(flowerButton);
    await checkCivicView(garden,'garden',hero,wear);
   };
   const pot=i=>garden.locator('[data-flower-pot="'+i+'"]');
   const bloom=spec.lang==='ja'?'開花':'Bloom';
   const room=garden.locator('[data-civic-room=garden]');
   await open();
   const select=garden.getByLabel(spec.lang==='ja'?'花の種類':'Flower species',{exact:true});
   assert.equal(await select.locator('option').count(),63);
   const newIds=[...seedSet,primary];
   const catalogIds=wave13?[...newIds,'alpineGentian','purpleOxalis','jadeTree','inchPlant']:newIds;
   if(lifecycle){
    const offered=await select.locator('option').evaluateAll(options=>options.map(o=>[o.value,o.label,o.disabled]));
    for(const id of catalogIds)assert(offered.some(([value,label,disabled])=>value===id&&label.length>2&&!disabled),id+' is a purchasable, localized option');
   }
   await select.selectOption(primary);
   assert.equal(await garden.locator('[data-flower-growth-days]').getAttribute('data-flower-growth-days'),String(growth));
   const before=await payload();
   await act(garden.locator('[data-flower-plant]'));
   assert.equal((await payload()).flowerGarden.plants['7'].species,primary);
   assert.equal((await payload()).coins,before.coins-9);
   await act(water);
   if(lifecycle){
    const watered=(await payload()).flowerGarden.plants['7'];
    assert(watered.firstWater>0&&watered.watered===watered.firstWater,'real watering control saved');
   }
   await page.clock.setFixedTime(time+(growth-1)*86400000);await open();
   assert(!(await pot(7).innerText()).includes(bloom));
   if(lifecycle)assert.equal(await garden.locator('[data-flower-harvest]').count(),0,'premature harvest is not available');
   await page.clock.setFixedTime(time+Math.max(growth,3)*86400000);await open();
   for(let site=0;site<8;site++)await pot(site).filter({hasText:bloom}).waitFor();
   await act(garden.locator('.flower-journal summary'));
   assert.equal(await garden.locator('.flower-journal [data-flower-known=true]').count(),8);
   if(process.env.CIVIC_FALLBACK==='1'){
    const actual=await room.locator('[data-flower-silhouette]').evaluateAll(els=>els.map(e=>e.dataset.flowerSilhouette));
    assert.equal(new Set(actual).size,8);
    if(lifecycle)assert.deepEqual(new Set(actual),new Set(newIds),'all eight real fallback silhouettes correspond to the new species');
   }
   if(wave12||wave13){
    const geometry=await page.evaluate(async(ids)=>{
     const {originalBloom,BLOOM_PIECE_LIMIT}=await import('/src/mini-games/gakuro-island/islandFlowerBuds.ts');
     return {budget:BLOOM_PIECE_LIMIT,models:ids.map(id=>originalBloom(id)?.map(({ink,...shape})=>shape)??[])};
    },catalogIds);
    assert.equal(geometry.budget,24);
    assert(geometry.models.every(model=>model.length>=16&&model.length<=geometry.budget),'all selected wave game-native models load within the existing budget');
    assert.equal(new Set(geometry.models.map(model=>JSON.stringify(model))).size,catalogIds.length);
   }
   const after=await payload();
   assert.equal(after.coins,before.coins-9);assert.equal(after.energy,before.energy);assert.deepEqual(after.position,position);
   await room.scrollIntoViewIfNeeded();
   await civicScreenshot(context,page,output,(wave13?'flowers-wave13-':wave12?'flowers-wave12-':wave9?'flowers-wave9-':wave8?'flowers-wave8-':wave7?'flowers-wave7-':nextWave?'flowers-wave6-':'original-flowers-')+spec.lang+(process.env.CIVIC_FALLBACK?'--fallback':''));
   if(lifecycle){
    const harvest=garden.locator('button[data-flower-harvest]');
    await harvest.waitFor();
    const harvestedColor=after.flowerGarden.plants['7'].color;
    await act(harvest);await harvest.waitFor({state:'detached'});
    const picked=await payload();
    assert.equal(picked.inventory.flower,after.inventory.flower+1,'real harvest added exactly one to the bag');
    assert.equal(picked.flowerGarden.plants['7'],undefined);
    assert(picked.flowerGarden.discovered.includes(primary+':'+harvestedColor));
    assert.equal(picked.energy,before.energy);assert.equal(picked.coins,before.coins-9);
    await open();
    await pot(7).filter({hasText:spec.lang==='ja'?'空き':'Empty'}).waitFor();
    assert.equal(await harvest.count(),0,'cannot repeat a harvested flower after restart');
    const restored=await payload();
    assert.equal(restored.inventory.flower,after.inventory.flower+1);
    assert.equal(restored.flowerGarden.plants['7'],undefined);
    assert(restored.flowerGarden.discovered.includes(primary+':'+harvestedColor));
    for(let site=0;site<seedSet.length;site++){
     assert.equal(restored.flowerGarden.plants[String(site)].species,seedSet[site]);
    }
    assert.deepEqual(restored.position,position);
    console.log('PASS Wave'+(wave13?'13':wave12?'12':'9')+' harvest after reload:',spec.lang, 'bag +1, pot empty, save retains journal, other seven specimens intact');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS original flowers',spec.lang,spec.width,spec.height,'63 seed choices, charged and saved '+primary+', delayed bloom, eight visible plants and journal',process.env.CIVIC_FALLBACK?'map':'WebGL');
  }catch(e){
   await civicScreenshot(context,page,output,'failed-'+spec.lang).catch(()=>{});
   console.error('PAGE',errors,await page.locator('body').innerText().catch(()=>''));throw e;
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
