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
  if(process.env.MEAL_FAMILY_CASE&&spec.lang!==process.env.MEAL_FAMILY_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const route=await page.evaluate(async({key,time,lang})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real'},time),w=e.getIslandForState(s);
    const shop=w.entities.find(p=>p.id==='shop'),hall=w.entities.find(p=>p.id==='hall'),id=p=>p.x+','+p.z;
    const positions=w.tiles.filter(p=>e.canWalk(w,p)&&Math.abs(p.x-shop.x)+Math.abs(p.z-shop.z)===1);
    const start=positions.find(({x,z})=>e.interact({...s,position:{x,z}}).code==='shop');
    if(!start)throw Error('Fixture has no real market approach');
    s.position={x:start.x,z:start.z};s.coins=100;s.energy=17;
    Object.assign(s.inventory,{carrot:1,freshGinger:1,firmTofu:1,kelpStock:1});
    const q=[[s.position,[]]],seen=new Set([id(s.position)]);let path;
    for(const [p,t]of q){
     if(Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1){path=t;break;}
     for(const [arrow,dx,dz]of [['ArrowRight',1,0],['ArrowLeft',-1,0],['ArrowDown',0,1],['ArrowUp',0,-1]]){
      const n={x:p.x+dx,z:p.z+dz},k=id(n);
      if(!seen.has(k)&&e.canStepIslandSurface(s,p,n)){seen.add(k);q.push([n,[...t,[arrow,k]]]);}
     }
    }
    if(!path)throw Error('Fixture has no path from market to hall');
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',lang==='ja'?'normal':'low');
    return path;
   },{key,time,lang:spec.lang});
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));

   };
   const pantry=page.locator('[data-island-pantry]'),market=page.locator('.island-use');
   const labels={ja:{kitchen:'料理台を開く',close:'閉じる'},en:{kitchen:'Open cooking station',close:'Close'},hi:{kitchen:'りょうりだいを ひらく',close:'とじる'}}[spec.lang];
   const close=()=>act(page.getByRole('button',{name:labels.close,exact:true}));
   await open();await act(market);await pantry.waitFor();
   await act(pantry.locator('[data-pantry-quantity="3"]'));await act(pantry.locator('[data-pantry-buy=islandRice]'));
   await act(pantry.locator('[data-pantry-cancel]'));assert.equal((await payload()).coins,100);
   await act(pantry.locator('[data-pantry-buy=islandRice]'));
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restorePantryQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.pantryRevision)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(pantry.locator('[data-pantry-confirm]'));await pantry.locator('[data-pantry-status=save-failed]').waitFor();
    assert.equal((await payload()).inventory.islandRice,0);assert.equal((await payload()).coins,100);
    await page.evaluate(()=>window.restorePantryQA());
   }
   await act(pantry.locator('[data-pantry-confirm]'));await pantry.locator('[data-pantry-status=bought]').waitFor();
   assert.equal((await payload()).inventory.islandRice,3);assert.equal((await payload()).coins,64);
   await close();
   for(const [arrow,id]of route){await page.keyboard.press(arrow);await page.locator('[data-island-position="'+id+'"]').waitFor();}
   await act(page.getByRole('button',{name:spec.work,exact:true}));await act(page.getByRole('button',{name:labels.kitchen,exact:true}));
   const group=id=>act(page.locator('[data-kitchen-group='+id+']'));
   for(const [id,category]of [['whiteRice','rice'],['carrotKinpira','side'],['tofuClearBroth','soup'],['islandCanteenTray','set']]){
    await group(category);await act(page.locator('[data-farm-cook='+id+']'));
    assert.equal((await payload()).inventory[id],1);
   }
   const saved=await payload();
   assert.equal(saved.inventory.whiteRice,0);assert.equal(saved.inventory.carrotKinpira,0);assert.equal(saved.inventory.tofuClearBroth,0);
   assert.equal(saved.inventory.islandRice,2);assert.equal(saved.energy,13);
   await page.locator('[data-kitchen-preview=islandCanteenTray]').scrollIntoViewIfNeeded();
   await page.screenshot({path:join(output,'meal-families-tray-'+spec.lang+'.png')});
   await open();assert.equal((await payload()).inventory.islandCanteenTray,1);assert.equal((await payload()).pantryRevision,1);
   assert.deepEqual(errors,[]);
   console.log('PASS meal families '+spec.lang+' '+spec.width+'×'+spec.height+': actual market purchase, portion cooking and tray assembly with energy, reload.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
