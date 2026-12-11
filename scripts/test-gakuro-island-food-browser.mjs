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
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',kitchen:'料理台を開く',panel:'料理台',
   cooked:'料理ができました！',failed:'保存できなかったため作業は反映していません。'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',kitchen:'Open cooking station',panel:'Cooking station',
   cooked:'Your dish is ready!',failed:'No ingredients, crops or energy were used'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',kitchen:'りょうりだいを ひらく',panel:'りょうりだい',
   cooked:'りょうりが できたよ！',failed:'ざいりょうも エネルギーも そのままだよ。'},
 ];
 async function run(spec,kind){
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  const page=await context.newPage(),errors=[],requested=[];
  page.setDefaultTimeout(40000);page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().includes('/models/gakuro-island/cooking/'))requested.push(r.url().split('/').at(-1));});
  const tap=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const b=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const fixtureTime=new Date(2026,11,5,12,0).valueOf();
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   if(kind==='farm')await page.clock.setFixedTime(fixtureTime);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const setup=await page.evaluate(async({key,low,kind,fixtureTime})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.createIsland({seed:'ribbon-river',name:'こもれび島',playerName:'旅人',mode:'real'},kind==='farm'?fixtureTime:Date.now());
    const world=e.getIslandForState(state),hall=world.entities.find(p=>p.id==='hall');
    const p=kind==='farm'?e.islandFarmSoil(world)[0]:world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
    if(!p)throw Error('No playable fixture approach');
    state.position={x:p.x,z:p.z};state.energy=12;state.coins=45;
    Object.assign(state.inventory,kind==='farm'?{potatoSeed:1,wateringCan:1}:{eggplant:3,tomato:3,carrot:2});
    localStorage.setItem(key,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {plot:p.id??null};
   },{key,kind,fixtureTime,low:spec.lang!=='ja'});
   const reload=async()=>{
    await page.reload();
    await tap(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await tap(picker.getByRole('button',{name:spec.math,exact:true}));
    await tap(picker.getByRole('button',{name:spec.unit}).first());
    await tap(picker.getByRole('button',{name:spec.start}));await tap(b(spec.resume));
    await page.locator('[data-island-phase=field]').waitFor();
   };
   await reload();
   if(kind==='farm'){
    const plot=page.locator('[data-island-farm-panel]');
    const tend=()=>tap(b('畑をみる'));
    await tend();assert.equal(await plot.getAttribute('data-farm-stage'),'empty');
    await tap(plot.locator('[data-farm-sow=potato]'));assert.equal(await plot.getAttribute('data-farm-stage'),'planted');
    assert.equal((await save()).inventory.potatoSeed,0);
    await tap(plot.locator('[data-farm-water]'));await page.locator('[data-farm-stage=sprout]').waitFor();
    assert(await plot.locator('[data-farm-water]').isDisabled());
    assert.equal((await save()).farmPlants[setup.plot].waterings,1);
    await page.clock.setFixedTime(fixtureTime+86_400_000);
    await reload();await tend();assert.equal(await plot.getAttribute('data-farm-stage'),'sprout');
    await tap(plot.locator('[data-farm-water]'));assert.equal(await plot.getAttribute('data-farm-stage'),'ripe');
    await page.screenshot({path:join(output,'farm-potato-ripe.png')});
    await tap(plot.locator('[data-farm-harvest]'));assert.equal(await plot.getAttribute('data-farm-stage'),'empty');
    const s=await save();assert.equal(s.inventory.potato,1);assert.equal(s.energy,8);assert.equal(s.coins,45);
    assert.equal(s.farmPlants[setup.plot],undefined);await reload();
    assert.equal((await save()).inventory.potato,1);
   }else{
    const kitchen=page.getByRole('dialog',{name:spec.panel,exact:true});
    const enter=async()=>{await tap(b(spec.work));await tap(b(spec.kitchen));await kitchen.waitFor();};
    const energy=()=>page.locator('[data-island-energy]').getAttribute('data-island-energy').then(Number);
    const cook=kitchen.locator('[data-farm-cook=eggplantTomatoBake]'),view=kitchen.locator('[data-kitchen-preview=eggplantTomatoBake]');
    const rec=kitchen.locator('.island-kitchen-recipes li').filter({has:page.locator('[data-farm-cook=eggplantTomatoBake]')});
    await enter();
    assert.equal(await kitchen.locator('[data-farm-cook]').count(),27);assert.deepEqual(requested,[]);
    const batch=kitchen.locator('[data-kitchen-batch="3"]');assert((await batch.boundingBox()).height>=44);await tap(batch);
    await tap(kitchen.locator('[data-kitchen-group=hot]'));
    assert.equal(await rec.locator('[data-kitchen-ingredient]').count(),2);
    assert.match(await rec.locator('[data-kitchen-ingredient=tomato]').textContent(),/× 3/);
    await tap(kitchen.locator('[data-kitchen-ready]'));assert.equal(await cook.count(),1);
    await tap(view);
    const preview=kitchen.locator('[data-kitchen-dish=eggplantTomatoBake]');
    await preview.scrollIntoViewIfNeeded();await page.locator('[data-kitchen-dish=eggplantTomatoBake][data-kitchen-visual='+(spec.lang==='ja'?'ready':'low')+']').waitFor();
    assert.deepEqual(requested,spec.lang==='ja'?['island-kitchen-station.glb']:[]);
    await page.screenshot({path:join(output,'kitchen-expanded-'+spec.lang+'.png')});
    await page.evaluate(key=>{
     const s=Storage.prototype.setItem;
     window.undoFoodQA=()=>{Storage.prototype.setItem=s;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.inventory.eggplantTomatoBake)throw new DOMException('QA','QuotaExceededError');return s.call(this,k,v);};
    },key);
    await tap(cook);await kitchen.getByRole('status').filter({hasText:spec.failed}).waitFor();
    let s=await save();assert.equal(await energy(),12);assert.equal(s.inventory.tomato,3);assert.equal(s.inventory.eggplant,3);assert.equal(s.inventory.eggplantTomatoBake,0);
    await page.evaluate(()=>window.undoFoodQA());await tap(cook);
    await kitchen.getByRole('status').filter({hasText:spec.cooked}).waitFor();
    s=await save();assert.equal(await energy(),9);assert.equal(s.energy,9);assert.equal(s.inventory.tomato,0);assert.equal(s.inventory.eggplant,0);
    assert.equal(s.inventory.eggplantTomatoBake,3);assert.equal(s.inventory.carrot,2);assert.equal(s.coins,45);assert.equal(await cook.count(),0);
    await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-kitchen-ready'));
    await reload();await enter();assert.equal((await save()).inventory.eggplantTomatoBake,3);assert(await cook.isDisabled());
   }
   assert.deepEqual(errors,[]);console.log('PASS '+kind+' '+spec.lang+' '+spec.width+'×'+spec.height+': real launcher and atomic saved gameplay.');
  }finally{await context.close();}
 }
 for(const spec of langs)if(!process.env.FOOD_CASE||process.env.FOOD_CASE===spec.lang)await run(spec,'kitchen');
 if(!process.env.FOOD_CASE||process.env.FOOD_CASE==='farm')await run(langs[0],'farm');
}finally{await browser?.close();await vite?.close();}
