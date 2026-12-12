import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-seasonal-browser-'));
const mode=process.env.ISLAND_SEASONAL_MODE||'normal', twoD=mode==='2d', low=mode==='low';
const beforeAppearance=process.env.ISLAND_REWARD_BASELINE==='1';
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
 const context=await browser.newContext({viewport:twoD?{width:1440,height:1120}:{width:390,height:844},reducedMotion:'reduce',hasTouch:true,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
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
 const fixture=await page.evaluate(async({kind,low,twoD})=>{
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
    const raw=e.writeIslandSave({...state,position:foot,...(twoD?{avatar:'magic-akari'}:{})});
    localStorage.setItem(e.ISLAND_SAVE_KEY,raw);
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {point,foot,opposite,key,outward:({ArrowLeft:'ArrowRight',ArrowRight:'ArrowLeft',ArrowUp:'ArrowDown',ArrowDown:'ArrowUp'})[key],t,total:picks.length,raw};
   }
  }
  return null;
 },{kind,low,twoD});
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
 const waitHero=p=>p.waitForFunction(()=>{
  const c=document.querySelector('.gi-scene-canvas');if(!c||c.width<100)return false;
  const w=c.clientWidth,h=c.clientHeight,s=Math.min(w/13,h/12),r=c.width/w;
  const [red,green,blue]=c.getContext('2d').getImageData(Math.round(r*(w/2-s*.43)),Math.round(r*(h/2-s*.47)),1,1).data;
  return red<92&&green<115&&blue<130; // dim portrait background; neighboring tiles are light
 });
 async function showCollectedReward(p){
  const reward=p.locator('[data-island-scene] [data-island-reward="pick"]');
  await reward.waitFor();
  assert.match(await reward.textContent(),new RegExp(item+'\\s*\\+1'));
  const read=async()=>reward.evaluate(el=>{
   const scene=el.closest('.gi-scene'),canvas=scene.querySelector('.gi-scene-canvas');
   const root=scene.getBoundingClientRect(),anchor=el.parentElement.getBoundingClientRect(),bubble=el.getBoundingClientRect();
   const scale=canvas?Math.max(10,Math.min(canvas.clientWidth/13,canvas.clientHeight/12)):0;
   return {width:root.width,height:root.height,scale,x:anchor.left-root.left,y:anchor.top-root.top,head:root.height/2-(1.18+.5-.59)*scale,
    visible:getComputedStyle(el.parentElement).visibility==='visible',bubble:{top:bubble.top,bottom:bubble.bottom}};
  });
  if(!twoD){const data=await read();assert(data.visible);console.log('WebGL reward',mode,data);return;}
  const wide=await read();
  console.log('2D portrait reward',beforeAppearance?'baseline':'candidate',wide);
  assert(wide.visible&&Math.abs(wide.x-wide.width/2)<=1);
  if(beforeAppearance){
   assert(Math.abs(wide.y-(wide.height/2-42))<1,'The old fallback uses a fixed screen offset');
   assert(wide.y>=wide.head-1,'Large portrait overlap is visible in the old version');
   await p.screenshot({path:join(output,'reward-baseline-desktop.png')});
  }else{
   assert(Math.abs(wide.y-(wide.head-6))<1.5,'Desktop callout tip is positioned 6px above the rendered protagonist');
   await p.screenshot({path:join(output,'reward-fixed-desktop.png')});
   await p.bringToFront();
   await p.setViewportSize({width:844,height:390});
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const mobile=await read();
   console.log('2D mobile viewport reward',mobile);
   assert(Math.abs(mobile.y-(mobile.head-6))<1.5,'Responsive callout follows the protagonist after resize');
   assert(wide.y!==mobile.y&&wide.scale!==mobile.scale);
   await p.screenshot({path:join(output,'reward-fixed-mobile.png')});
  }
 }

 await choose(page);console.log('entered island '+mode);
 await page.locator('[data-island-scene][data-island-renderer="'+(twoD?'2d':'webgl')+'"]').waitFor();
 await page.locator('[data-island-scene][data-island-seasonal-count="'+fixture.total+'"]').waitFor();
 if(twoD){await waitHero(page);await page.locator('canvas[data-island-seasonal-2d="'+fixture.total+'"]').waitFor();}
 else await page.locator('.gi-scene-host[data-island-seasonal-drawn="'+(low?'0,'+fixture.total:fixture.total+',0')+'"]').waitFor();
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
  await choose(stale);await stale.locator(selector).waitFor();await waitHero(stale);console.log('entered second tab');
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
  await winner.locator('[data-island-seasonal-count="'+(fixture.total-1)+'"]').waitFor();
  await showCollectedReward(winner);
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
  await page.locator('[data-island-seasonal-count="'+(fixture.total-1)+'"]').waitFor();
  await showCollectedReward(page);
  await page.screenshot({path:join(output,'seasonal-'+mode+'-collected.png')});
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
 await page.locator('[data-island-seasonal-count="'+(fixture.total-1)+'"]').waitFor();
 assert.equal((await read()).inventory[kind],1);
 assert.deepEqual(errors,[]);
 if(!twoD&&!low)assert(assetResponses.some(([file,status])=>file===(star?'island-nature-star-fragment.glb':'island-nature-snowflake-crystal.glb')&&status===200),JSON.stringify(assetResponses));
 else assert.deepEqual(assetResponses,[]);
 console.log('PASS seasonal '+mode+': '+kind+' placed in real scene, nearby/E interaction, storage failure, cost, inventory and reload'+(stale?', stale second tab / autosave':'')+'. '+output);
}finally{await browser?.close();await vite?.close();}
