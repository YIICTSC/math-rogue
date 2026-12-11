import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {armCivicStop,checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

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
  if(process.env.FLOWER_CASE&&spec.lang!==process.env.FLOWER_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  await disableCivicWebgl(context);
  const page=await context.newPage(),errors=[];
  const hero=spec.lang==='en'?'high-school-warrior':'magic-minato',wear='petal';
  await routeCivicHero(page,hero);
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const position=await page.evaluate(async({key,time,hero,wear})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real',avatar:hero},time),world=e.getIslandForState(s),hall=world.entities.find(p=>p.id==='hall');
    const p=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.position={x:p.x,z:p.z};s.energy=17;s.coins=40;s.inventory.wateringCan=1;
    // A legitimate two-day bloom fixture leaves the actual rare cross to the player.
    s.clockMinutes+=1440;
    const {day}=e.getConditions(s),parent={species:'cosmos',planted:day-1,firstWater:day-1,watered:day-1,parent:true};
    s.flowerGarden={version:1,maxDay:day-1,plants:{1:{...parent,color:'orange'},7:{...parent,color:'pink'}},discovered:['cosmos:red','cosmos:white','cosmos:yellow']};
    localStorage.setItem(key,e.writeIslandSave(s));
    if(hero==='high-school-warrior')localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return s.position;
   },{key,time,hero,wear});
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
    await act(page.locator('[data-island-open-flower]'));
    await checkCivicView(garden,'garden',hero,wear);
   };
   const cell=(x,z)=>page.locator('[data-flower-pos="'+x+','+z+'"]');
   async function step(x,z,dx,dz,key){
    const touch=spec.lang!=='ja';
    const center=await armCivicStop(page,{attr:'data-flower-point',x,z,dx,dz,key,tolerance:.23,touch});
    if(!touch){
     await page.keyboard.down(key);try{await center();}finally{await page.keyboard.up(key);}
    }else{
     const stick=garden.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
     const box=await stick.boundingBox(),sx=box.x+box.width/2,sy=box.y+box.height/2,cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+dx*26,y:sy+dz*26,id:1}]});
     try{await center();}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    }
    await cell(x,z).waitFor();
   }
   const pot=i=>garden.locator('[data-flower-pot="'+i+'"]');
   const cross=garden.locator('[data-flower-cross=violet]');
   // Open on the day after the saved parents' first watering.
   await page.clock.setFixedTime(time+86400000);await open();
   await cell(3,6).waitFor();await act(water);assert(await water.isDisabled());
   await step(2,6,-1,0,'KeyA');await step(2,3,0,-1,'KeyW');await act(pot(4));
   await cross.waitFor();assert(await cross.isDisabled());
   await step(2,1,0,-1,'KeyW');await act(pot(1));await act(water);
   await step(2,3,0,1,'KeyS');await act(pot(4));assert(!await cross.isDisabled());
   await act(cross);await act(garden.locator('[data-flower-cancel]'));assert(!(await payload()).flowerGarden.plants['4']);
   await act(cross);
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreFlowerQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.flowerGarden?.plants['4'])throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(garden.locator('[data-flower-confirm]'));
    await garden.getByRole('status').filter({hasText:'鉢もコインもそのままです'}).waitFor();
    assert(!(await payload()).flowerGarden.plants['4']);assert.equal((await payload()).coins,40);
    await page.evaluate(()=>window.restoreFlowerQA());
   }
   await act(garden.locator('[data-flower-confirm]'));assert.equal((await payload()).flowerGarden.plants['4'].color,'violet');
   await act(water);
   await page.clock.setFixedTime(time+2*86400000);await open();
   await pot(4).filter({hasText:spec.lang==='ja'?'開花':spec.lang==='en'?'Bloom':'さいた'}).waitFor();
   assert.equal((await payload()).energy,17);assert.deepEqual((await payload()).position,position);assert.equal((await payload()).coins,40);
   await act(garden.locator('.flower-journal summary'));assert.equal(await garden.locator('.flower-journal [data-flower-known=true]').count(),6);
   await garden.locator('[data-civic-room=garden]').scrollIntoViewIfNeeded();
   if(spec.lang==='ja'){
    await step(2,6,-1,0,'KeyA');await step(2,3,0,-1,'KeyW');await act(pot(4));
    await garden.locator('[data-civic-room=garden]').scrollIntoViewIfNeeded();
   }
   await civicScreenshot(context,page,output,'flower-bloom-'+spec.lang+(process.env.CIVIC_FALLBACK?'--fallback':''));
   await act(garden.locator('[data-flower-leave]'));
   await page.locator('[data-island-open-flower]').waitFor();
   assert.equal((await payload()).wardrobe.wear,wear);
   assert.deepEqual(errors,[]);
   console.log('PASS flower garden '+spec.lang+' '+spec.width+'×'+spec.height+': real keyboard/touch approach, two parents watered, rare hybrid review/cancel/save, bloom after reload.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
