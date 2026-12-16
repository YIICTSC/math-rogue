import assert from 'node:assert/strict';
import {civicScreenshot} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-seasonal-browser-'));
const mode=process.env.ISLAND_SEASONAL_MODE||'normal', twoD=mode==='2d', low=mode==='low';
await mkdir(output,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'seasonal-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1',...twoD?['--disable-webgl']:[]]});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const star=twoD||mode==='normal-night',kind=star?'star-fragment':'snowflake',item=star?'星のかけら':'雪の結晶';
 const context=await browser.newContext({viewport:twoD?{width:844,height:390}:{width:390,height:844},hasTouch:true,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 await context.route('**/*',r=>r.request().url().startsWith(url.split('/island-test')[0])?r.continue():r.abort());
 const errors=[],assetResponses=[];
 async function pageFor(){
  const p=await context.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.url().endsWith('.glb')&&r.url().includes('/winter-night/'))assetResponses.push([r.url().split('/').at(-1),r.status()]);});
  p.setDefaultTimeout(35000);return p;
 }
 let page=await pageFor();
 await page.goto(url);
 const fixture=await page.evaluate(async({kind,low})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const s=await import('/src/mini-games/gakuro-island/islandSeasonalPickups.ts');
  // Supply genuine winter clock/weather cells and normal saved coordinates; no RNG mocking.
  const seed='seasonal-real-browser';
  const initial=e.createIsland({seed,name:'こもれび島',playerName:'旅人',mode:'real'},Date.UTC(2026,11,1,0));
  for(let t=Date.UTC(2026,11,1,0);t<Date.UTC(2026,11,20,0);t+=2*60*60000){
   const state=e.tickIsland(initial,t),picks=s.getIslandSeasonalPickups(state);
   const point=picks.find(p=>p.kind===kind);
   if(!point)continue;
   for(const [dx,dz,key] of [[-1,0,'ArrowRight'],[1,0,'ArrowLeft'],[0,-1,'ArrowDown'],[0,1,'ArrowUp']]){
    const foot={x:point.x+dx,z:point.z+dz};
    if(!e.canStepIslandSurface(state,foot,point)||!e.canWalk(e.getIsland(seed),foot))continue;
    const opposite={x:foot.x+dx,z:foot.z+dz};
    if(!e.canStepIslandSurface(state,opposite,foot)||s.nearbyIslandSeasonalPickup({...state,position:opposite}))continue;
    const raw=e.writeIslandSave({...state,position:foot});
    localStorage.setItem(e.ISLAND_SAVE_KEY,raw);
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {point,foot,opposite,key,outward:({ArrowLeft:'ArrowRight',ArrowRight:'ArrowLeft',ArrowUp:'ArrowDown',ArrowDown:'ArrowUp'})[key],t,total:picks.length,raw};
   }
  }
  return null;
 },{kind,low});
 assert(fixture);
 await page.clock.setFixedTime(fixture.t);await page.reload();
 const choose=async(p)=>{
   await p.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
   const entry=p.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
   await p.getByRole('button',{name:/つづきから/}).dispatchEvent('click');
 };
 const field=(p=page)=>p.locator('[data-island-phase=field]');
 const energy=async(p=page)=>Number(await field(p).getAttribute('data-island-energy'));
 const read=(p=page)=>p.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
 const selector='[data-island-seasonal-pickup="'+kind+'"]';
 const status=(p,label)=>p.getByRole('status').filter({hasText:label}).waitFor();
 const requireRendered=async(p,n)=>{
  const scene=p.locator('[data-island-scene][data-island-renderer="'+(twoD?'2d':'webgl')+'"][data-island-seasonal-count="'+n+'"]');
  await scene.waitFor();
  if(twoD)await scene.locator('canvas[data-island-seasonal-2d="'+n+'"]').waitFor();
  else await p.locator('.gi-scene-host[data-island-seasonal-drawn="'+(low?'0,'+n:n+',0')+'"] canvas').waitFor();
 };
 async function captureCollection(p){
  // Evidence only: Chrome's screenshot/compositor can stall independently of
  // the app. Keep the draw, notebook, resource and reload checks mandatory.
  const captureTimeout=Symbol('post-collection screenshot timeout');
  let timer;
  try{
   const result=await Promise.race([
    civicScreenshot(context,p,output,'seasonal-'+mode+'-collected'),
    new Promise(resolve=>{timer=setTimeout(()=>resolve(captureTimeout),12000);}),
   ]);
   if(result===captureTimeout)console.warn('Post-collection screenshot timed out in '+mode+'; continuing mandatory gameplay checks.');
  }finally{clearTimeout(timer);}
 }
 await choose(page);console.log('entered island '+mode);
 await requireRendered(page,fixture.total);
 assert.equal(await energy(),20);
 assert.equal(await page.locator(selector).textContent(),item+'を拾う');
 await page.screenshot({path:join(output,'seasonal-'+mode+'-before.png')});console.log('verified render '+mode);
 await page.keyboard.press(fixture.outward);
 assert.equal(await field().getAttribute('data-island-position'),fixture.opposite.x+','+fixture.opposite.z);
 await page.locator(selector).waitFor({state:'hidden'});
 await page.keyboard.press(fixture.key);
 await page.locator(selector).waitFor();

 // A failed primary save cannot reveal a debit, inventory addition, or consumed site.
 await page.evaluate(()=>{const set=Storage.prototype.setItem;window.restoreSeasonSave=()=>{Storage.prototype.setItem=set;};
  Storage.prototype.setItem=function(k,v){
   if(k==='gakuro-island-save-v1'&&JSON.parse(v).state.seasonalPickups?.collected?.length)throw new DOMException('QA only','QuotaExceededError');
   return set.call(this,k,v);
  };});
 await page.locator(selector).click();
 await status(page,'拾っていません。');
 assert.equal(await energy(),20);assert.equal((await read()).inventory[kind],0);
 assert.equal(await page.locator(selector).count(),1);
 await page.evaluate(()=>window.restoreSeasonSave());console.log('verified failed save '+mode);

 // Concurrent requests use real UI handlers in one isolated storage partition.
 // No reload of two live WebGL tabs is needed to establish the same initial state.
 let stale;
 if(twoD){
  stale=await pageFor();
  await stale.clock.setFixedTime(fixture.t);await stale.goto(url,{waitUntil:'commit'});
  await choose(stale);await stale.locator(selector).waitFor();console.log('entered second tab');
  assert.equal(await page.evaluate(()=>Boolean(navigator.locks)),true);
  await Promise.all([
   page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e',bubbles:true}))),
   stale.locator(selector).dispatchEvent('click'),
  ]);
  await Promise.all([page,stale].map(p=>p.getByRole('status').filter({hasText:/拾いました！|拾っていません。/}).waitFor()));
  assert.deepEqual([await energy(page),await energy(stale)].sort(),[19,20]);
  const winner=await energy(page)===19?page:stale,loser=winner===page?stale:page;
  await status(winner,item+'を拾いました！');
  await status(loser,'拾っていません。');
  assert.equal((await read()).inventory[kind],1);
  assert.deepEqual((await read()).seasonalPickups.collected,[fixture.point.x+','+fixture.point.z]);
  await requireRendered(winner,fixture.total-1);
  await captureCollection(winner);
  await loser.locator(selector).dispatchEvent('click');await status(loser,'拾っていません。');
  await loser.waitForTimeout(3800);
  assert.equal((await read(loser)).energy,19);assert.equal((await read(loser)).inventory[kind],1);
  await stale.close();
  console.log('verified concurrent collection: one accepted, one rejected; stale autosave preserved winner');
 }else{
  await page.keyboard.press('e');
  await status(page,item+'を拾いました！');
  assert.equal(await energy(),19);assert.equal((await read()).inventory[kind],1);
  assert.deepEqual((await read()).seasonalPickups.collected,[fixture.point.x+','+fixture.point.z]);
  await requireRendered(page,fixture.total-1);
  await captureCollection(page);
 }
 console.log('verified collected '+mode);
 if(twoD){
  await page.close();page=await pageFor();
  await page.clock.setFixedTime(fixture.t);await page.goto(url,{waitUntil:'domcontentloaded'});await choose(page);
 }
 await page.getByRole('button',{name:'アイランドノート',exact:true}).click();
 assert.equal(await page.getByRole('dialog').locator('li').filter({hasText:item}).locator('b').textContent(),'1');
 // A new document in the same context preserves saved storage but retires the live WebGL renderer.
 await page.close();page=await pageFor();
 await page.clock.setFixedTime(fixture.t);await page.goto(url,{waitUntil:'domcontentloaded'});await choose(page);assert.equal(await energy(),19);
 await requireRendered(page,fixture.total-1);
 assert.equal((await read()).inventory[kind],1);
 assert.deepEqual(errors,[]);
 if(!twoD&&!low)assert(assetResponses.some(([file,status])=>file===(star?'island-nature-star-fragment.glb':'island-nature-snowflake-crystal.glb')&&status===200),JSON.stringify(assetResponses));
 else assert.deepEqual(assetResponses,[]);
 console.log('PASS seasonal '+mode+': '+kind+' placed in real scene, nearby/E interaction, storage failure, cost, inventory and reload'+(stale?', stale second tab / autosave':'')+'. '+output);
}finally{await browser?.close();await vite?.close();}
