import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-seasonal-farm-'));
await mkdir(output,{recursive:true});
const time=+new Date(2026,6,28,11);
const cases=[
 {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,farm:'Tend plot'},
 {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,farm:'畑をみる',webgl:true},
 {lang:'ja',width:390,height:844,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,farm:'畑をみる'},
 {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,farm:'はたけを みる'},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-seasonal-farm',configureServer(server){server.middlewares.use('/island-test',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--renderer-process-limit=2']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const spec of cases){
  if(process.env.FARM_CASE&&process.env.FARM_CASE!==spec.lang+'-'+spec.width)continue;

  const context=await browser.newContext({viewport:{width:spec.width,height:spec.height},hasTouch:!spec.webgl,locale:spec.lang==='en'?'en-US':'ja-JP'});
  try{
   if(!spec.webgl)await context.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...rest){return type.startsWith('webgl')?null:getContext.call(this,type,...rest);};
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(24000);
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const plot=await page.evaluate(async ({time,webgl})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const f=await import('/src/mini-games/gakuro-island/farm.ts');
    const state=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた'},time-2*86400000);
    state.clockMinutes=Math.floor(time/60000);
    const p=f.farmPlots(state)[0];
    state.position={x:p.x,z:p.z};state.energy=17;
    state.farmPlants[p.id]={crop:'tomisatoWatermelon',plantedDay:1,waterings:3,lastWaterDay:3};
    state.farmDay=3;state.farmWatered[p.id]=3;
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',webgl?'standard':'low');
    return p.id;
   },{time,webgl:spec.webgl});
   const tap=locator=>spec.webgl?locator.click():locator.tap();
   const enter=async()=>{
    await tap(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await tap(picker.getByRole('button',{name:spec.math,exact:true}));
    await tap(picker.getByRole('button',{name:spec.unit}).first());
    await tap(picker.getByRole('button',{name:spec.start}));
    await tap(page.getByRole('button',{name:spec.resume}));
    await tap(page.getByRole('button',{name:spec.farm,exact:true}));
   };
   await enter();
   const panel=page.locator('[data-island-farm-panel="'+plot+'"]');
   await panel.locator('[data-farm-season=summer]').waitFor();
   if(spec.webgl){
    await page.locator('[data-island-renderer=webgl]').waitFor();
    await page.locator('[data-island-renderer=webgl] canvas').waitFor();
    await page.screenshot({path:join(output,'island-seasonal-farm-webgl.png')});
   }
   await tap(panel.locator('[data-farm-harvest]'));
   await panel.getByRole('status').filter({hasText:/2個|2こ|two crops/}).waitFor();
   assert.equal(await panel.getAttribute('data-farm-stage'),'empty');
   const evidence=await page.evaluate(async()=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
    return [state?.inventory.tomisatoWatermelon,state?.energy];
   });
   assert.deepEqual(evidence,[2,16]);
   if(!spec.webgl&&spec.lang==='ja')await page.screenshot({path:join(output,'island-seasonal-farm-touch.png')});
   await page.reload({waitUntil:'domcontentloaded'});
   await enter();
   assert.equal(await panel.getAttribute('data-farm-stage'),'empty');
   assert.deepEqual(errors,[]);
   console.log('PASS',spec.lang,spec.width,spec.height,'summer crop preview, harvest 2, one energy, reload');
  }finally{await context.close();}
 }
 console.log(output);
}finally{await browser?.close();await vite?.close();}
