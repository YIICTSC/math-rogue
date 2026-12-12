import {armCivicStop,checkCivicView,civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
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
  const page=await context.newPage(),errors=[];
  await routeCivicHero(page,'magic-minato');
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const month={ja:11,en:5,hi:2}[spec.lang], season={ja:'winter',en:'summer',hi:'spring'}[spec.lang];
  const time=new Date(2026,month,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   if(process.env.CIVIC_FALLBACK==='1')await context.addInitScript(()=>{
    const g=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a);};
   });
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const start=await page.evaluate(async({key,time,lang,capture})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real',avatar:'magic-minato'},time);
    const w=e.getIslandForState(s),p=e.islandFacilityDoor(w,'facility-bakery');
    s.position={x:p.x,z:p.z};s.coins=40;s.energy=17;s.wardrobe={version:1,revision:1,owned:['petal'],wear:'petal'};s.inventory.proofedDough=1;s.inventory.sweetCorn=1;s.inventory.carrot=1;s.inventory.cabbage=1;s.inventory.strawberry=1;s.inventory.wheatFlour=1;s.inventory.islandMilk=2;s.inventory.apple=1;s.inventory.kinako=1;s.inventory.orange=1;s.inventory.chickenThigh=1;s.inventory.gingerSoyGlaze=1;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',capture?'normal':'low');
    return s.position;
   },{key,time,lang:spec.lang,capture:process.env.CIVIC_FALLBACK!=='1'});
   const bakery=page.locator('[data-island-bakery]');
   const openHall=async()=>{await act(page.locator('[data-island-facility-entry=facility-bakery]'));};
   const open=async()=>{
    await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));

   };
   const cell=(x,z)=>page.locator('[data-bakery-pos="'+x+','+z+'"]');
   async function move(x,z,dx,dz,key){
    const center=await armCivicStop(page,{attr:'data-bakery-pose',x,z,dx,dz,key,tolerance:.19,axisTolerance:.28,touch:spec.lang!=='ja'});
    if(spec.lang==='ja'){
     await page.keyboard.down(key);try{await center();}finally{await page.keyboard.up(key);}
    }else{
     const stick=bakery.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
     const box=await stick.boundingBox(),sx=box.x+box.width/2,sy=box.y+box.height/2,cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+dx*26,y:sy+dz*26,id:1}]});
     try{await center();}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    }
    await cell(x,z).waitFor();
   }
   await open();await openHall();await cell(3,5).waitFor();
   await checkCivicView(bakery,'bakery','magic-minato','petal');
   const stage=bakery.locator('[data-civic-room=bakery]');
   // Entering through the actual field earns day 1. Drain that independent
   // resident-progression write before taking the full showcase baseline.
   await page.waitForFunction(k=>{
    const entry=JSON.parse(localStorage.getItem(k))?.state?.residentProgression;
    return entry?.playedDays===1&&entry.lastPlayedDay===1;
   },key,{timeout:12000});
   const before=await payload();
   const dialog=bakery.locator('[data-island-service-dialog][open]');
   const service=id=>act(bakery.locator('[data-island-service='+id+']').filter({visible:true}));
   const close=()=>act(dialog.locator('[data-island-service-close]'));
   const card=()=>dialog.locator('[data-bakery-season='+season+']');
   const showDish={ja:'gardenOpenBread',en:'cornChewyBun',hi:'strawberryCreamBun'}[spec.lang];
   const retryDish={ja:'milkRoll',en:'tomatoFocaccia',hi:'potatoFlatbread'}[spec.lang];
   await service('season');await card().waitFor();
   assert.equal(await card().locator('[data-bakery-season-choice]').count(),0);
   await close();
   await move(3,2,0,-1,'KeyW');
   await service('season');
   await act(card().locator('[data-bakery-season-choice='+retryDish+']'));
   await card().locator('[data-bakery-season-result=retry]').waitFor();
   await act(card().locator('[data-bakery-season-choice='+showDish+']'));
   await card().locator('[data-bakery-season-result=match]').waitFor();
   await act(card().locator('[data-bakery-season-select]'));
   await civicScreenshot(context,page,output,'bakery-season-'+spec.lang);
   assert.deepEqual(await payload(),before,'Showcase preview or selecting a recipe must not save anything');
   await close();await bakery.and(page.locator('[data-bakery-showcase='+season+']')).waitFor();
   if(process.env.CIVIC_FALLBACK!=='1'){
    const room=stage.locator('[data-room-display]');
    assert(Number(await room.getAttribute('data-room-display'))>>4>0);
    await civicScreenshot(context,page,output,'bakery-sample-room-'+spec.lang);
   }
   await move(5,2,1,0,'KeyD');
   await service('oven');
   assert.equal(await dialog.locator('[data-bakery-dish]').inputValue(),showDish);
   assert.equal(await dialog.locator('[data-bakery-dish] option').count(),31);
   await act(dialog.locator('[data-bakery-bake]'));
   const baked=await payload();
   assert.equal(baked.inventory[showDish],1);
   assert.equal(baked.inventory.proofedDough,0);
   assert.equal(baked.energy,before.energy-1);
   assert.equal(baked.coins,before.coins);
   assert.deepEqual(baked.recipeJournal.made,[showDish]);
   assert.deepEqual(baked.position,start);
   await close();
   await page.clock.setFixedTime(time+12*3600000);
   await page.locator('[data-island-bakery][data-bakery-showcase]').waitFor({state:'detached'});
   await bakery.locator('[data-dining-theme=bakery]:disabled').waitFor();
   await service('season');
   assert.equal(await card().locator('[data-bakery-season-choice]').count(),0);
   await close();
   await page.clock.setFixedTime(time+86400000);
   await open();await openHall();await cell(3,5).waitFor();
   assert.equal(await bakery.getAttribute('data-bakery-showcase'),null);
   assert.equal((await payload()).inventory[showDish],1);
   assert.deepEqual(errors,[]);
   console.log('PASS '+spec.lang+' '+spec.width+'×'+spec.height+': real room, seasonal match, free showcase, selected oven recipe, actual bake, closing, save/reopen.');
  } finally {await context.close();}
 }
} finally {await browser?.close();await vite?.close();}
