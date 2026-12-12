import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-observation-'));
await mkdir(output,{recursive:true});
const fixture='/museum-observation',saveKey='gakuro-island-save-v1';
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-museum-observation',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
 await vite.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
 const ja={lang:'ja',math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,continued:/つづきから/,
  workshop:'工作台を開く',museum:'博物館に入る',sea:'海の幸展示室',inspect:'展示を調べる',leave:'島へ出る',observed:'観察済み',failed:/観察を保存できません/,choice:'tips',width:1200,height:760};
 const specs=[
  {...ja,donated:false,width:1024},
  {...ja,donated:true},
  {lang:'en',math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,continued:/Continue/,
   workshop:'Open workshop',museum:'Enter museum',sea:'Sea life gallery',inspect:'Inspect exhibit',leave:'Leave museum',observed:'Observed',choice:'center',width:390,height:844,donated:true},
  {lang:'hi',math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,continued:/つづきから/,
   workshop:'こうさくだいを ひらく',museum:'はくぶつかんに はいる',sea:'うみの さち てんじしつ',inspect:'てんじを しらべる',leave:'しまへ でる',observed:'かんさつしたよ',choice:'gaps',width:844,height:390,donated:true},
  {lang:'hi',math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,continued:/つづきから/,
   workshop:'こうさくだいを ひらく',museum:'はくぶつかんに はいる',sea:'うみの さち てんじしつ',inspect:'てんじを しらべる',leave:'しまへ でる',observed:'かんさつしたよ',choice:'gaps',width:568,height:320,donated:true,compact:'landscape'},
  {lang:'en',math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,continued:/Continue/,
   workshop:'Open workshop',museum:'Enter museum',sea:'Sea life gallery',inspect:'Inspect exhibit',leave:'Leave museum',observed:'Observed',choice:'center',width:320,height:568,donated:true,compact:'portrait'},
 ];
 for(const spec of specs){
  if(process.env.MUSEUM_CASE&&(spec.compact??spec.lang)!==process.env.MUSEUM_CASE)continue;
  const context=await browser.newContext({viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja',locale:spec.lang==='en'?'en-US':'ja-JP'});
  const errors=[];let page;
  try{
   const noon=new Date(2026,11,5,12).valueOf();
   const open=async()=>{
    await page?.close();page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(38000);await page.clock.setFixedTime(noon);
    await page.goto(url+'?lang='+spec.lang,{waitUntil:'commit'});await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').waitFor();
   };
   await open();
   await page.evaluate(async({donated,saveKey,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた',avatar:'magic-minato'});
    const world=e.getIslandForState(state);
    state.position=e.islandFacilityDoor(world,'facility-museum');
    if(!state.position)throw Error('Could not find a walkable hall tile');
    state.seaDonations=donated?{seaStar:true}:{manilaClam:true};state.inventory.seaStar=1;
    state.energy=13;state.coins=17;state.seaLog={seaStar:3};
    localStorage.setItem(saveKey,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
   },{donated:spec.donated,saveKey,low:spec.lang==='hi'||!!spec.compact});
   await open();
   const b=name=>page.getByRole('button',{name,exact:typeof name==='string'});
   const enter=async()=>{
    await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
    const p=page.locator('[data-island-problem-entry]');
    await p.getByRole('button',{name:spec.math,exact:true}).click();
    await p.getByRole('button',{name:spec.unit}).first().click();
    await p.getByRole('button',{name:spec.start}).click();
    await b(spec.continued).click();
   };
   const inspect=async()=>{
    await page.locator('[data-island-facility-entry=facility-museum]').click();
    const hall=page.locator('[data-island-museum]');await hall.waitFor();
    // Entering the museum is a real first play action. Let its normal autosave
    // finish before comparing the complete stable save across the guide UI.
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.residentProgression?.playedDays===1,saveKey);
    const savedContent=()=>page.evaluate(key=>{
     const {state}=JSON.parse(localStorage.getItem(key));
     // Wall clock autosave and canonicalizing the fixture's position may run while the guide is open.
     const {clockMinutes,seasonalPickups,position,...stable}=state;
     return {...stable,position:{x:position.x,z:position.z}};
    },saveKey);
    const startSave=await savedContent();
    const use=loc=>spec.lang==='ja'?loc.click():loc.tap();
    const staff=hall.locator('[data-museum-tour-open]');
    await staff.waitFor();
    const from=await hall.getAttribute('data-museum-position');
    if(process.env.QA_OUTPUT&&spec.lang==='ja'&&spec.donated){
     await hall.locator('[data-island-room-avatar-style=model]').waitFor();
     await page.screenshot({path:join(output,'phase4-museum-staff-ja.png')});
    }
    await use(staff);const tour=page.locator('[data-facility-inspection][open]');
    const feature=tour.locator('[data-museum-tour-feature=sea]');
    await feature.waitFor();
    await page.keyboard.press('ArrowRight');
    assert.equal(await hall.getAttribute('data-museum-position'),from);
    assert.deepEqual(await savedContent(),startSave);
    if(process.env.QA_OUTPUT&&spec.lang==='ja'&&spec.donated)await page.screenshot({path:join(output,'phase4-museum-tour-ja.png')});
    await use(tour.locator('[data-island-service-close]'));
    await tour.waitFor({state:'hidden'});
    assert.equal(await hall.getAttribute('data-museum-position'),from);
    await use(staff);
    await use(tour.locator('[data-museum-tour-visit]'));
    await hall.and(page.locator('[data-museum-room=sea]')).waitFor();
    await tour.waitFor({state:'hidden'});
    assert.equal(await hall.getAttribute('data-museum-position'),'4.000,6.000');
    assert.deepEqual(await savedContent(),startSave);
    await use(hall.locator('.island-museum-rooms button').first());
    await hall.and(page.locator('[data-museum-room=fossil]')).waitFor();
    await page.clock.setFixedTime(noon+6*3_600_000);
    await page.locator('[data-museum-keeper=away]').waitFor();
    assert.equal(await staff.count(),0);
    // Ordinary guide and donations remain available outside staff hours.
    const opener=hall.locator('[data-museum-guide-open]');
    await (spec.lang==='ja'?opener.click():opener.tap());
    const guide=hall.locator('[data-museum-guide]');
    await guide.waitFor();await guide.getByRole('heading').evaluate(el=>{if(el!==document.activeElement)throw Error('Guide heading did not receive focus');});
    assert.equal(await guide.locator('[data-museum-guide-room]').count(),4);
    const seaGuide=guide.locator('[data-museum-guide-room=sea]');
    assert.equal(await seaGuide.locator('[data-museum-guide-displayed]').textContent(),'1');
    assert.equal(await seaGuide.locator('[data-museum-guide-donatable]').textContent(),spec.donated?'0':'1');
    const visit=seaGuide.locator('[data-museum-guide-visit]');
    const hit=await visit.boundingBox();assert(hit&&hit.height>=44);
    if(process.env.QA_OUTPUT){await visit.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'phase4-museum-guide-'+spec.lang+'.png')});}
    await (spec.lang==='ja'?visit.click():visit.tap());
    await guide.waitFor({state:'detached'});
    await hall.and(page.locator('[data-museum-room=sea]')).waitFor();
    await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-museum-guide-open'));
    assert.deepEqual(await savedContent(),startSave);
    assert.equal(await b(spec.inspect).count(),0,'walk beside the actual display first');
    assert.equal(await hall.getAttribute('data-museum-position'),'4.000,6.000');
    // The sea room's main aisle and branching strip are clear of cabinets.
    const move=async(code,axis,threshold)=>{
     await page.keyboard.down(code);
     try{await page.waitForFunction(({axis,threshold})=>{
      const value=document.querySelector('[data-island-museum]')?.dataset.museumPosition;
      return value&&Number(value.split(',')[axis])<=threshold;
     },{axis,threshold});}finally{await page.keyboard.up(code);}
    };
    await move('w',1,4.535);
    await move('a',0,1.92);
    if(spec.compact){
     // Opening via keyboard does not implicitly scroll the touch control into view.
     await hall.evaluate(el=>{el.closest('[data-island-interior=museum]').scrollTop=0;});
     await page.keyboard.press('e');
    }else await b(spec.inspect).click();
   };
   const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
   await enter();await inspect();
   const card=()=>page.locator('[data-museum-observation]');
   if(!spec.donated){
    await page.locator('[data-museum-inspected=manilaClam]').waitFor();assert.equal(await card().count(),0);
    assert.equal((await save()).state.museumSeaStarObservation,undefined);console.log('PASS undonated sea star shows no observation card');
    continue;
   }
   await page.locator('[data-museum-inspected=seaStar]').waitFor();
   assert(await page.locator('[data-facility-inspection]').evaluate(el=>el.matches(':modal')));
   await card().waitFor();assert.equal(await card().getAttribute('data-museum-observation'),'blank');
   const initial=(await save()).state;
   const logs=await page.evaluate(key=>Object.keys(localStorage).filter(k=>k!==key&&k!=='gakuro-island-backup-v1'&&/math|correct|mastery|point|learn.*stats/i.test(k)).sort().map(k=>[k,localStorage.getItem(k)]),saveKey);
   const choice=()=>card().locator('[data-museum-observation-choice="'+spec.choice+'"]');
   if(spec.lang==='ja'){
    await choice().scrollIntoViewIfNeeded();
    if(process.env.QA_OUTPUT)await page.screenshot({path:join(output,'museum-observation-choices-ja.png')});
    await page.evaluate(key=>{
     const original=Storage.prototype.setItem;
     window.restoreObservationSave=()=>{Storage.prototype.setItem=original;};
     Storage.prototype.setItem=function(k,value){
      if(k===key&&JSON.parse(value).state.museumSeaStarObservation)throw new DOMException('QA','QuotaExceededError');
      return original.call(this,k,value);
     };
    },saveKey);
    await choice().click();await card().getByRole('alert').getByText(spec.failed).waitFor();
    assert.equal((await save()).state.museumSeaStarObservation,undefined);
    await page.evaluate(()=>window.restoreObservationSave());
   }
   await choice().tap({timeout:5000}).catch(()=>choice().click());
   await card().getByRole('status').getByText(spec.observed,{exact:true}).waitFor();
   assert.equal(await card().locator('button').count(),0);
   const after=await save();assert.equal(after.version,1);
   assert.equal(after.state.museumSeaStarObservation,spec.choice);
   for(const name of ['coins','energy','inventory','seaLog','seaDonations'])assert.deepEqual(after.state[name],initial[name]);
   assert.deepEqual(await page.evaluate(items=>items.map(([k])=>[k,localStorage.getItem(k)]),logs),logs);
   if(process.env.QA_OUTPUT){await card().scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'museum-observation-saved-'+spec.lang+'.png')});}
   const galleryPosition=await page.locator('[data-island-museum]').getAttribute('data-museum-position');
   await page.locator('[data-facility-inspection][open] [data-island-service-close]').click();
   if(spec.compact){
    const button=b(spec.inspect);
    await button.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const returnTarget=await button.evaluate(el=>{
     const sheet=el.closest('[data-island-interior=museum]'),frame=sheet.getBoundingClientRect();
     const header=sheet.querySelector(':scope > header').getBoundingClientRect(),r=el.getBoundingClientRect();
     const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     return {focused:el===document.activeElement,fullyVisible:r.top>=Math.max(frame.top,header.bottom)&&r.bottom<=frame.bottom,hit:el.contains(hit)};
    });
    assert.deepEqual(returnTarget,{focused:true,fullyVisible:true,hit:true},'Keyboard focus and the real touch target must both return on-screen');
    assert.equal(await page.locator('[data-island-museum]').getAttribute('data-museum-position'),galleryPosition);
    if(process.env.QA_OUTPUT)await page.screenshot({path:join(output,'museum-return-'+spec.compact+'.png')});
    // Re-open immediately from the restored keyboard target without moving.
    await page.keyboard.press('Enter');
    await card().getByRole('status').getByText(spec.observed,{exact:true}).waitFor();
    await page.keyboard.press('Escape');
    await card().waitFor({state:'detached'});
   }
   await b(spec.leave).click();await page.locator('[data-island-museum]').waitFor({state:'detached'});
   await open();await enter();await inspect();
   await card().getByRole('status').getByText(spec.observed,{exact:true}).waitFor();
   assert.equal(await card().getAttribute('data-museum-observation'),spec.choice);
   await page.locator('[data-museum-exhibit=seaStar] [data-museum-observed]').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS',spec.lang,spec.width,spec.height,'museum entry, real proximity, observed '+spec.choice+', v1 reopen, balance unchanged');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
