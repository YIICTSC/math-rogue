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
  if(process.env.COASTAL_RECIPE_CASE&&spec.lang!==process.env.COASTAL_RECIPE_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const start=await page.evaluate(async({key,time,lang})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real'},time);
    const w=e.getIslandForState(s),hall=w.entities.find(p=>p.id==='hall'),p=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
    s.position={x:p.x,z:p.z};s.coins=40;s.energy=17;
    Object.assign(s.inventory,{manilaClam:1,kelpStock:1,misoPaste:1,strawberry:1,sweetRiceFlour:1,redBeanPaste:1});
    s.seaDonations.manilaClam=true;s.seaLog.manilaClam=4;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',lang==='ja'?'normal':'low');
    return s.position;
   },{key,time,lang:spec.lang});
   const open=async(reload=true)=>{
    if(reload)await page.reload({waitUntil:'domcontentloaded',timeout:90000});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));

   };
   const labels={ja:{kitchen:'料理台を開く',clam:'アサリ'},en:{kitchen:'Open cooking station',clam:'clam'},hi:{kitchen:'りょうりだいを ひらく',clam:'アサリ'}}[spec.lang];
   await open();await act(page.getByRole('button',{name:spec.work,exact:true}));await act(page.getByRole('button',{name:labels.kitchen,exact:true}));
   await page.locator('[data-island-recipes-total="250"]').waitFor();
   const search=page.locator('[data-island-kitchen-search]');
   await act(page.locator('[data-kitchen-group=sea]'));await search.fill(labels.clam);
   assert.equal(await page.locator('[data-farm-cook]').count(),2);
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreCoastalQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.recipeJournal?.made.includes('clamMiso'))throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(page.locator('[data-farm-cook=clamMiso]'));
    await page.locator('.island-kitchen-notice').filter({hasText:'作業は反映していません'}).waitFor();
    assert.equal((await payload()).recipeJournal,undefined);assert.equal((await payload()).inventory.manilaClam,1);assert.equal((await payload()).energy,17);
    await page.evaluate(()=>window.restoreCoastalQA());
   }
   await act(page.locator('[data-farm-cook=clamMiso]'));assert.equal((await payload()).inventory.clamMiso,1);
   const soup=await payload();assert.equal(soup.inventory.manilaClam,0);assert.equal(soup.seaDonations.manilaClam,true);assert.equal(soup.seaLog.manilaClam,4);
   await act(page.locator('[data-kitchen-new-only]'));assert.equal(await page.locator('[data-farm-cook]').count(),1);
   await act(page.locator('[data-kitchen-new-only]'));
   await search.fill('');await act(page.locator('[data-kitchen-group=season]'));
   assert.equal(await page.locator('[data-farm-cook]').count(),9);
   await act(page.locator('[data-farm-cook=strawberryDaifuku]'));
   await act(page.locator('[data-island-cookbook] summary'));assert.equal(await page.locator('[data-cookbook-made]').getAttribute('data-cookbook-made'),'2');
   await page.locator('[data-island-cookbook]').scrollIntoViewIfNeeded();
   const result=await payload();
   assert.equal(result.inventory.strawberryDaifuku,1);assert.equal(result.energy,15);
   assert.equal(result.inventory.sweetRiceFlour,0);assert.equal(result.coins,40);assert.deepEqual(result.position,start);
   await open();assert.equal((await payload()).inventory.clamMiso,1);assert.equal((await payload()).inventory.strawberryDaifuku,1);
   assert.deepEqual((await payload()).recipeJournal.made,['clamMiso','strawberryDaifuku']);
   await act(page.getByRole('button',{name:spec.work,exact:true}));
   await act(page.getByRole('button',{name:labels.kitchen,exact:true}));
   await act(page.locator('[data-island-cookbook] summary'));
   assert.equal(await page.locator('[data-cookbook-made]').getAttribute('data-cookbook-made'),'2');
   assert.deepEqual(errors,[]);
   console.log('PASS 250 recipes '+spec.lang+' '+spec.width+'×'+spec.height+': searchable cookbook, actual clam broth and seasonal rice cake, inventory conservation and reload.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
