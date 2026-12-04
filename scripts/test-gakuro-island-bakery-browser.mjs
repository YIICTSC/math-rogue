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
    s.position={x:p.x,z:p.z};s.coins=40;s.energy=17;s.inventory.wheatFlour=1;s.inventory.islandMilk=2;s.inventory.apple=1;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality',lang==='ja'?'normal':'low');
    return s.position;
   },{key,time,lang:spec.lang});
   const bakery=page.locator('[data-island-bakery]');
   const openHall=async()=>{await act(page.getByRole('button',{name:spec.work,exact:true}));await act(page.locator('[data-island-open-bakery]'));};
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
   async function center(x,z){
    await page.waitForFunction(({x,z})=>{
     const actor=document.querySelector('.island-bakery-map svg[role=img] > g[aria-hidden=true]');
     const xy=actor?.getAttribute('transform')?.match(/-?[0-9.]+/g)?.map(Number);
     return xy&&Math.abs((xy[0]-20)/40-x)<.15&&Math.abs((xy[1]-20)/40-z)<.15;
    },{x,z},{timeout:8000});
    await cell(x,z).waitFor();
   }
   async function move(x,z,dx,dz,key){
    if(spec.lang==='ja'){
     await page.keyboard.down(key);try{await center(x,z);}finally{await page.keyboard.up(key);}
    }else{
     const stick=bakery.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
     const box=await stick.boundingBox(),sx=box.x+box.width/2,sy=box.y+box.height/2,cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+dx*26,y:sy+dz*26,id:1}]});
     try{await center(x,z);}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    }
   }
   const dough=status=>bakery.locator('[data-bakery-dough="'+status+'"]').waitFor();
   await open();await openHall();await cell(3,5).waitFor();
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
   await act(mix);await dough('rising');assert(await bakery.locator('[data-bakery-collect]').isDisabled());
   assert.equal((await payload()).inventory.wheatFlour,0);assert.equal((await payload()).energy,17);
   await page.clock.setFixedTime(time+12*60000);await open();await openHall();await dough('ready');
   await move(3,2,0,-1,'KeyW');await act(bakery.locator('[data-bakery-collect]'));assert.equal((await payload()).inventory.proofedDough,3);
   await dough('empty');await move(5,2,1,0,'KeyD');
   const dish=spec.lang==='ja'?'appleHandPie':'milkRoll';
   if(spec.lang==='ja')await bakery.locator('[data-bakery-dish]').selectOption(dish);
   await act(bakery.locator('[data-bakery-bake]'));
   await bakery.locator('[data-bakery-finished="'+dish+'"]').waitFor();
   const saved=await payload();
   assert.equal(saved.inventory[dish],1);assert.equal(saved.inventory.proofedDough,2);assert.equal(saved.energy,16);assert.equal(saved.coins,32);
   assert.deepEqual(saved.position,start);
   await bakery.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'bakery-baked-'+spec.lang+'.png')});
   assert.deepEqual(errors,[]);
   console.log('PASS bakehouse '+spec.lang+' '+spec.width+'×'+spec.height+': actual station movement, supplies, saved dough, timed reload, oven, and real ingredient/energy costs.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
