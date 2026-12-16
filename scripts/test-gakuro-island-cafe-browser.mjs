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
  if(process.env.CAFE_CASE&&spec.lang!==process.env.CAFE_CASE)continue;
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
   const seeds=await page.evaluate(async({key,time,hero,wear,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),c=await import('/src/mini-games/gakuro-island/islandCafeActions.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real',avatar:hero},time),world=e.getIslandForState(s);
    const p=e.islandFacilityDoor(world,'facility-cafe');
    s.position={x:p.x,z:p.z};s.energy=17;s.coins=40;
    const orders=c.cafeMenu(s).orders;for(const order of orders)s.inventory[order.dish]=4;
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};
    s.salonStyle={version:1,revision:1,look:{shape:'bow',tone:'mint'}};
    localStorage.setItem(key,e.writeIslandSave(s));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {orders,position:s.position};
   },{key,time,hero,wear,low:spec.lang!=='ja'});
   const cafe=page.locator('[data-island-cafe]'),at=cafe.locator('[data-cafe-order="1"]'),confirm=cafe.locator('[data-cafe-confirm]');
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));
    await act(page.locator('[data-island-facility-entry=facility-cafe]'));
   };
   async function walk(){
    await page.locator('[data-cafe-position="3,5"]').waitFor();
    if(spec.lang==='ja'){
     await page.keyboard.down('KeyW');await page.locator('[data-cafe-position="3,2"]').waitFor();
     // Advancing farther bumps into the fixed counter, never through it.
     await page.waitForTimeout(350);assert.equal(await cafe.getAttribute('data-cafe-position'),'3,2');await page.keyboard.up('KeyW');
    }else{
     const stick=cafe.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
     const box=await stick.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2,cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-26,id:1}]});
     await page.locator('[data-cafe-position="3,2"]').waitFor();
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
    }
   }
   await open();
   await checkCivicView(cafe,'cafe',hero,wear);
   const avatar=cafe.locator('[data-room-look=satchel][data-room-hair=bow-mint]');
   const view=cafe.locator('[data-store-webgl], [data-store-renderer=webgl] .island-store-webgl');
   const fallback=process.env.CIVIC_FALLBACK==='1';
   if(!fallback)await avatar.waitFor();
   const beforeView=fallback?null:await view.getAttribute('data-room-display');
   const sheet=await page.locator('[data-island-interior=cafe]').boundingBox();
   assert(sheet&&sheet.width>=spec.width-2&&sheet.height>=spec.height-2);
   await act(cafe.locator('[data-island-service-interact]'));assert(await at.isDisabled());await act(cafe.locator('[data-island-service-close]'));
   await walk();
   const seasonalCard=cafe.locator('[data-civic-season=cafe]');
   await seasonalCard.waitFor();
   assert.equal(await seasonalCard.getAttribute('data-civic-season-name'),'winter');
   const seasonalStart=await payload();
   const seasonalSummary=seasonalCard.locator('summary');
   await act(seasonalSummary);
   await act(seasonalCard.locator('[data-civic-answer="0"]'));
   await seasonalCard.locator('[data-civic-answer-result=retry]').waitFor();
   await act(seasonalCard.locator('[data-civic-answer="2"]'));
   await seasonalCard.locator('[data-civic-answer-result=correct]').waitFor();
   const seasonalEnd=await payload();
   for(const key of ['coins','energy','inventory','cafe','lunchReceipt','position']) assert.deepEqual(seasonalEnd[key],seasonalStart[key],key);
   if(spec.lang==='ja'&&!fallback&&process.env.CIVIC_DINING_CAPTURE==='1')await civicScreenshot(context,page,output,'cafe-season-ja');
   await act(seasonalSummary);
   await act(cafe.locator('[data-island-service-interact]'));assert(!await at.isDisabled());
   await act(at);await act(cafe.locator('[data-cafe-cancel]'));assert.equal((await payload()).coins,40);
   await act(at);
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreCafeQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.cafe)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(confirm);await cafe.getByRole('status').filter({hasText:spec.fail}).waitFor();
    assert.equal((await payload()).cafe,undefined);assert.equal((await payload()).coins,40);
    await page.evaluate(()=>window.restoreCafeQA());
   }
   await act(confirm);await cafe.locator('[data-cafe-complete=true]').waitFor();
   const result=await payload(),order=seeds.orders[1];
   assert.equal(result.coins,40+order.coins);assert.equal(result.inventory[order.dish],2);
   assert.equal(result.cafe.receipts.length,1);assert.equal(result.energy,17);assert.deepEqual(result.position,seeds.position);
   await act(cafe.locator('[data-island-service-close]'));
   if(!fallback){
    await page.waitForFunction(({beforeView,kind})=>{
     const value=document.querySelector('[data-civic-room='+kind+'] .island-store-webgl')?.getAttribute('data-room-display');
     return value&&Number(value)===Number(beforeView)+2;
    },{beforeView,kind:'cafe'});
    await civicScreenshot(context,page,output,'cafe-served-'+spec.lang);
   }
   if(spec.lang==='ja'&&!fallback){
    const theme=cafe.locator('[data-dining-theme=cafe]');
    await act(theme);assert.equal(await theme.getAttribute('aria-pressed'),'true');
    await act(theme);assert.equal(await theme.getAttribute('aria-pressed'),'false');
   }
   if(process.env.DINING_SMOKE==='1'){
   await act(cafe.locator('[data-cafe-leave]'));await page.locator('[data-island-facility-entry=facility-cafe]').waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS cafe 3D '+spec.lang+': protagonist and accessories, physical counter, save failure/retry (JA), plate state, currency and exit');
    continue;
   }
   await act(cafe.locator('[data-cafe-leave]'));await page.locator('[data-island-facility-entry=facility-cafe]').waitFor();
   await open();await act(cafe.locator('[data-island-service-interact]'));await cafe.locator('[data-cafe-complete=true]').waitFor();
   assert.equal((await payload()).coins,result.coins);assert.equal(await at.count(),0);
   await page.clock.setFixedTime(time+8*60*60*1000);await open();
   await page.locator('[data-island-cafe=closed]').waitFor();assert.equal(await seasonalCard.count(),0);assert(await cafe.locator('[data-dining-theme=cafe]').isDisabled());await act(cafe.locator('[data-island-service-interact]'));assert(await cafe.locator('[data-cafe-order="0"]').isDisabled());
   await page.clock.setFixedTime(time+24*60*60*1000);await open();
   await page.locator('[data-island-cafe=open]').waitFor();await act(cafe.locator('[data-island-service-interact]'));assert.equal(await cafe.locator('[data-cafe-complete=true]').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS café '+spec.lang+' '+spec.width+'×'+spec.height+': real launcher and counter approach, review/cancel, exact two-plate serving, balance, saved once-per-day receipt, closed hours, daily menu change.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
