import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {performance as wall} from 'node:perf_hooks';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';
import {armCivicStop,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const duration=Number(process.env.ISLAND_SOAK_MINUTES??0);
assert(Number.isInteger(duration)&&(duration===0||duration>=30&&duration<=60),
 'ISLAND_SOAK_MINUTES must be 0 (brief integration) or a whole value from 30 to 60');
const fallback=process.env.ISLAND_SOAK_RENDER==='map';
assert(['map','webgl',undefined].includes(process.env.ISLAND_SOAK_RENDER));
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-phase8-session-'));
await mkdir(output,{recursive:true});
const KEY='gakuro-island-save-v1',BACKUP='gakuro-island-backup-v1',PRACTICE=KEY+':play', clock=Date.parse('2026-07-05T11:00:00+09:00');
const hero='magic-minato', purchased='streetTailorGussetCoatSelvedgeRoll', rival='satchel', stale='pouch';
const starting=wall.now();
const results={run:duration===0?'brief-cross-feature':'active-browser-soak',requestedActiveMinutes:duration,
 rendererRequested:fallback?'map':'webgl',clock:'fixed island Date only; animation and elapsed wall time real',steps:[],measurements:[],errors:[],diagnostics:[]};
let vite,browser,ctx,main,caughtFish,stageStarted,stageName='startup';
const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'});
const field=p=>p.locator('[data-island-phase=field]');
const shop=p=>p.locator('[data-island-clothes]');
const entry=(p,id)=>p.locator('[data-island-facility-entry="'+id+'"]');
const saved=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,KEY);
const money=s=>({coins:s.coins,energy:s.energy,inventory:s.inventory,fishLog:s.fishLog,fishDonations:s.fishDonations,clothesWardrobe:s.clothesWardrobe});
const shot=async(name)=>{if(process.env.ISLAND_SOAK_SCREENSHOTS==='1')await main.screenshot({path:join(output,name+'.png'),timeout:12000});};
async function step(name,action){
 stageName=name;stageStarted=wall.now();
 try{const value=await action();results.steps.push({name,ok:true,wallMs:Math.round(wall.now()-stageStarted)});console.log('PASS '+name);return value;}
 catch(error){results.steps.push({name,ok:false,wallMs:Math.round(wall.now()-stageStarted),error:String(error)});throw error;}
}
async function go(p,kind='resume'){
 await p.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
 const crash=button(p,'もう一度試す');
 const pick=p.locator('[data-island-problem-entry]');
 await pick.or(crash).first().waitFor();
 if(await crash.isVisible())throw Error('Island route failed before rendering problem picker: '+JSON.stringify(results.diagnostics));
 await button(pick,'計算').click();await button(pick,/1(?:けた|ケタ)のたし算/).first().click();
 await button(pick,/この条件で開始/).click();
 if(kind==='practice'){
  await button(p,'練習の島').click();await button(p,'島へ出発').click();
 }else await button(p,/つづきから/).click();
 await field(p).waitFor();
}
async function makePage(){
 const p=await ctx.newPage();
 p.setDefaultTimeout(35_000);
 const diagnostic=(kind,message)=>{if(results.diagnostics.length<40)results.diagnostics.push({stage:stageName,kind,message});};
 p.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load resource:'))diagnostic('console',m.text());});
 p.on('requestfailed',r=>{if(r.url().startsWith('http://127.0.0.1:'))diagnostic('request',r.url()+' '+r.failure()?.errorText);});
 p.on('response',r=>{if(r.status()>=400&&(r.request().resourceType()==='script'||r.status()>=500))diagnostic('server',r.url());});
 p.on('pageerror',error=>results.errors.push({stage:stageName,message:error.message}));
 p.on('dialog',d=>d.dismiss());
 await routeCivicHero(p,hero);
 await p.clock.setFixedTime(clock);
 return p;
}
async function tabsBytes(p){return p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[KEY,BACKUP,PRACTICE]);}
async function leavePanel(p,outer='閉じる'){
 const inner=p.locator('[data-island-service-dialog][open] [data-island-service-close]');
 if(await inner.count())await inner.click();
 await button(p,outer).click();
}
async function openShop(p){
 await field(p).waitFor();
 await walkToIslandFacility(p,'facility-clothes',{avoidHarbor:true});
 if(!await shop(p).isVisible())await entry(p,'facility-clothes').click();
 await shop(p).waitFor();
 if((await shop(p).getAttribute('data-clothes-station'))!=='1'){
  const opts={attr:'data-clothes-pose',x:3,z:2,dx:0,dz:-1,key:'KeyW',tolerance:.2,axisTolerance:.38,touch:false};
  const stop=await armCivicStop(p,opts);await p.keyboard.down('KeyW');try{await stop();}finally{await p.keyboard.up('KeyW');}
 }
 await shop(p).and(p.locator('[data-clothes-station="1"]')).waitFor();
 await shop(p).locator('[data-island-service=fitting]').click();
}
async function pickLook(p,id,label){
 const q=shop(p);
 await q.locator('[data-clothes-search]').fill(label);
 await q.locator('[data-clothes-pick="'+id+'"]').click();
 assert.equal(await q.locator('[data-clothes-mirror]').getAttribute('data-clothes-mirror-selection'),id);
 return Number(await q.locator('[data-clothes-quote]').getAttribute('data-clothes-quote'));
}
async function confirm(p,status){
 await shop(p).locator('[data-clothes-confirm]').click();
 await shop(p).locator('[data-clothes-result="'+status+'"]').waitFor();
}
async function mapRound(p){
 await button(p,'アイランドノート').click();
 await button(p.getByRole('dialog',{name:'持ち物'}),'島の地図').click();
 await p.getByRole('dialog',{name:'島の地図'}).waitFor();
 await leavePanel(p);
}
async function studyRound(p,answer){
 const before=Number(await field(p).getAttribute('data-island-energy'));
 const position=await field(p).getAttribute('data-island-position');
 await button(p,'問題').click();
 const study=p.locator('[data-island-study]');await study.waitFor();
 const skip=study.locator('.unit-board-return');
 if(await skip.waitFor({timeout:2500}).then(()=>true,()=>false))await skip.click();
 if(answer){
  for(const [index,correct] of [[1,false],[2,true]]){
   const [a,b]=((await study.locator('.basic-challenge-question h3').innerText()).match(/\d+/g)??[]).map(Number);
   assert(Number.isFinite(a+b),'expected actual single-digit addition');
   const match=new RegExp('^'+(a+b)+'$'),opts=study.locator('[data-gamepad-zone=challenge-options]');
   await opts.filter(correct?{hasText:match}:{hasNotText:match}).first().click();
   await p.locator('[data-island-question="'+(index+1)+'"]').waitFor();
   assert.equal(Number(await field(p).getAttribute('data-island-energy')),before+(correct?3:0));
  }
 }
 await button(study,'島へ戻る').click();await study.waitFor({state:'detached'});
 assert.equal(await field(p).getAttribute('data-island-position'),position,'return to the same outside tile');
}
async function sample(p,label){
 await p.bringToFront();
 const measurement=await p.evaluate(async()=>{
  if(document.visibilityState!=='visible')return {p95Ms:null,frames:0,canvas:null,visible:false};
  const durations=[];
  await new Promise(resolve=>{
   let previous=null,finished=false;
   const finish=()=>{finished=true;clearTimeout(limiter);resolve();};
   const limiter=setTimeout(finish,2000);
   const frame=t=>{if(finished)return;if(previous!==null)durations.push(t-previous);previous=t;
    if(durations.length>=36)finish();else requestAnimationFrame(frame);};
   requestAnimationFrame(frame);
  });
  durations.sort((a,b)=>a-b);
  return {p95Ms:durations.length>=20?Math.round(durations[Math.ceil(durations.length*.95)-1]*10)/10:null,
   frames:durations.length,visible:true,renderer:document.querySelector('[data-island-scene]')?.getAttribute('data-island-renderer')??null,canvas:window.phase8CanvasSnapshot?.()??null};
 });
 let heap=null,cdp;
 if(process.env.ISLAND_SOAK_HEAP==='1')try{
  cdp=await ctx.newCDPSession(p);const actual=await cdp.send('Runtime.getHeapUsage');
  if(Number.isFinite(actual.usedSize))heap={source:'CDP Runtime.getHeapUsage; instantaneous JS heap, not process/GPU memory',
   usedBytes:actual.usedSize,totalBytes:actual.totalSize};
 }catch{/* no heap support; do not fabricate */}finally{await cdp?.detach().catch(()=>{});}
 results.measurements.push({label,wallMs:Math.round(wall.now()-starting),...measurement,heap});
}

try{
 vite=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:join(output,'vite'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-phase8-session',configureServer(s){
   s.middlewares.use('/island-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1',
  ...(fallback?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader'])]});
 ctx=await browser.newContext({locale:'ja-JP',timezoneId:'Asia/Tokyo',viewport:{width:1180,height:780},hasTouch:true,serviceWorkers:'block',
  reducedMotion:'reduce'});
 // Deny all non-loopback requests. Only assets naturally requested by the scene and one
 // catalog page/selection are touched; no snapshots/data from a real player are used.
 await ctx.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin!==new URL(url).origin)return r.abort();
  return r.continue();
 });
 // Context-level WebGL event inventory; counts are per document and do not claim
 // driver/GPU memory. WeakRef avoids keeping a removed canvas alive just to track it.
 await ctx.addInitScript(enabled=>{
  if(!enabled||typeof WeakRef!=='function')return;
  let next=0;const canvasIds=new WeakMap(),seen=new Map();
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   const context=original.call(this,type,...args);
   if(context&&typeof type==='string'&&type.startsWith('webgl')&&!canvasIds.has(this)){
    const id=++next,record={ref:new WeakRef(this),lost:false};
    canvasIds.set(this,id);seen.set(id,record);
    this.addEventListener('webglcontextlost',()=>record.lost=true);
    this.addEventListener('webglcontextrestored',()=>record.lost=false);
   }return context;
  };
  window.phase8CanvasSnapshot=()=>{
   const summary={seen:next,connected:0,detachedNotReportedLost:0,lost:0,collected:0};
   for(const record of seen.values()){
    const el=record.ref.deref();
    if(!el)summary.collected++;
    else if(record.lost)summary.lost++;
    else if(el.isConnected)summary.connected++;
    else summary.detachedNotReportedLost++;
   }
   return summary;
  };
 },!fallback);
 main=await makePage();await main.goto(url,{waitUntil:'domcontentloaded'});
 const fixture=await step('legacy backup fixture + new independent practice start',async()=>{
  const startup=await main.evaluate(async fallback=>{
   const fixture=await import('/scripts/fixtures/gakuro-island-phase8-session.ts');
   return fixture.seedPhase8Session(localStorage,fallback);
  },fallback);
  const before=await tabsBytes(main);await go(main,'practice');
  await main.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.state.mode==='play',PRACTICE);
  assert.deepEqual((await tabsBytes(main)).slice(0,2),before.slice(0,2),'starting practice must not modify legacy/corrupt real slot');
  await main.reload({waitUntil:'domcontentloaded'});await go(main);
  await main.waitForFunction(key=>{try{return JSON.parse(localStorage.getItem(key))?.state.mode==='real';}catch{return false;}},KEY);
  assert.equal((await saved(main)).position.x,6);assert((await tabsBytes(main))[1]!=='broken{');
  return startup;
 });
 await step('map, wrong then correct problem, resume the same location',async()=>{
  await mapRound(main);await studyRound(main,true);
  if(!fallback)await main.locator('[data-island-renderer=webgl] canvas').first().waitFor();
  await sample(main,'baseline outside after study return');
 });
 await step('genuine coastal catch and museum donation',async()=>{
  const cast=main.locator('[data-island-waterline-fishing=waterline-rockpool]');
  const species=await main.evaluate(async key=>{
   const [engine,fishing,catalog]=await Promise.all([
    import('/src/mini-games/gakuro-island/engine.ts'),
    import('/src/mini-games/gakuro-island/fishing.ts'),
    import('/src/mini-games/gakuro-island/fishCatalog.ts'),
   ]);
   const state=engine.readIslandSave(localStorage.getItem(key));
   if(!state||fishing.waterlineFishingSpot(state)?.habitat!=='waterline-rockpool')
    throw Error('rocky-shore fishing fixture is not at the intended shore');
   return Object.fromEntries(fishing.fishInWater('sea',engine.getConditions(state),'waterline-rockpool')
    .map(id=>[id,catalog.FISH_CATALOG[id].names[0]]));
  },KEY);
  assert(Object.keys(species).length>0,'rocky-shore pool must contain a real catalog fish');
  const attempts=[];
  results.fishing={attempts,caught:null};
  let caughtCount=0;
  // Use the actual random species and bite clock. Slow software rendering can
  // miss a short bite; allow bounded real retries, recording all failed turns.
  for(let attempt=1;attempt<=3&&!caughtFish;attempt++){
   const before=await saved(main);
   await cast.evaluate(node=>{
    const field=node.closest('[data-island-phase=field]');
    if(!field)throw Error('fishing button outside the live game');
    const trace={sawCast:false,sawBite:false,clickedReel:false,settled:false,timedOut:false,notice:'',events:[]};
    window.phase8FishingTrace=trace;
    const start=performance.now(),stamp=(name)=>trace.events.push([name,Math.round(performance.now()-start)]);
    let timer;
    const finish=(timeout)=>{
     trace.notice=field.querySelector('.island-message')?.textContent?.trim()??'';
     trace.timedOut=timeout;
     trace.settled=!timeout;
     stamp(timeout?'observer timeout':'cast settled');
     observer.disconnect();
     clearTimeout(timer);
    };
    const observer=new MutationObserver(()=>{
     const signal=field.querySelector('[data-island-fishing]');
     if(signal&&!trace.sawCast){trace.sawCast=true;stamp('cast visible');}
     if(signal?.getAttribute('data-island-fishing')==='bite'&&!trace.sawBite){
      trace.sawBite=true;stamp('bite visible');
      const reel=field.querySelector('button.island-use');
      if(reel?.textContent?.trim()==='ひきあげる'){
       trace.clickedReel=true;stamp('native reel button clicked');reel.click();
      }
     }
     if(!signal&&trace.sawCast)finish(false);
    });
    observer.observe(field,{subtree:true,childList:true,attributes:true,attributeFilter:['data-island-fishing']});
    timer=setTimeout(()=>finish(true),12000);
   });
   await cast.click();
   const traceHandle=await main.waitForFunction(()=>{
    const value=window.phase8FishingTrace;
    return value&&(value.settled||value.timedOut)?value:false;
   },undefined,{timeout:17000});
   const trace=await traceHandle.jsonValue();
   await traceHandle.dispose();
   attempts.push({attempt,...trace});
   console.log('ROCKY_SHORE '+JSON.stringify(attempts.at(-1)));
   const next=await saved(main);
   assert.deepEqual(next.position,before.position,'real shore cast and reel keep the same spot');
   assert(trace.sawCast&&trace.settled,'cast must appear and settle; see the recorded fishing trace');
   const changes=(oldValue,newValue)=>[...new Set([...Object.keys(oldValue??{}),...Object.keys(newValue??{})])]
    .filter(id=>(oldValue?.[id]??0)!==(newValue?.[id]??0));
   const newEntries=changes(before.fishLog,next.fishLog);
   const newItems=changes(before.inventory,next.inventory);
   if(!newEntries.length){
    assert.deepEqual(newItems,[],'a missed bite does not add or remove items');
    assert.match(trace.notice,/早すぎた|魚が逃げた/,'retry only a visible outcome of a genuine missed bite');
    continue;
   }
   assert.equal(newEntries.length,1,'exactly one catalog fish was registered');
   const id=newEntries[0];
   assert(Object.hasOwn(species,id),'the fish must be in the genuine rocky-shore catalog pool');
   assert.deepEqual(newItems,[id],'exactly the catalog fish was added to inventory');
   assert(trace.sawBite&&trace.clickedReel,'catch must follow the visible bite and live Reel button');
   assert(trace.notice.includes('つれた！')&&trace.notice.includes(species[id]),'the game confirms the actual catalog fish');
   assert.equal(before.fishDonations[id],undefined,'fixture must not already have a donation for the caught species');
   assert.equal(before.inventory[id]??0,0,'no preseeded inventory can satisfy the receipt');
   assert.equal(before.fishLog[id]??0,0,'no preseeded discovery can satisfy the receipt');
   assert.equal(next.inventory[id],1);
   assert.equal(next.fishLog[id],1);
   caughtFish=id;
   caughtCount=next.fishLog[id];
   results.fishing.caught={id,name:species[id],attempt};
  }
  assert(caughtFish,'three live rocky-shore attempts ended without a real catch');
  await walkToIslandFacility(main,'facility-museum',{avoidHarbor:true});
  const door=entry(main,'facility-museum'),museum=main.locator('[data-island-museum]');
  if(!await museum.isVisible())await door.click();
  await button(museum,'魚の水族館').click();await button(museum,'寄贈カウンター').press('Enter');
  await museum.locator('[data-museum-donate="'+caughtFish+'"]').press('Enter');
  await button(museum,'展示室に戻る').press('Enter');
  const after=await saved(main);
  assert.equal(after.inventory[caughtFish],0);
  assert.equal(after.fishDonations[caughtFish],true);
  assert.equal(after.fishLog[caughtFish],caughtCount);
  await shot('caught-and-donated');
  await leavePanel(main,'島へ出る');
 });
 await step('500-item bounded catalog; quote, deliberate quota exception, then real purchase',async()=>{
  await openShop(main);
  const q=shop(main),display=q.locator('[data-clothes-pick]:not([data-clothes-pick=none])');
  assert.equal(await q.locator('[data-clothes-results]').getAttribute('data-clothes-results'),'500');
  assert((await display.count())<=32,'no full 500 item DOM list');
  await q.locator('[data-clothes-page-next]').click();assert.equal(await q.locator('[data-clothes-page]').getAttribute('data-clothes-page'),'2');
  const price=await pickLook(main,purchased,fixture.labels[purchased]),before=money(await saved(main));
  await main.evaluate(({key,id})=>{
   const original=Storage.prototype.setItem;
   window.undoPhase8Quota=()=>{Storage.prototype.setItem=original;};
   Storage.prototype.setItem=function(k,v){
    if(this===localStorage&&k===key&&JSON.parse(v).state.clothesWardrobe?.wear===id)throw new DOMException('test only','QuotaExceededError');
    return original.call(this,k,v);
   };
  },{key:KEY,id:purchased});
  try{await confirm(main,'save-failed');assert.deepEqual(money(await saved(main)),before);}
  finally{await main.evaluate(()=>window.undoPhase8Quota?.());}
  await confirm(main,'bought');
  const bought=await saved(main);
  assert.equal(bought.coins,before.coins-price);assert.equal(bought.clothesWardrobe.wear,purchased);await shot('purchased');
  await leavePanel(main,'外へ出る');
 });
 await step('second real tab purchase; first stale quote cannot overwrite it',async()=>{
  await openShop(main);await pickLook(main,stale,fixture.labels[stale]);
  let another;
  try{
   another=await makePage();await another.goto(url,{waitUntil:'domcontentloaded'});await go(another);
   await openShop(another);const price=await pickLook(another,rival,fixture.labels[rival]),before=await saved(another);
   await confirm(another,'bought');
   const authority=await saved(another);
   assert.equal(authority.coins,before.coins-price);assert.equal(authority.clothesWardrobe.wear,rival);
   await main.bringToFront();await confirm(main,'stale');
   assert.deepEqual(money(await saved(main)),money(authority),'a stale tab cannot debit or overwrite the newer wardrobe');
  }finally{await another?.close();}
  await main.reload({waitUntil:'domcontentloaded'});await go(main);
  const after=await saved(main);
  assert.equal(after.clothesWardrobe.wear,rival);assert(after.clothesWardrobe.owned.includes(purchased));
  assert(!after.clothesWardrobe.owned.includes(stale));assert.equal(after.fishDonations[caughtFish],true);assert.equal(after.fishLog[caughtFish],1);assert.equal(after.inventory[caughtFish],0);
  const practice=JSON.parse((await tabsBytes(main))[2]).state;assert.equal(practice.mode,'play');assert(!practice.clothesWardrobe);
 });
 await sample(main,'after concurrent save and reload');
 if(duration)await step('wall-clock active play cycles (not synthetic clock advance)',async()=>{
  const soakBegin=wall.now(),until=soakBegin+60_000*duration;
  let cycles=0;const economy=money(await saved(main));
  do{
   await mapRound(main);await studyRound(main,false);await openShop(main);
   await pickLook(main,purchased,fixture.labels[purchased]);
   await leavePanel(main,'外へ出る');cycles++;
   if(cycles===1||cycles%3===0)await sample(main,'active round '+cycles);
   assert.deepEqual(money(await saved(main)),economy,'opening practice panels does not re-award or debit');
   await new Promise(resolve=>setTimeout(resolve,Math.min(2500,Math.max(0,until-wall.now()))));
  }while(wall.now()<until);
  results.active={cycles,actualElapsedMs:Math.round(wall.now()-soakBegin),noFastForward:true};
  await main.reload({waitUntil:'domcontentloaded'});await go(main);assert.deepEqual(money(await saved(main)),economy);
 });
 if(duration)await step('return to Island title and continue with the same save after sustained play',async()=>{
  const before=money(await saved(main));
  await button(main,'島のタイトルへ').click();
  await button(main,/つづきから/).waitFor();
  assert.equal(await main.locator('[data-island-phase=field]').count(),0);
  await button(main,/つづきから/).click();
  await field(main).waitFor();
  assert.deepEqual(money(await saved(main)),before);
  await sample(main,'active save resumed after title');
 });
 assert(results.measurements.every(item=>item.renderer===(fallback?'2d':'webgl')),'every sampled outdoor frame must belong to the requested renderer');
 assert.deepEqual(results.errors,[],'unhandled browser exceptions');
 results.ok=true;
}catch(error){
 results.ok=false;results.failure={stage:stageName,message:String(error)};
 if(main)await main.screenshot({path:join(output,'failure.png'),timeout:8000}).catch(()=>{});
 throw error;
}finally{
 results.actualWallMs=Math.round(wall.now()-starting);
 await writeFile(join(output,'results.json'),JSON.stringify(results,null,2));
 console.log('Phase 8 browser QA evidence: '+output);
 await browser?.close();await vite?.close();
}
