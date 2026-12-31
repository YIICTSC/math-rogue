import {activateIslandNearby} from './fixtures/island-current-entry.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';

const out=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-construction-lesson-'));
await mkdir(out,{recursive:true});
const time=new Date(2026,11,5,11).valueOf();
const specs=[
 {lang:'ja',width:1200,height:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,map:'島の地図',hall:'工作台を開く'},
 {lang:'en',width:390,height:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,map:'Island map',hall:'Open workshop'},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(out,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-construction-tutorial',configureServer(s){
   s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test',
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});}
  }]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of specs){
  if(process.env.LESSON_CASE&&process.env.LESSON_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.width,height:q.height},hasTouch:q.touch});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded',timeout:60000});
   const data=await page.evaluate(async time=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const actions=await import('/src/mini-games/gakuro-island/islandFacilityConstructionActions.ts');
    const state=e.createIslandWithFacilityPlan({name:'こもれび島',playerName:'ひなた',mode:'real',seed:'ribbon-river',guidedConstruction:true},time);
    const world=e.getIslandForState(state),hall=world.entities.find(it=>it.id==='hall');
    const gathered=world.entities.filter(it=>it.item).slice(0,3);
    state.gathered=Object.fromEntries(gathered.map(it=>[it.id,1]));
    const resident=e.getResidents(state).find(r=>r.id==='mameta');
    const loc=world.tiles.find(p=>Math.abs(p.x-resident.x)+Math.abs(p.z-resident.z)<=1&&e.canWalk(world,p));
    state.position={x:loc.x,z:loc.z};
    const hallTile={x:hall.x,z:hall.z+1};
    if(!e.canWalk(world,hallTile))throw Error('Physical workshop door is blocked');
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    const accepted=actions.acceptConstructionTutorial(state,'mameta',1);
    const planner={...accepted,position:hallTile};
    const lot=actions.listConstructionParcels(planner,'facility-park').find(p=>actions.prepareFacilityConstruction(planner,actions.constructionChoice(planner,'facility-park',p.lot)).code==='built');
    return {hall:{x:hall.x,z:hall.z},hallTile:{x:hallTile.x,z:hallTile.z},lot:lot.lot,key:e.ISLAND_SAVE_KEY,coins:state.coins,energy:state.energy};
   },time);
   const act=l=>q.touch?l.tap():l.click();
   const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,data.key);
   async function restore(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded',timeout:60000});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));
    await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));
    await act(page.getByRole('button',{name:q.resume}));
    await page.locator('[data-island-phase=field]').waitFor();
   }
   async function map(){
    await act(page.getByRole('button',{name:q.map,exact:true}).first());
    await page.locator('[data-open-island-paths]').waitFor();
   }
   await restore();
   await map();
   await page.locator('[data-construction-lesson=offered]').waitFor();
   assert(await page.locator('[data-open-island-paths]').isDisabled());
   await page.keyboard.press('Escape');
   const resident=page.locator('[data-island-talk=mameta]');
   await resident.waitFor({state:'attached'});assert.equal(await resident.getAttribute('data-resident-building-request'),'true');
   await activateIslandNearby(page,resident,act);await act(page.locator('[data-resident-command=request]'));
   await page.locator('[data-construction-lesson=offered][data-construction-requester=mameta]').waitFor();
   await page.screenshot({path:join(out,'resident-request-'+q.lang+'.png')});
   await act(page.locator('[data-construction-lesson-accept]'));
   await page.locator('[data-construction-lesson=accepted]').waitFor();
   assert.deepEqual((await read()).constructionTutorial,{version:1,completed:0,accepted:true});
   await page.keyboard.press('Escape');
   await walkToIslandFacility(page,null,{target:data.hallTile});
   const workshop=page.locator('[data-island-door-entry=hall]');
   await workshop.waitFor({state:'attached'});assert.equal((await workshop.textContent()).trim(),q.hall);
   await activateIslandNearby(page,workshop,act);
   assert.equal(await page.locator('[data-island-position]').getAttribute('data-island-position'),data.hallTile.x+','+data.hallTile.z);
   const services=page.locator('[data-island-service=construction]');
   if(await services.count())await act(services);
   await act(page.locator('[data-open-island-construction]'));
   const planner=page.locator('[data-island-construction]');
   await planner.locator('[data-construction-lesson=accepted] ol').waitFor();
   await planner.locator("[data-construction-facility]").selectOption("facility-park");
   await planner.locator('[data-construction-plot]').selectOption(String(data.lot));
   await planner.locator('[data-construction-preview]').waitFor();
   await page.screenshot({path:join(out,'guided-site-'+q.lang+'.png')});
   await act(planner.locator('[data-construction-cancel]'));
   assert.deepEqual((await read()).constructionTutorial,{version:1,completed:0,accepted:true});
   await planner.locator('[data-construction-plot]').selectOption(String(data.lot));
   await page.evaluate(key=>{
    const set=Storage.prototype.setItem;
    window.restoreConstructionSave=()=>{Storage.prototype.setItem=set;};
    Storage.prototype.setItem=function(k,v){
     if(k===key&&JSON.parse(v).state.constructionTutorial?.completed===1)throw new DOMException('Test refusal','QuotaExceededError');
     return set.call(this,k,v);
    };
   },data.key);
   await act(planner.locator('[data-construction-confirm]'));
   await planner.locator('[data-construction-result=save-failed]').waitFor();
   assert.deepEqual((await read()).constructionTutorial,{version:1,completed:0,accepted:true});
   assert.deepEqual((await read()).facilityConstruction.lots,{});
   await page.evaluate(()=>window.restoreConstructionSave());
   await act(planner.locator('[data-construction-confirm]'));
   await planner.locator('[data-construction-result=built]').waitFor();
   const result=await read();
   assert.deepEqual(result.constructionTutorial,{version:1,completed:1});assert.equal(result.facilityConstruction.lots['facility-park'],data.lot);
   assert.equal(result.energy,data.energy);assert.equal(result.coins,data.coins);
   await restore(true);
   await map();
   assert(await page.locator('[data-open-island-paths]').isEnabled());
   assert(await page.locator('[data-open-island-bridges]').isDisabled());
   assert(await page.locator('[data-open-island-terrain-plan]').isDisabled());
   assert.deepEqual(errors,[]);
   console.log('PASS '+q.lang+': resident accepts, plans, cancels, save-refusal retry, path unlock, later construction still locked after reload');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
