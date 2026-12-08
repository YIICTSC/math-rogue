import {checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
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
  if(process.env.LUNCH_ROOM_CASE&&spec.lang!==process.env.LUNCH_ROOM_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  await disableCivicWebgl(context);
  const page=await context.newPage(),errors=[],hero='magic-minato',wear='petal';
  await routeCivicHero(page,hero);
  page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const start=await page.evaluate(async({key,time,hero,wear,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),l=await import('/src/mini-games/gakuro-island/islandLunchActions.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real',avatar:hero},time);
    const today=l.lunchMenu(s);s.inventory[today.menu.tray]=today.menu.guests+1;s.inventory[today.menu.extra]=today.menu.guests+1;
    const w=e.getIslandForState(s),p=e.islandFacilityDoor(w,'facility-lunch');
    s.position={x:p.x,z:p.z};s.coins=40;s.energy=17;
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};
    s.salonStyle={version:1,revision:1,look:{shape:'bow',tone:'mint'}};
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {position:s.position,menu:today.menu,day:today.day,reward:today.reward};
   },{key,time,hero,wear,low:spec.lang!=='ja'});
   const gallery=page.locator('[data-island-lunch]');
   const enterGallery=async()=>{
    await act(page.locator('[data-island-facility-entry=facility-lunch]'));await gallery.waitFor();
   };
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));

   };
   const cell=(x,z)=>page.locator('[data-lunch-pos="'+x+','+z+'"]');
   async function center(x,z){
    await cell(x,z).waitFor();
   }
   async function move(x,z,dx,dz,key){
    if(spec.lang==='ja'){
     await page.keyboard.down(key);try{await center(x,z);}finally{await page.keyboard.up(key);}
    }else{
     const stick=gallery.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
     const box=await stick.boundingBox(),sx=box.x+box.width/2,sy=box.y+box.height/2,cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+dx*26,y:sy+dz*26,id:1}]});
     try{await center(x,z);}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    }
   }
   const review=gallery.locator('[data-lunch-review]'),confirm=gallery.locator('[data-lunch-confirm]');
   await open();await enterGallery();
   await checkCivicView(gallery,'lunch',hero,wear);
   const avatar=gallery.locator('[data-room-look=satchel][data-room-hair=bow-mint]');
   const view=gallery.locator('[data-store-webgl], [data-store-renderer=webgl] .island-store-webgl');
   const fallback=process.env.CIVIC_FALLBACK==='1';
   if(!fallback)await avatar.waitFor();
   const beforeView=fallback?null:await view.getAttribute('data-room-display');
   const sheet=await page.locator('[data-island-interior=lunch]').boundingBox();
   assert(sheet&&sheet.width>=spec.width-2&&sheet.height>=spec.height-2);
   await act(gallery.locator('[data-island-service-interact]'));assert(await review.isDisabled());await act(gallery.locator('[data-island-service-close]'));
   await move(3,2,0,-1,'KeyW');
   const seasonalCard=gallery.locator('[data-civic-season=lunch]');
   await seasonalCard.waitFor();
   assert.equal(await seasonalCard.getAttribute('data-civic-season-name'),'winter');
   const seasonalStart=await payload();
   const seasonalSummary=seasonalCard.locator('summary');
   await act(seasonalSummary);
   await act(seasonalCard.locator('[data-civic-answer="0"]'));
   await seasonalCard.locator('[data-civic-answer-result=retry]').waitFor();
   await act(seasonalCard.locator('[data-civic-answer="1"]'));
   await seasonalCard.locator('[data-civic-answer-result=correct]').waitFor();
   const seasonalEnd=await payload();
   for(const key of ['coins','energy','inventory','cafe','lunchReceipt','position']) assert.deepEqual(seasonalEnd[key],seasonalStart[key],key);
   if(spec.lang==='ja'&&!fallback&&process.env.CIVIC_DINING_CAPTURE==='1')await civicScreenshot(context,page,output,'lunch-season-ja');
   await act(seasonalSummary);
   await act(gallery.locator('[data-island-service-interact]'));assert(!await review.isDisabled());
   await act(review);await act(gallery.locator('[data-lunch-cancel]'));
   assert.equal((await payload()).lunchReceipt,undefined);
   await act(review);
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreLunchQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.lunchReceipt)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(confirm);await gallery.getByRole('status').filter({hasText:'料理もコインもそのままです'}).waitFor();
    assert.equal((await payload()).inventory[start.menu.tray],start.menu.guests+1);
    assert.equal((await payload()).inventory[start.menu.extra],start.menu.guests+1);
    await page.evaluate(()=>window.restoreLunchQA());
   }
   await act(confirm);await gallery.locator('[data-lunch-served]').waitFor();
   const saved=await payload();
   assert.equal(saved.inventory[start.menu.tray],1);assert.equal(saved.inventory[start.menu.extra],1);
   assert.equal(saved.energy,17);assert.equal(saved.coins,40+start.reward);assert.deepEqual(saved.position,start.position);
   await act(gallery.locator('[data-island-service-close]'));
   if(!fallback){
    await page.waitForFunction(({beforeView,kind})=>{
     const value=document.querySelector('[data-civic-room='+kind+'] .island-store-webgl')?.getAttribute('data-room-display');
     return value&&Number(value)===Number(beforeView)+2;
    },{beforeView,kind:'lunch'});
    await civicScreenshot(context,page,output,'lunch-served-'+spec.lang);
   }
   if(spec.lang==='ja'&&!fallback){
    const theme=gallery.locator('[data-dining-theme=lunch]');
    await act(theme);assert.equal(await theme.getAttribute('aria-pressed'),'true');
    await act(theme);assert.equal(await theme.getAttribute('aria-pressed'),'false');
   }
   if(process.env.DINING_SMOKE==='1'){
   await act(gallery.locator('[data-lunch-leave]'));await page.locator('[data-island-facility-entry=facility-lunch]').waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS lunch 3D '+spec.lang+': protagonist and accessories, physical counter, save failure/retry (JA), plate state, currency and exit');
    continue;
   }
   await open();await enterGallery();await act(gallery.locator('[data-island-service-interact]'));await gallery.locator('[data-lunch-served]').waitFor();assert.equal((await payload()).coins,saved.coins);
   await page.clock.setFixedTime(time+86400000);await open();await enterGallery();await act(gallery.locator('[data-island-service-interact]'));assert.equal(await gallery.locator('[data-lunch-served]').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS lunch room '+spec.lang+' '+spec.width+'×'+spec.height+': real counter approach, review and cancel, exact two-dish portions, reward, one saved daily service.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
