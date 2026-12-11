import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.ISLAND_HOME_SCREENSHOTS?resolve(process.env.ISLAND_HOME_SCREENSHOTS):await mkdtemp(join(tmpdir(),'mint-bench-'));
await mkdir(output,{recursive:true});
let vite,browser;
try{
 const fixture='/island-home-mint-bench';
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-bench',configureServer(s){
   s.middlewares.use(fixture,async(_req,res)=>{
    res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
 const legacy=[{item:'lantern',x:5,z:1,rotation:0},{item:'studyDesk',x:5,z:2,rotation:1},{item:'bed',x:1,z:1,rotation:0}];
 const oldBench={item:'bench',x:2,z:3,rotation:0};
 for(const [mode,width,height,level] of [['normal',1200,760,0],['missing',390,844,0],['low',844,390,1],['no-webgl',390,844,0],['abort',390,844,0]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:mode!=='normal',locale:'ja-JP'});
  let page,requests=0;
  let release=()=>{};const gate=new Promise(r=>{release=r;});
  const responses=[],failures=[],errors=[];
  try{
   await context.route('**/island-home-mint-bench.glb*',async route=>{
    requests++;
    if(mode==='abort'||mode==='normal'&&requests===1)await gate;
    if(mode==='missing')await route.fulfill({status:404,body:'missing'});else await route.continue().catch(()=>{});
   });
   if(mode==='no-webgl')await context.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:original.call(this,type,...args);};
   });
   const open=async()=>{
    await page?.close();page=await context.newPage();page.setDefaultTimeout(40000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.url().includes('island-home-mint-bench.glb'))responses.push(r.status());});
    page.on('requestfailed',r=>{if(r.url().includes('island-home-mint-bench.glb'))failures.push(r.failure()?.errorText);});
    await page.goto(url,{waitUntil:'commit'});await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').waitFor();
   };
   await open();
   await page.evaluate(async({legacy,oldBench,mode,level})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
    const state=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた'});
    state.position=h.homeEntrance(state);state.homeLevel=level;state.energy=13;state.coins=17;
    state.inventory.bench=mode==='normal'?1:0;
    state.homeFurnishings=mode==='normal'?legacy:[...legacy,oldBench];
    const record=JSON.parse(e.writeIslandSave(state));delete record.state.inventory.bed;
    localStorage.setItem(e.ISLAND_SAVE_KEY,JSON.stringify(record));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',mode==='low'?'low':'normal');
   },{legacy,oldBench,mode,level});
   await open();
   const choose=async()=>{
    await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();const entry=page.locator('[data-island-problem-entry]');
    await entry.getByRole('button',{name:'計算',exact:true}).click();
    await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
    await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
    await page.getByRole('button',{name:/つづきから/}).click();
   };
   const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
   await choose();assert.equal(requests,0);
   const modal=page.getByRole('dialog',{name:level?'マイハウス':'マイテント'});
   const enter=async()=>{await page.locator('[data-island-enter-home]').click();await modal.getByRole('button',{name:'ビルド',exact:true}).click();};
   const leave=async()=>{await modal.getByRole('button',{name:'島へ出る',exact:true}).click();await modal.waitFor({state:'detached'});};
   const tile=(x,z)=>modal.locator('[data-home-tile="'+x+','+z+'"]');
   const status=(s)=>modal.locator('[data-island-home-bench-model="'+s+'"] canvas').waitFor();
   const assertMixed=async()=>{
    const grid=mode==='low'||mode==='no-webgl';
    if(grid){
     const renderer=modal.locator('[data-island-home-renderer=grid]');
     await renderer.waitFor({state:'attached'});
     assert.equal(await renderer.locator('canvas').count(),0,'grid mode must allocate no room renderer canvas');
     // The build menu can separately display a lightweight 2D design stamp.
     assert.equal(await modal.locator('canvas:not(.island-home-design-stamp)').count(),0);
    }
    else{
     await modal.locator('[data-island-home-desk-model=glb][data-island-home-bed-model=glb] canvas').waitFor();
    }
    assert.equal(await modal.locator('[data-home-tile-kind=bed]').count(),2);
    assert.equal(await modal.locator('[data-home-tile-kind=studyDesk]').count(),1);
    assert.equal(await modal.locator('[data-home-tile-kind=lantern]').count(),1);
   };
   const turn=async()=>{
    await tile(2,3).click();await modal.locator('[data-home-action=rotate]').click();
   };
   await enter();await assertMixed();
   assert.deepEqual([(await save()).energy,(await save()).coins],[13,17]);
   if(mode==='normal'){
    await status('none');assert.equal(requests,0);
    await tile(2,6).click();await modal.locator('[data-home-place=bench]').click();
    await modal.getByText('出入口を空けておこう。',{exact:true}).waitFor();
    assert.equal(requests,0);assert.equal((await save()).inventory.bench,1);
    await tile(2,3).click();await modal.locator('[data-home-place=bench]').click();await status('fallback');
    assert.equal((await save()).inventory.bench,0);
    release();await status('glb');assert.deepEqual(responses,[200]);
    for(const i of [1,2,3,0]){
     await turn();assert.equal((await save()).homeFurnishings.find(f=>f.item==='bench').rotation,i);
     assert.equal(await tile(i%2?2:3,i%2?4:3).getAttribute('data-home-tile-kind'),'bench');
     assert.equal(await tile(i%2?3:2,i%2?3:4).getAttribute('data-home-tile-kind'),'empty');
    }
    if(process.env.ISLAND_HOME_SCREENSHOTS)await page.screenshot({path:join(output,'mint-bench-game-normal.png'),timeout:15000});
    await leave();await enter();await status('glb');assert.equal(requests,1);
    await tile(3,3).click();await modal.locator('[data-home-action=remove]').click();await status('none');
    assert.equal((await save()).inventory.bench,1);assert.deepEqual((await save()).homeFurnishings,legacy);
   }else if(mode==='abort'){
    await status('fallback');
    for(let i=0;i<80&&requests<1;i++)await page.waitForTimeout(25);
    assert.equal(requests,1);await leave();
    for(let i=0;i<80&&failures.length<1;i++)await page.waitForTimeout(25);
    assert.equal(failures.length,1);assert.match(failures[0]??'',/ABORT/);
    release();await enter();await status('glb');assert.equal(requests,2);assert.deepEqual(responses,[200]);
    assert.equal((await save()).homeFurnishings.find(f=>f.item==='bench').rotation,0);
   }else{
    if(mode==='missing')await status('fallback');
    assert.equal(await modal.locator('[data-home-tile-kind=bench]').count(),2);
    await turn();assert.equal(await tile(2,4).getAttribute('data-home-tile-kind'),'bench');
    if(process.env.ISLAND_HOME_SCREENSHOTS&&mode!=='no-webgl')await page.screenshot({path:join(output,'mint-bench-game-'+mode+'.png'),timeout:15000});
    await leave();await enter();await assertMixed();
    assert.equal(requests,mode==='missing'?1:0);
    if(mode==='missing'){assert.deepEqual(responses,[404]);await status('fallback');}
   }
   // The existing non-bed controller debits one energy per real furniture edit.
   const benchEdits=mode==='normal'?6:mode==='abort'?0:1;
   assert.deepEqual([(await save()).energy,(await save()).coins],[13-benchEdits,17]);
   assert.deepEqual(errors,[]);
   console.log('PASS',mode,width,height,'existing bench footprint, independent bed/desk, '+requests+' bench requests');
  }finally{release();await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
