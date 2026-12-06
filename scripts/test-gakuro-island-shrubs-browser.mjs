import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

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
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=2']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test',key='gakuro-island-save-v1';
 const langs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',fail:'料理もコインも変えていません'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',fail:'Meals and coins are unchanged'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',fail:'りょうりも コインも そのままです'},
 ];
 for(const spec of langs){
  if(process.env.FLOWER_CASE&&spec.lang!==process.env.FLOWER_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  await disableCivicWebgl(context);
  const page=await context.newPage(),errors=[];
  const hero=spec.lang==='en'?'high-school-warrior':'magic-minato',wear='petal';
  await routeCivicHero(page,hero);
  page.setDefaultTimeout(50000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const seed=await page.evaluate(async({key,time,hero,wear})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real',avatar:hero},time);
    const world=e.getIslandForState(s),hall=world.entities.find(p=>p.id==='hall');
    const p=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
    s.position={x:p.x,z:p.z};s.energy=17;s.coins=40;s.inventory.wateringCan=1;
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    localStorage.setItem(key,e.writeIslandSave(s));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',hero==='high-school-warrior'?'low':'standard');
    return s.position;
   },{key,time,hero,wear});
   const garden=page.locator('[data-flower-garden]');
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded',timeout:80000});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));
    await act(page.getByRole('button',{name:spec.work,exact:true}));
    await act(page.locator('[data-island-open-flower]'));
    await checkCivicView(garden,'garden',hero,wear);
   };
   const pick=garden.locator('select').nth(2);
   const stamp=garden.locator('[data-shrub-stamp=winter]');
   const observe=garden.locator('[data-shrub-observe]');
   await open();
   assert.equal(await stamp.getAttribute('data-earned'),'false');
   await pick.selectOption('camellia');
   await act(garden.locator('[data-shrub-plant]'));
   assert.equal((await payload()).flowerGarden.shrubs['7'].species,'camellia');
   assert.equal((await payload()).coins,28);
   assert(await observe.isDisabled());
   await act(garden.locator('[data-flower-water]'));
   assert.equal((await payload()).flowerGarden.shrubs['7'].firstWater,1);
   await page.clock.setFixedTime(time+2*86400000);
   await open();
   assert(!await observe.isDisabled());
   if(spec.lang==='ja'&&process.env.CIVIC_FALLBACK!=='1'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreShrubQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.flowerGarden?.stamps?.includes('winter'))throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(observe);
    await garden.getByRole('status').filter({hasText:'鉢もコインもそのままです'}).waitFor();
    assert.equal((await payload()).flowerGarden.stamps,undefined);
    await page.evaluate(()=>window.restoreShrubQA());
   }
   await act(observe);
   await stamp.and(garden.locator('[data-earned=true]')).waitFor();
   assert.deepEqual((await payload()).flowerGarden.stamps,['winter']);
   assert.equal((await payload()).coins,28);assert.equal((await payload()).energy,17);
   assert.deepEqual((await payload()).position,seed);
   await garden.locator('[data-civic-room=garden]').scrollIntoViewIfNeeded();
   await civicScreenshot(context,page,output,'island-shrubs-'+spec.lang+(process.env.CIVIC_FALLBACK?'--fallback':''));
   await open();
   assert.equal(await stamp.getAttribute('data-earned'),'true');
   assert(await observe.isDisabled());
   assert.deepEqual(errors,[]);
   console.log('PASS shrub',spec.lang,spec.width,spec.height,'plant, water, two days, observe, save guard and reload',output);
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
