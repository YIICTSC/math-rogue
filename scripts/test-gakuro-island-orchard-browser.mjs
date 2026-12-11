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
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',fail:'料理もコインも変えていません'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',fail:'Meals and coins are unchanged'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',fail:'りょうりも コインも そのままです'},
 ];
 for(const spec of langs){
  if(process.env.ORCHARD_CASE&&spec.lang!==process.env.ORCHARD_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const position=await page.evaluate(async({key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real'},time),world=e.getIslandForState(s),hall=world.entities.find(p=>p.id==='hall');
    const p=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
    s.position={x:p.x,z:p.z};s.energy=17;s.coins=40;
    s.inventory.wateringCan=1;s.inventory.appleSapling=1;
    localStorage.setItem(key,e.writeIslandSave(s));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return s.position;
   },{key,time});
   const grove=page.locator('[data-island-orchard]'),plant=grove.locator('[data-orchard-plant]'),water=grove.locator('[data-orchard-water]');
   const harvest=grove.locator('[data-orchard-harvest]');
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));
    await act(page.getByRole('button',{name:spec.work,exact:true}));
    await act(page.locator('[data-island-open-orchard]'));
   };
   const cell=(x,z)=>page.locator('[data-orchard-position="'+x+','+z+'"]');
   async function walk(){
    await cell(3,6).waitFor();assert.equal(await plant.count(),0);
    if(spec.lang==='ja'){
     await page.keyboard.down('KeyW');await cell(3,5).waitFor();await page.waitForTimeout(240);
     assert.equal(await grove.getAttribute('data-orchard-position'),'3,5');await page.keyboard.up('KeyW');
    }else{
     const stick=grove.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
     const box=await stick.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2,cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-26,id:1}]});
     await cell(3,5).waitFor();
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
    }
   }
   await open();await walk();await act(plant);
   await grove.locator('[data-orchard-site="4"][data-stage=sapling]').waitFor();
   assert.equal((await payload()).inventory.appleSapling,0);
   await act(water);assert(await water.isDisabled());
   assert.equal((await payload()).orchard.trees['4'].watered,1);
   await act(grove.locator('[data-orchard-leave]'));await page.locator('[data-island-open-orchard]').waitFor();
   const jump=async(days)=>{await page.clock.setFixedTime(time+days*86400000);await open();await walk();};
   await jump(1);await act(water);await grove.locator('[data-orchard-site="4"][data-stage=growing]').waitFor();
   await jump(2);await harvest.waitFor();
   await grove.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'orchard-ripe-'+spec.lang+'.png')});
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreOrchardQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.inventory.apple>0)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(harvest);await grove.getByRole('status').filter({hasText:'果樹園も持ち物もそのままです'}).waitFor();
    assert.equal((await payload()).inventory.apple,0);
    await page.evaluate(()=>window.restoreOrchardQA());
   }
   await act(harvest);await grove.locator('[data-orchard-site="4"][data-stage=growing]').waitFor();
   const result=await payload();
   assert.equal(result.inventory.apple,3);assert.equal(result.energy,17);assert.equal(result.coins,40);assert.deepEqual(result.position,position);
   await jump(3);assert.equal(await harvest.count(),0);assert.equal((await payload()).inventory.apple,3);
   await jump(4);await harvest.waitFor();
   await act(harvest);assert.equal((await payload()).inventory.apple,6);
   if(spec.lang==='ja'){
    async function step(key,x,z,settle=110){
     await page.keyboard.down(key);await cell(x,z).waitFor();await page.waitForTimeout(settle);await page.keyboard.up(key);
    }
    await step('KeyS',3,6,150);await step('KeyD',6,6,135);await step('KeyW',6,4,150);
    const buy=grove.locator('[data-orchard-buy=pear]'),propagate=grove.locator('[data-orchard-propagate=apple]');
    await act(buy);assert.equal((await payload()).inventory.pearSapling,1);assert.equal((await payload()).coins,10);
    await act(propagate);assert.equal((await payload()).inventory.appleSapling,1);assert.equal((await payload()).inventory.apple,4);
    await act(grove.locator('[data-orchard-leave]'));
    await act(page.getByRole('button',{name:'料理台を開く',exact:true}));
    const dish=page.locator('[data-farm-cook=appleCompote]');
    await act(dish);const cooked=await payload();
    assert.equal(cooked.inventory.appleCompote,1);assert.equal(cooked.inventory.apple,3);
    await page.locator('[data-kitchen-preview=appleCompote]').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'orchard-recipe-ja.png')});
   }
   assert.deepEqual(errors,[]);
   console.log('PASS orchard '+spec.lang+' '+spec.width+'×'+spec.height+': launch, real movement, plant, water across two days, harvest, save/reload, regrowth.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
