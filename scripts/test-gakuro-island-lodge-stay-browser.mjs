import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const dir=await mkdtemp(join(tmpdir(),'lodge-build-ui-'));
const route='/gakuro-island-lodge-build-test';
const proof=process.env.LODGE_STAY_UI_SHOTS;
const modelOnly=process.env.LODGE_STAY_POSTCARD_MODEL_ONLY==='1';
const verifyModel=process.env.LODGE_STAY_VERIFY_BOOK_MODEL==='1'||modelOnly;
const today=new Date('2026-11-23T04:00:00Z');
const tomorrow=new Date('2026-11-24T04:00:00Z');
const yesterday=new Date('2026-11-22T04:00:00Z');
const dayThree=new Date('2026-11-25T04:00:00Z');
if(proof)await mkdir(proof,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(dir,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'lodge-build-ui',configureServer(server){server.middlewares.use(route,async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await server.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const filter=process.env.LODGE_BUILD_UI_CASE?.split(',');
 for(const [variant,width,height] of [['built',1280,800],['built',390,844],['built',844,390],['none',390,844],['blocked',1280,800]]){
  if(filter&&!filter.includes(variant+'-'+width)&&!filter.includes(variant))continue;
  const touch=width<900,locale=width===844?'hi':touch?'en':'ja',ja=locale==='ja';
  const L=(j,e,h=e)=>ja?j:locale==='hi'?h:e;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Asia/Tokyo',locale:locale==='en'?'en-US':'ja-JP'});
  const guest=page.locator('[data-island-lodge-stay]');
  const guestbook=page.locator('[data-island-lodge-guestbook]');
  const press=locator=>touch?locator.tap():locator.click();
  let bookFetches=0,postcardFetches=0;
  page.on('request',q=>{if(q.url().includes('/island-hotel-guestbook.glb'))bookFetches++;
   if(q.url().includes('/island-seaside-postcard-display.glb'))postcardFetches++;});
  page.setDefaultTimeout(45000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const orig=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(window.__rejectLodgePostcard&&k==='gakuro-island-save-v1'&&JSON.parse(v).state?.lodgeSouvenir)throw new DOMException('test postcard denied','QuotaExceededError');
    if(window.__rejectLodgeStay&&k==='gakuro-island-save-v1'&&JSON.parse(v).state?.lodgeStay)throw new DOMException('test stay denied','QuotaExceededError');
    if(window.__rejectLodgeBuild&&k==='gakuro-island-save-v1'&&JSON.parse(v).state?.lodgeConstruction)throw new DOMException('test write denied','QuotaExceededError');
    return orig.call(this,k,v);
   };
  });
  await page.clock.setFixedTime(today);
  await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+route+'?lang='+locale);

  if(verifyModel)await page.evaluate(()=>localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal'));
  await page.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor();
  const plan=await page.evaluate(async ({variant,modelOnly})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const p=await import('/src/mini-games/gakuro-island/islandLodgePlacement.ts');
   const c=await import('/src/mini-games/gakuro-island/islandLodgeConstruction.ts');
   const s=e.createIsland({mode:'real',seed:variant==='none'?'clover-shores':'ribbon-river',name:'Test island',playerName:'Traveler'});
   const world=e.getIsland(s.seed),hall=world.entities.find(p=>p.id==='hall');
   const atHall=world.tiles.find(t=>e.canWalk(world,t)&&Math.abs(t.x-hall.x)+Math.abs(t.z-hall.z)<=1);
   const state={...s,position:{x:atHall.x,z:atHall.z}};
   const survey=p.planIslandLodgePlacement(state);
   if(variant==='none'){
    if(survey.code!=='no-site')throw Error('no-site fixture mismatch');
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));return null;
   }
   if(survey.code!=='placeable')throw Error(survey.code);
   const {origin,front,footprint,hallRoute}=survey.plan;
   const initial={...state,lodgeBookmark:origin};
   if(variant==='blocked'){
    const candidate=c.prepareIslandLodgeConstruction(initial,{owner:state,expectedOrigin:origin});
    if(candidate.code!=='ready')throw Error(candidate.code);
    const tile=footprint[0];
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave({...candidate.state,customPaths:{[tile.x+','+tile.z]:'dirt'}}));
   }else if(modelOnly){
    const candidate=c.prepareIslandLodgeConstruction(initial,{owner:state,expectedOrigin:origin});
    if(candidate.code!=='ready')throw Error(candidate.code);
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(candidate.state));
   }else localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(initial));
   return {origin,front,footprint,hallRoute};
  },{variant,modelOnly});
  const enter=async()=>{
   await press(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const entry=page.locator('[data-island-problem-entry]');
   await press(entry.getByRole('button',{name:L('計算','Math','けいさん'),exact:true}));
   await press(entry.getByRole('button',{name:L(/1(?:けた|ケタ)のたし算/,/Math G1: Addition and Subtraction/i,/1(?:けた|ケタ)の *たし(?:算|ざん)/)}).first());
   await press(entry.getByRole('button',{name:L('この条件で開始','Start with These Settings',/この\s*じょうけんで\s*(?:はじめる|かいし)/),exact:true}));
   await press(page.getByRole('button',{name:L(/つづきから/,/Continue/,/つづきから/)}));
   await page.locator('[data-island-phase=field]').waitFor();
  };
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
  await enter();
  if(!modelOnly||variant!=='built'){
  await press(page.getByRole('button',{name:L('工作台を開く','Open workshop','こうさくだいを ひらく'),exact:true}));
  await press(page.locator('[data-island-open-lodge-site]'));
  }
  const request=page.locator('[data-island-lodge-build=request]'),confirm=page.locator('[data-island-lodge-build=confirm]');
  if(variant!=='built'){
   await page.locator(variant==='none'?'[data-island-lodge-site=unavailable]':'[data-island-lodge-blocked]').waitFor();
   assert.equal(await request.count(),0);
   await press(page.locator('[data-island-lodge-back]'));
   await press(page.locator('[data-island-open-lodge]'));
   await page.locator('[data-island-lodge=reception]').waitFor();
   assert.equal(await guest.count(),0,'the guide hall preview may not accept a real guest stay');
   assert.equal(await guestbook.count(),0,'the guide hall does not show the actual guestbook');
  }else{
   if(!modelOnly){
   assert.equal((await read()).lodgeConstruction,undefined,'own bookmarked old save never builds automatically');
   const before=await read();
   await press(request);
   await press(page.locator('[data-island-lodge-build=cancel]'));
   assert.equal((await read()).lodgeConstruction,undefined);
   assert.equal(await confirm.count(),0);
   if(!touch){
    await press(request);
    const persistedOriginal=await page.evaluate(({x,z})=>{
     const k='gakuro-island-save-v1',raw=localStorage.getItem(k),existing=JSON.parse(raw);
     existing.state.customPaths={...existing.state.customPaths,[x+','+z]:'dirt'};
     localStorage.setItem(k,JSON.stringify(existing));
     return raw;
    },plan.footprint[0]);
    await press(confirm);
    await page.locator('[data-island-lodge-build-status=save-failed]').waitFor();
    assert.equal((await read()).lodgeConstruction,undefined,'a stale editor change may not be overwritten by construction');
    assert.equal((await read()).customPaths[plan.footprint[0].x+','+plan.footprint[0].z],'dirt');
    await page.evaluate(raw=>localStorage.setItem('gakuro-island-save-v1',raw),persistedOriginal);
    await press(page.locator('[data-island-lodge-build=cancel]'));
   }
   await page.evaluate(()=>{window.__rejectLodgeBuild=true;});
   await press(request);await press(confirm);
   await page.locator('[data-island-lodge-build-status=save-failed]').waitFor();
   assert.equal((await read()).lodgeConstruction,undefined);
   assert.equal(await page.locator('[data-island-lodge-built]').count(),0);
   await page.evaluate(()=>{window.__rejectLodgeBuild=false;});
   await press(confirm);
   await page.locator('[data-island-lodge-built]').waitFor();
   assert.equal(await request.count(),0);
   const after=await read();
   assert.deepEqual(after.lodgeConstruction,{version:1,origin:plan.origin});
   for(const field of ['inventory','coins','energy','position','lodgeBookmark'])assert.deepEqual(after[field],before[field]);
   await page.reload({waitUntil:'domcontentloaded',timeout:120000});await enter();
   }
   const saved=await read();
   assert.deepEqual(saved.lodgeConstruction,{version:1,origin:plan.origin});
   const key=p=>p.x+','+p.z;
   const path=await page.evaluate(async ({start,goal,cells})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
    const key=p=>p.x+','+p.z;
    const blocked=new Set(cells.map(key));
    const queue=[{p:start,path:[]}],seen=new Set([key(start)]);
    for(let i=0;i<queue.length;i++){
     const {p,path}=queue[i];
     if(key(p)===key(goal))return path;
     for(const [name,dx,dz] of [['ArrowUp',0,-1],['ArrowRight',1,0],['ArrowDown',0,1],['ArrowLeft',-1,0]]){
      const n={x:p.x+dx,z:p.z+dz},id=key(n);
      if(!seen.has(id)&&e.canStepIslandSurface(state,p,n,c=>blocked.has(key(c)))){
       seen.add(id);queue.push({p:n,path:[...path,[name,id]]});
      }
     }
    }
    return null;
   },{start:saved.position,goal:plan.front,cells:plan.footprint});
   assert.ok(path?.length,'verified hall-to-front path');
   const field=page.locator('[data-island-phase=field]');
   for(const [control,cell] of path){
    assert.equal(await page.locator('[data-island-lodge-entrance]').count(),0,'entry never appears outside the front tile');
    await page.keyboard.press(control);
    await page.waitForFunction(cell=>document.querySelector('[data-island-phase=field]').getAttribute('data-island-position')===cell,cell);
   }
   const entrance=page.locator('[data-island-lodge-entrance]');
   assert.equal(await field.getAttribute('data-island-position'),key(plan.front));
   await page.keyboard.press('ArrowUp');
   assert.equal(await field.getAttribute('data-island-position'),key(plan.front));
   assert.equal(bookFetches+postcardFetches,0,'no optional models before entering the actual lodge');
   if(touch)await entrance.tap();else await page.keyboard.press('e');
   await page.locator('[data-island-lodge=reception]').waitFor();
   if(verifyModel){
     await page.locator('[data-island-lodge-guestbook-model=ready]').waitFor({timeout:80000});
     await page.locator('[data-island-lodge-postcard-model=ready]').waitFor({timeout:80000});
     assert.equal(bookFetches,1);assert.equal(postcardFetches,1);
   }
   const stayRequest=page.locator('[data-island-lodge-stay-request]');
   const stayCancel=page.locator('[data-island-lodge-stay-cancel]');
   const stayConfirm=page.locator('[data-island-lodge-stay-confirm]');
   const postcard=page.locator('[data-island-lodge-souvenir-claim]');
   assert.equal(await postcard.count(),0,'postcard cannot be claimed before saved stay');
   const wood=page.locator('[data-island-lodge-stay-choice=woodland]');
   const lamp=page.locator('[data-island-lodge-stay-choice=lamplight]');
   const failed=page.locator('[data-island-lodge-stay-error=save-failed]');
   const desk=page.locator('[data-island-lodge=reception]');
   const reenter=async()=>{
     await entrance.waitFor();
     if(touch)await entrance.tap();else await page.keyboard.press('e');
     await desk.waitFor();
   };
   const untouched=async(state,reference)=>{
     for(const field of ['inventory','coins','energy','friendships','lodgeConstruction','homeFurnishings','customPaths','residentMail','residentErrands'])assert.deepEqual(state[field],reference[field],field);
   };
   await page.locator('[data-island-lodge-stay=available]').waitFor();
   assert.equal((await read()).lodgeStay,undefined,'construction and entry do not record a visit');
   await press(wood);await press(stayRequest);await press(stayCancel);
   assert.equal(await stayConfirm.count(),0);
   assert.equal((await read()).lodgeStay,undefined,'cancel does not record a visit');
   if(!touch&&!modelOnly){
     await press(wood);await press(stayRequest);
     const original=await page.evaluate(()=>{
       const k='gakuro-island-save-v1',original=localStorage.getItem(k),save=JSON.parse(original);
       save.state.lodgeStay={day:1,theme:'lamplight'};
       localStorage.setItem(k,JSON.stringify(save));
       return original;
     });
     await press(stayConfirm);
     await page.locator('[data-island-lodge-stay-error=save-failed],[data-island-lodge-stay-error=stale]').waitFor();
     assert.deepEqual((await read()).lodgeStay,{day:1,theme:'lamplight'});
     await page.waitForTimeout(3800);
     assert.deepEqual((await read()).lodgeStay,{day:1,theme:'lamplight'},'ordinary autosave also protects a competing stay');
     await page.evaluate(original=>localStorage.setItem('gakuro-island-save-v1',original),original);
     if(await stayCancel.count())await press(stayCancel);
   }
   await press(wood);await press(stayRequest);
   await page.evaluate(()=>{ window.__rejectLodgeStay=true; });
   await press(stayConfirm);await failed.waitFor();
   assert.equal((await read()).lodgeStay,undefined);
   assert.equal(await page.locator('[data-island-lodge-stayed]').count(),0);
   await page.evaluate(()=>{ window.__rejectLodgeStay=false; });
   await press(stayConfirm);
   await page.locator('[data-island-lodge-stayed=woodland]').waitFor();
   await page.locator('[data-island-lodge-daily-guest=haru] [data-island-lodge-stay-feedback=alternative]').waitFor();
   assert.deepEqual((await read()).lodgeStay,{day:1,theme:'woodland'});
   assert.deepEqual((await read()).lodgeStayHistory,[{day:1,theme:'woodland'}]);
   await page.evaluate(()=>{window.__rejectLodgePostcard=true;});
   await press(postcard);
   await page.locator('[data-island-lodge-souvenir-error=save-failed]').waitFor();
   assert.equal((await read()).lodgeSouvenir,undefined);
   assert.deepEqual((await read()).lodgeStayHistory,[{day:1,theme:'woodland'}]);
   await page.evaluate(()=>{window.__rejectLodgePostcard=false;});
   await press(postcard);
   await page.locator('[data-island-lodge-souvenir=owned]').waitFor();
   if(modelOnly){
    if(proof)await desk.screenshot({path:join(proof,'island-lodge-collected-postcard-model-ja.png'),timeout:90000});
    await press(page.locator('[data-island-lodge-room]'));
    await page.locator('[data-island-lodge=room]').waitFor();
    assert.equal(await page.locator('[data-island-lodge-souvenir=owned]').count(),0);
    assert.equal(await page.locator('[data-island-lodge-postcard-model]').count(),0);
    assert.equal(postcardFetches,1,'room does not request the postcard model');
    await press(page.locator('[data-island-lodge-back]'));await desk.waitFor();
    await page.locator('[data-island-lodge-postcard-model=ready]').waitFor({timeout:80000});
    await press(desk.locator('[data-island-lodge-back]'));await entrance.waitFor();
    assert.equal(await page.locator('[data-island-lodge-postcard-model]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS existing 3D lodge, actual postcard claim and room cleanup',variant,width,height);
    await page.close();continue;
   }
   assert.equal((await read()).lodgeSouvenir,'seaside-postcard');
   assert.equal(await postcard.count(),0);
   await press(guestbook.locator('summary'));
   await guestbook.locator('[data-island-lodge-guestbook-row="1"][data-island-lodge-guestbook-guest=haru]').waitFor();
   await press(guestbook.locator('summary'));
   await untouched(await read(),saved);
   assert.equal(await stayConfirm.count(),0,'no same-day duplicate');
   assert.equal(await stayRequest.count(),0,'no same-day duplicate request');
   if(proof)await desk.screenshot({path:join(proof,'island-lodge-haru-'+locale+'-'+width+'.png'),timeout:90000});
   await press(desk.locator('[data-island-lodge-back]'));await reenter();
   await page.locator('[data-island-lodge-stayed=woodland]').waitFor();
   assert.equal(await stayRequest.count(),0);
   // Legacy saves with only lodgeStay must still show Haru in the guestbook.
   await page.evaluate(()=>{
    const key='gakuro-island-save-v1',saved=JSON.parse(localStorage.getItem(key));
    delete saved.state.lodgeStayHistory;
    localStorage.setItem(key,JSON.stringify(saved));
   });
   await page.reload({waitUntil:'domcontentloaded',timeout:120000});await enter();await reenter();
   await press(guestbook.locator('summary'));
   await guestbook.locator('[data-island-lodge-guestbook-row="1"][data-island-lodge-guestbook-guest=haru]').waitFor();
   await page.locator('[data-island-lodge-souvenir=owned]').waitFor();
   await page.locator('[data-island-lodge-stayed=woodland]').waitFor();
   assert.equal(await stayRequest.count(),0);
   assert.equal(await field.getAttribute('data-island-position'),key(plan.front));
   if(!touch){
     const primaryBeforeOther=await page.evaluate(async()=>{
       const e=await import('/src/mini-games/gakuro-island/engine.ts');
       const raw=localStorage.getItem(e.ISLAND_SAVE_KEY);
       const replacement=e.createIsland({mode:'real',seed:'clover-shores',name:'New island',playerName:'Traveler'});
       localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(replacement));
       return raw;
     });
     await page.waitForTimeout(3800);
     assert.equal((await read()).seed,'clover-shores','previous tab with a guest record cannot replace a newer island');
     await page.evaluate(original=>localStorage.setItem('gakuro-island-save-v1',original),primaryBeforeOther);
     await page.clock.setFixedTime(tomorrow);
     await page.locator('[data-island-lodge-stay=available]').waitFor();
     const newGuest=await guest.getAttribute('data-island-lodge-daily-guest');
     assert(['komore','minamo'].includes(newGuest),'second day has a different traveler');
     const clue=page.locator('[data-island-lodge-stay-clue]');
     assert.ok(await clue.textContent());
     assert.equal((await read()).lodgeStay.day,1,'viewing the next traveler does not advance the stored record');
     if(proof)await desk.screenshot({path:join(proof,'island-lodge-next-traveler-'+newGuest+'-ja.png'),timeout:90000});
     await press(desk.locator('[data-island-lodge-back]'));await reenter();
     assert.equal(await guest.getAttribute('data-island-lodge-daily-guest'),newGuest,'no reroll after reopening');
     await page.reload({waitUntil:'domcontentloaded',timeout:120000});await enter();await reenter();
     assert.equal(await guest.getAttribute('data-island-lodge-daily-guest'),newGuest,'no reroll after reload');
     await press(lamp);await press(stayRequest);await press(stayConfirm);
     await page.locator('[data-island-lodge-stayed=lamplight]').waitFor();
     assert.deepEqual((await read()).lodgeStay,{day:2,theme:'lamplight',guestId:newGuest});
     assert.equal((await read()).lodgeSouvenir,'seaside-postcard');
     assert.equal(await postcard.count(),0,'later visits never grant a duplicate');
     assert.deepEqual((await read()).lodgeStayHistory,[{day:2,theme:'lamplight',guestId:newGuest},{day:1,theme:'woodland'}]);
     if(await guestbook.getAttribute('open')===null)await press(guestbook.locator('summary'));
     await guestbook.locator('[data-island-lodge-guestbook-row="2"]').waitFor();
     assert.equal(await guestbook.locator('[data-island-lodge-guestbook-row]').count(),2);
     await page.locator('[data-island-lodge-stay-feedback="'+(newGuest==='minamo'?'preferred':'alternative')+'"]').waitFor();
     const day2=await read();
     if(proof&&verifyModel){
       const disclosure=desk.locator('details[data-island-lodge-guestbook]');
       if(await disclosure.getAttribute('open')===null)await press(disclosure.locator('summary'));
       await page.locator('[data-island-lodge-guestbook-model=ready]').waitFor({timeout:80000});
       await desk.screenshot({path:join(proof,'island-lodge-guestbook-with-3d-ja.png'),timeout:90000});
     }
     if(proof)await desk.screenshot({path:join(proof,'island-lodge-traveler-result-'+newGuest+'-ja.png'),timeout:90000});
     await page.reload({waitUntil:'domcontentloaded',timeout:120000});await enter();await reenter();
     await page.locator('[data-island-lodge-stayed=lamplight]').waitFor();
     assert.equal(await guest.getAttribute('data-island-lodge-daily-guest'),newGuest,'the saved identity is restored');
     await page.clock.setFixedTime(dayThree);
     await page.locator('[data-island-lodge-stay=available]').waitFor();
     assert.equal(await guest.getAttribute('data-island-lodge-daily-guest'),newGuest==='minamo'?'komore':'minamo','third day visits are distinct');
     assert.deepEqual((await read()).lodgeStay,day2.lodgeStay);
     await page.clock.setFixedTime(yesterday);
     await page.locator('[data-island-lodge-stay=rollback]').waitFor();
     assert.equal(await stayRequest.count(),0,'clock rollback does not reopen a recorded day');
     assert.deepEqual((await read()).lodgeStay,day2.lodgeStay);
     await untouched(await read(),saved);
   }

   await press(page.locator('[data-island-lodge-room]'));
   await page.locator('[data-island-lodge=room]').waitFor();
   await press(page.locator('[data-island-lodge-back]'));
   await press(page.locator('[data-island-lodge-back]'));
   await entrance.waitFor();
   assert.equal(await field.getAttribute('data-island-position'),key(plan.front));
   if(!touch){
     await page.reload({waitUntil:'domcontentloaded',timeout:120000});await press(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
     const entry=page.locator('[data-island-problem-entry]');
     await press(entry.getByRole('button',{name:'計算',exact:true}));
     await press(entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
     await press(entry.getByRole('button',{name:'この条件で開始',exact:true}));
     await press(page.getByRole('button',{name:'はじめから',exact:true}));
     await press(page.getByRole('button',{name:'島へ出発',exact:true}));
     assert.equal((await read()).lodgeStay.day,2,'unconfirmed reset must leave the stay intact');
     await press(page.getByRole('button',{name:'新しい島に置き換える',exact:true}));
     await field.waitFor();
     assert.equal((await read()).lodgeStay,undefined,'confirmed current-slot reset may start a new island');
   }
  }
  if(!verifyModel||variant!=='built')assert.equal(bookFetches+postcardFetches,0,'fallback or guide must not request optional assets');
  assert.deepEqual(errors,[]);
  console.log('PASS lodge stay independent acceptance',variant,width,height);
  await page.close();
 }
 console.log('Island lodge stay independent acceptance passed');
}finally{await browser?.close();await vite?.close();await rm(dir,{recursive:true,force:true});}
