import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-cookbook-chapters-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-cookbook-chapters',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const byLang={
  ja:{work:'工作台を開く',kitchen:'料理台を開く',inventory:'アイランドノート',close:'閉じる',watermelon:'富里',notice:'作業は反映していません'},
  en:{work:'Open workshop',kitchen:'Open cooking station',inventory:'Island notebook',close:'Close',watermelon:'Tomisato',notice:'Your action was not applied'},
  hi:{work:'こうさくだいを ひらく',kitchen:'りょうりだいを ひらく',inventory:'アイランドノート',close:'とじる',watermelon:'とみさと',notice:'さぎょうが ほぞんできませんでした'},
 };
 for(const q of spec){
  if(process.env.CHAPTER_CASE&&process.env.CHAPTER_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  let page;const errors=[];
  try{
   page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
   const labels=byLang[q.lang],act=loc=>q.touch?loc.tap():loc.click(),dish='watermelonPearIce';
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const start=await page.evaluate(async({key,time,low})=>{
    const g=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=g.createIsland({mode:'real',name:'こもれび島',playerName:'ユウ',seed:'ribbon-river'},time),w=g.getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
    const p=w.tiles.find(p=>g.canWalk(w,p)&&Math.abs(hall.x-p.x)+Math.abs(hall.z-p.z)===1);
    s.coins=71;s.energy=15;s.position={x:p.x,z:p.z};
    Object.assign(s.inventory,{tomisatoWatermelon:4,pear:4,orange:4,sweetCorn:4,firmTofu:4,freshGinger:4,milkRoll:1,tofuClearBroth:1,apple:1});
    localStorage.setItem(key,g.writeIslandSave(s));
    if(low)localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return {coins:s.coins,energy:s.energy,pos:s.position};
   },{key,time,low:q.touch});
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   async function open(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());await act(picker.getByRole('button',{name:q.start}));
    await act(page.getByRole('button',{name:q.resume}));
   }
   async function kitchen(){
    await act(page.getByRole('button',{name:labels.work,exact:true}));
    await act(page.getByRole('button',{name:labels.kitchen,exact:true}));
    await page.locator('[data-island-recipes-total="250"]').waitFor();
   }
   await open();await kitchen();
   const dialog=page.locator('.island-kitchen-sheet'),rows=dialog.locator('[data-farm-cook]'),search=dialog.locator('[data-island-kitchen-search]');
   await act(dialog.locator('[data-kitchen-chapter=picnic]'));assert.equal(await rows.count(),8);
   await act(dialog.locator('[data-kitchen-chapter=shore]'));assert.equal(await rows.count(),8);
   await act(dialog.locator('[data-kitchen-chapter=garden]'));assert.equal(await rows.count(),9);
   await act(dialog.locator('[data-kitchen-chapter=warm]'));assert.equal(await rows.count(),9);
   await act(dialog.locator('[data-kitchen-chapter=sweets]'));assert.equal(await rows.count(),9);
   await search.fill(labels.watermelon);assert.equal(await rows.count(),1);
   const cook=dialog.locator('[data-farm-cook='+dish+']');
   await act(dialog.locator('[data-kitchen-batch="5"]'));assert.equal(await cook.isDisabled(),true);
   await act(dialog.locator('[data-kitchen-batch="3"]'));assert.equal(await cook.isEnabled(),true);
   if(q.lang==='ja'){
    await page.evaluate(k=>{const set=Storage.prototype.setItem;window.restoreQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.recipeJournal?.made.includes('watermelonPearIce'))throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};
    },key);
    await act(cook);await dialog.locator('.island-kitchen-notice').filter({hasText:labels.notice}).waitFor();
    assert.equal((await save()).energy,15);assert.equal((await save()).inventory.tomisatoWatermelon,4);
    await page.evaluate(()=>window.restoreQA());
   }
   await act(cook);
   const stage=dialog.locator('[data-kitchen-dish='+dish+'][data-kitchen-visual='+(q.touch?'low':'ready')+']');
   await stage.waitFor();
   let booked=await save();assert.deepEqual(booked.recipeJournal.made,[dish]);assert.equal(booked.inventory[dish],3);
   for(const item of ['tomisatoWatermelon','pear','orange'])assert.equal(booked.inventory[item],1);
   assert.equal(booked.energy,12);assert.equal(booked.coins,71);assert.deepEqual(booked.position,start.pos);
   if(q.lang==='ja'&&process.env.CHAPTER_SCREENSHOT){
    await dialog.locator('[data-island-recipes-total="250"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({path:join(output,'cookbook-chapters-ja.png'),timeout:4500,animations:'disabled'}).catch(e=>console.warn('Screenshot compositor did not finish.',e.message));
   }
   await act(dialog.locator('[data-island-cookbook] summary'));
   await dialog.locator('[data-cookbook-dish='+dish+']').waitFor();
   await act(dialog.locator(':scope > header > button'));
   await act(page.getByRole('button',{name:labels.inventory,exact:true}));
   await act(page.locator('[data-island-meal-select='+dish+']'));await act(page.locator('[data-island-meal-confirm]'));
   booked=await save();assert.equal(booked.inventory[dish],2);assert.equal(booked.energy,14);
   await open(true);await kitchen();
   await act(dialog.locator('[data-island-cookbook] summary'));await dialog.locator('[data-cookbook-dish='+dish+']').waitFor();
   assert.equal((await save()).inventory[dish],2);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'five filtered chapters, 250 items, real 3-serving preparation, save and eat, quantity validation and reload');
  }catch(error){console.log('BROWSER ERROR',q.lang,errors,error);await page.screenshot({path:join(output,'chapter-diagnostic-'+q.lang+'.png'),timeout:2500,animations:'disabled'}).catch(()=>{});throw error;}
  finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
