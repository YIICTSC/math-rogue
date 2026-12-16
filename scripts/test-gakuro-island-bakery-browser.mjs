import {armCivicStop,checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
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
  if(process.env.BAKERY_CASE&&spec.lang!==process.env.BAKERY_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  await disableCivicWebgl(context);
  const page=await context.newPage(),errors=[],hero='magic-minato',wear='petal';
  await routeCivicHero(page,hero);
  const fallback=process.env.CIVIC_FALLBACK==='1';
  page.setDefaultTimeout(46000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const start=await page.evaluate(async({key,time,lang,hero,wear})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real',avatar:hero},time);
    const w=e.getIslandForState(s),p=e.islandFacilityDoor(w,'facility-bakery');
    s.position={x:p.x,z:p.z};s.coins=40;s.energy=17;s.inventory.wheatFlour=1;s.inventory.islandMilk=2;s.inventory.apple=1;
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};
    s.salonStyle={version:1,revision:1,look:{shape:'bow',tone:'mint'}};
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',lang==='ja'?'normal':'low');
    return s.position;
   },{key,time,lang:spec.lang,hero,wear});
   const bakery=page.locator('[data-island-bakery]');
   const openHall=async()=>{await act(page.locator('[data-island-facility-entry=facility-bakery]'));};
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));

   };
   const cell=(x,z)=>page.locator('[data-bakery-pos="'+x+','+z+'"]');
   async function move(x,z,dx,dz,key){
    const touch=spec.lang!=='ja';
    const stop=await armCivicStop(page,{attr:'data-bakery-pose',x,z,dx,dz,key,tolerance:.18,axisTolerance:.29,touch,timeout:22000});
    try{
     if(!touch){await page.keyboard.down(key);try{await stop();}finally{await page.keyboard.up(key);}}
     else{
      const stick=bakery.locator('[data-island-stick]');
      const box=await stick.boundingBox(),sx=box.x+box.width/2+7,sy=box.y+box.height/2-7,cdp=await context.newCDPSession(page);
      try{
       await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]});
       await page.waitForFunction(({sx,sy})=>{
        const p=document.querySelector('[data-island-bakery] [data-island-stick][data-active=true]')?.getBoundingClientRect();
        return p&&Math.abs(p.x+p.width/2-sx)<3&&Math.abs(p.y+p.height/2-sy)<3;
       },{sx,sy},{timeout:5800});
       await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+dx*29,y:sy+dz*29,id:1}]});
       await stop();
      }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
     }
    }catch(error){throw Error('Could not steer to '+[x,z]+' from '+await bakery.getAttribute('data-bakery-pose'),{cause:error});}
    await cell(x,z).waitFor();
   }
   const dough=status=>bakery.locator('[data-bakery-dough="'+status+'"]').waitFor();
   await open();await openHall();await cell(3,5).waitFor();
   await checkCivicView(bakery,'bakery',hero,wear);
   if(!fallback)await bakery.locator('[data-room-look=satchel][data-room-hair=bow-mint]').waitFor();
   const display=progress=>fallback?Promise.resolve():bakery.locator('[data-room-display="'+progress+'"]').waitFor();
   await display(1);
   assert.equal(await bakery.locator('[data-bakery-mix]').count(),0);
   await move(1,5,-1,0,'KeyA');await move(1,2,0,-1,'KeyW');
   await act(bakery.locator('[data-bakery-buy=wheatFlour]'));assert.equal((await payload()).inventory.wheatFlour,2);assert.equal((await payload()).coins,32);
   await move(3,2,1,0,'KeyD');const mix=bakery.locator('[data-bakery-mix]');
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreBakeryQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.bakery?.startedAt!==undefined)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(mix);await bakery.getByRole('status').filter({hasText:'材料も生地もそのままです'}).waitFor();
    assert.equal((await payload()).inventory.wheatFlour,2);await dough('empty');await page.evaluate(()=>window.restoreBakeryQA());
   }
   await act(mix);await dough('rising');await display(3);assert(await bakery.locator('[data-bakery-collect]').isDisabled());
   assert.equal((await payload()).inventory.wheatFlour,0);assert.equal((await payload()).energy,17);
   await page.clock.setFixedTime(time+12*60000);await open();await openHall();await dough('ready');await display(5);
   await move(3,2,0,-1,'KeyW');await act(bakery.locator('[data-bakery-collect]'));assert.equal((await payload()).inventory.proofedDough,3);
   await dough('empty');await move(5,2,1,0,'KeyD');
   const dish=spec.lang==='ja'?'appleHandPie':'milkRoll';
   if(spec.lang==='ja')await bakery.locator('[data-bakery-dish]').selectOption(dish);
   await act(bakery.locator('[data-bakery-bake]'));
   await bakery.locator('[data-bakery-finished="'+dish+'"]').waitFor();
   const saved=await payload();
   assert.equal(saved.inventory[dish],1);assert.equal(saved.inventory.proofedDough,2);assert.equal(saved.energy,16);assert.equal(saved.coins,32);
   assert.deepEqual(saved.recipeJournal?.made,[dish]);
   assert.equal(await bakery.locator("[data-bakery-made-count]").getAttribute("data-bakery-made-count"),"1");
   assert.deepEqual(saved.position,start);
   await display(9);
   if(!fallback){
    await bakery.locator('[data-kitchen-visual]:not([data-kitchen-visual=loading])').waitFor();
    await civicScreenshot(context,page,output,'bakery-baked-'+spec.lang);
    if(spec.lang==='ja'){
     const theme=bakery.locator('[data-dining-theme=bakery]');
     await act(theme);assert.equal(await theme.getAttribute('aria-pressed'),'true');
     await act(theme);assert.equal(await theme.getAttribute('aria-pressed'),'false');
    }
   }
   assert.deepEqual(errors,[]);
   console.log('PASS bakehouse '+spec.lang+' '+spec.width+'×'+spec.height+': actual station movement, supplies, saved dough, timed reload, oven, and real ingredient/energy costs.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
