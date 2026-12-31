import {activateIslandNearby} from './fixtures/island-current-entry.mjs';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';
import {routeCivicHero,civicScreenshot,checkCivicView,disableCivicWebgl,armCivicStop} from './fixtures/island-civic-room-proof.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-orchard-to-table-'));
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
 const specs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',kitchen:'料理台を開く',recipe:'リンゴのコンポート'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',kitchen:'Open cooking station',recipe:'Apple compote'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',kitchen:'りょうりだいを ひらく',recipe:'リンゴの コンポート'},
 ];

 for(const spec of specs){
  if(process.env.ORCHARD_TABLE_CASE&&spec.lang!==process.env.ORCHARD_TABLE_CASE)continue;
  const touch=spec.lang!=='ja',context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:touch});
  try{
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[],time=new Date(2026,11,5,11).valueOf(),hero='magic-minato',dish='appleCompote';
   page.setDefaultTimeout(50000);page.on('pageerror',e=>errors.push(e.message));
   await routeCivicHero(page,hero);await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(async({key,time,hero,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real',avatar:hero},time-4*86400000);
    const w=e.getIslandForState(s),hall=w.entities.find(p=>p.id==='hall'),p={x:hall.x,z:hall.z+1};
    if(!e.canWalk(w,p))throw Error('Physical workshop door is blocked');
    s.clockMinutes=Math.floor(time/60000);s.position={x:p.x,z:p.z};s.coins=44;s.energy=19;
    s.wardrobe={version:1,revision:1,owned:['petal'],wear:'petal'};
    s.orchard={version:1,maxDay:4,trees:{4:{fruit:'apple',planted:1,watered:2,lastWater:2,harvested:0}}};
    s.homeFurnishings=[{item:'diningTable',x:2,z:5,rotation:0}];
    const raw=e.writeIslandSave(s),loaded=e.readIslandSave(raw);
    if(!loaded||loaded.inventory.apple||loaded.inventory.appleCompote||loaded.homeFurnishings[0]?.meal||loaded.facilityConstruction||e.getConditions(loaded).day!==5)throw Error('Invalid v1 pre-harvest fixture');
    localStorage.setItem(key,raw);localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {home:h.homeEntrance(loaded),coins:s.coins,energy:s.energy};
   },{key,time,hero,low:touch});
   const act=loc=>touch?loc.tap():loc.click(),b=(name)=>page.getByRole('button',{name,exact:typeof name==='string'});
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   async function resume(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));await act(b(spec.resume));
    await page.locator('[data-island-phase=field]').waitFor();
   }
   async function walkForward(room,attribute,x,z,dx=0,dz=-1){
    const stick=room.locator('.island-stick');
    if(touch)await stick.scrollIntoViewIfNeeded();
    const key=dx>0?'KeyD':dx<0?'KeyA':dz>0?'KeyS':'KeyW',stop=await armCivicStop(page,{attr:attribute,x,z,dx,dz,key,tolerance:.21,axisTolerance:.35,touch});
    if(touch){
     const box=await stick.boundingBox(),x=box.x+box.width/2+6,y=box.y+box.height/2-5,c=await context.newCDPSession(page);
     try{
      await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
      await room.locator('[data-island-stick][data-active=true]').waitFor();
      await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+27*dx,y:y+27*dz,id:1}]});
      await stop();
     }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    }else{await page.keyboard.down(key);try{await stop();}finally{await page.keyboard.up(key);}}
   }
   const shot=(name)=>civicScreenshot(context,page,output,name+'-'+spec.lang);
   console.log('START',spec.lang);
   await resume();
   await activateIslandNearby(page,page.locator('[data-island-door-entry=hall]'),act);
   const work=page.locator('[data-island-interior=workshop]');
   await act(work.locator('[data-island-service=life]').filter({visible:true}));
   await act(work.locator('[data-island-open-orchard]'));
   const orchard=page.locator('[data-island-orchard]'),tree=orchard.locator('[data-orchard-site="4"]');
   await checkCivicView(orchard,'orchard',hero,'petal');
   const sheet=page.locator('[data-island-interior=orchard]');
   const bounds=await sheet.boundingBox();
   assert(bounds&&bounds.width>=spec.width-2&&bounds.height>=spec.height-2,'Orchard fills the screen');
   await orchard.locator('[data-island-stick-floating=true]').waitFor();
   if(touch)await orchard.locator('[data-island-room-avatar='+hero+']').waitFor();
   await tree.and(orchard.locator('[data-stage=ripe]')).waitFor();
   assert.equal(await orchard.locator('[data-orchard-harvest]').count(),0);
   await walkForward(orchard,'data-orchard-pose',3,5);
   if(!touch){
    const display=orchard.locator('[data-room-orchard="empty,empty,empty,empty,ripe,empty"]');
    await display.waitFor();
   }
   if(process.env.ORCHARD_GUIDE_PROOF==='1'){
    const before=await save(),pose='data-orchard-pose';
    await walkForward(orchard,pose,4,5,1,0);
    await walkForward(orchard,pose,4,3);
    await walkForward(orchard,pose,5.18,3,1,0);
    const season=orchard.locator('[data-orchard-guide=winter]'),theme=season.locator('[data-orchard-music]');
    const staff=orchard.locator(touch?'[data-orchard-keeper-map]':'[data-room-keeper=present]');
    await staff.waitFor();await act(season.locator('summary'));
    await act(season.locator('[data-orchard-guide-answer="0"]'));
    await season.locator('[data-orchard-guide-result=retry]').waitFor();
    await act(season.locator('[data-orchard-guide-answer="1"]'));
    await season.locator('[data-orchard-guide-result=correct]').waitFor();
    const guide=await save();
    for(const key of ['orchard','coins','energy','inventory','position'])assert.deepEqual(guide[key],before[key],key);
    await shot('orchard-guide');
    await act(theme);assert.equal(await theme.getAttribute('aria-pressed'),'true');await act(theme);assert.equal(await theme.getAttribute('aria-pressed'),'false');
    await page.clock.setFixedTime(time+9*3_600_000);
    await season.waitFor({state:'detached'});await staff.waitFor({state:'detached'});
    assert(await orchard.locator('[data-orchard-buy=apple]').isEnabled(),'No new restriction on buying when the guide is away');
    await page.clock.setFixedTime(time);
    await staff.waitFor();await season.waitFor();
    assert.equal(await season.locator('[data-orchard-guide-result]').count(),0);
    await walkForward(orchard,pose,4,3,-1,0);
    await walkForward(orchard,pose,4,5,0,1);
    await walkForward(orchard,pose,3,5,-1,0);
    console.log('PASS seasonal guidance, staff hours, audio controls, identical save and nighttime nursery',spec.lang);
   }
   await shot('orchard-ripe');
   await act(orchard.locator('[data-orchard-harvest]'));
   await tree.and(orchard.locator('[data-stage=growing]')).waitFor();
   await orchard.locator('[data-island-reward=harvest]').waitFor();
   const harvested=await save();
   assert.equal(harvested.inventory.apple,3);assert.equal(harvested.inventory[dish],0);assert.equal(harvested.energy,fixture.energy);
   assert.equal(harvested.orchard.trees['4'].harvested,5);
   await act(orchard.locator('[data-orchard-leave]'));await act(work.getByRole('button',{name:spec.kitchen,exact:true}));
   const kitchen=page.locator('[data-island-interior=kitchen]');
   await kitchen.locator('[data-island-kitchen-search]').fill(spec.recipe);
   await act(kitchen.locator('[data-kitchen-batch="3"]'));await act(kitchen.locator('[data-farm-cook='+dish+']'));
   await kitchen.locator('[data-kitchen-preview='+dish+']').waitFor();
   const cooked=await save();
   assert.equal(cooked.inventory.apple,0);assert.equal(cooked.inventory[dish],3);assert.equal(cooked.energy,fixture.energy-3);
   assert.deepEqual(cooked.recipeJournal.made,[dish]);assert.deepEqual(cooked.orchard,harvested.orchard);
   await act(kitchen.locator(':scope > header > button').last());
   await kitchen.waitFor({state:'detached'});
   if(await work.isVisible()){
    if(await work.locator('[data-island-service-dialog][open]').count())await act(work.locator('[data-island-service-close]'));
    await act(work.locator(':scope > header > button').last());
   }
   await page.locator('.island-sheet-overlay').waitFor({state:'detached'});
   const home=page.locator('[data-home-mode]'),enter=page.locator('[data-island-enter-home]'),dining=home.locator('[data-home-dining]'),ctl=id=>dining.locator('[data-dining-'+id+']');
   if(!await enter.isVisible())await walkToIslandFacility(page,'home',{target:fixture.home,adjacent:true});
   async function sit(){
    await enter.waitFor();await act(enter);await home.locator('[data-island-home-renderer='+(touch?'grid':'webgl')+']').waitFor({state:touch?'attached':'visible'});
    if(touch)await home.locator('[data-island-home-map-character='+hero+']').waitFor();
    assert.equal(await dining.count(),0);
    await walkForward(home,'data-island-home-pose',3,5);await dining.waitFor();
   }
   const renderedHero=home.locator('[data-island-home-renderer=webgl][data-island-home-avatar='+hero+'][data-island-home-avatar-render=model] canvas');
   await sit();
   if(!touch)await renderedHero.waitFor();
   assert.equal(await ctl('choice').inputValue(),dish);
   await act(ctl('increase'));await act(ctl('increase'));assert.equal(await ctl('quantity').textContent(),'3');
   if(!touch){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreOrchardTable=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.homeFurnishings.some(f=>f.meal))throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(ctl('plate'));await home.getByRole('status').filter({hasText:/料理はそのまま/}).waitFor();
    const failed=await save();assert.deepEqual(failed.inventory,cooked.inventory);assert.deepEqual(failed.homeFurnishings,cooked.homeFurnishings);assert.equal(failed.energy,cooked.energy);
    await page.evaluate(()=>window.restoreOrchardTable());
   }
   await act(ctl('plate'));await home.locator('[data-home-dining-servings="3"]').waitFor();
   const plated=await save();assert.equal(plated.inventory[dish],0);assert.equal(plated.energy,cooked.energy);
   assert.deepEqual(plated.homeFurnishings[0].meal,{dish,servings:3});
   if(!touch)await renderedHero.waitFor();
   await dining.scrollIntoViewIfNeeded();await shot('orchard-compote-table');
   await act(ctl('eat'));await act(ctl('cancel'));assert.equal((await save()).homeFurnishings[0].meal.servings,3);
   await act(ctl('eat'));await act(ctl('confirm'));await home.locator('[data-home-dining-servings="2"]').waitFor();
   if(!touch)await renderedHero.waitFor();
   const eaten=await save();assert.equal(eaten.energy,cooked.energy+2);assert.equal(eaten.coins,fixture.coins);
   await act(page.locator('[data-island-interior=home] > header > button').last());
   await resume(true);await sit();await home.locator('[data-home-dining-servings="2"]').waitFor();
   await act(ctl('return'));await home.locator('[data-home-dining-servings="0"]').waitFor();
   const done=await save();assert.equal(done.inventory[dish],2);assert.equal(done.inventory.apple,0);assert.equal(done.homeFurnishings[0].meal,undefined);
   assert.equal(done.energy,eaten.energy);assert.equal(done.coins,fixture.coins);
   assert.deepEqual(done.orchard,harvested.orchard);assert.deepEqual(done.recipeJournal.made,[dish]);assert.deepEqual(errors,[]);
   console.log('PASS',spec.lang,spec.width,spec.height,'one v1 island: three apples harvested → three servings cooked and plated → cancel/eat → reload → two leftovers returned; costs and orchard recorded exactly');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
