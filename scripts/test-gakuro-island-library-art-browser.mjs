import {armCivicStop,routeCivicHero,checkCivicView,civicScreenshot,disableCivicWebgl,verifyCivicSeason} from './fixtures/island-civic-room-proof.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-library-art-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-library-art',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec)for(const feature of (process.env.CIVIC_SEASON_PROOF==='1'?['library','sky']:process.env.SPACE_ONLY==='1'?['space']:['library','art','sky','space'])){
  if(process.env.COLLECTION_CASE&&process.env.COLLECTION_CASE!==feature+'-'+q.lang)continue;
  const context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:q.touch,locale:q.lang==='en'?'en-US':'ja-JP'});
  await disableCivicWebgl(context);
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
   const hero=q.lang==='ja'?'magic-minato':'high-school-warrior',wear='petal';
   await routeCivicHero(page,hero);
   const act=loc=>q.touch?loc.tap():loc.click(),outside=feature==='sky'?'facility-sky':feature==='library'?'facility-library':'facility-museum';
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time,outside,hero,wear,low})=>{
    const g=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=g.createIsland({mode:'real',name:'こもれび島',playerName:'旅人',seed:'ribbon-river',avatar:hero},time);
    s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};
    s.salonStyle={version:1,revision:1,look:{shape:'clip',tone:'mint'}};
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.coins=71;s.energy=15;
    s.position=g.islandFacilityDoor(g.getIslandForState(s),outside);
    localStorage.setItem(key,g.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {coins:s.coins,energy:s.energy,inventory:s.inventory,pos:s.position};
   },{key,time,outside,hero,wear,low:q.lang==='hi'});
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   async function open(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());await act(picker.getByRole('button',{name:q.start}));
    await act(page.getByRole('button',{name:q.resume}));await act(page.locator('[data-island-facility-entry='+outside+']'));
    if(feature==='art')await act(page.locator('[data-museum-art-open]'));
    if(feature==='space')await act(page.locator('[data-museum-space-open]'));
   }
   const room=page.locator(feature==='space'?'[data-island-space]':feature==='sky'?'[data-island-sky]':feature==='art'?'[data-island-art-gallery]':'[data-island-library]');
   const attr=feature==='sky'?'data-sky-position':feature==='art'?'data-art-position':'data-library-position';
   const at=(x,z)=>room.and(page.locator('['+attr+'="'+x+','+z+'"]'));
   const assertUnchanged=(s)=>{assert.deepEqual(s.position,baseline.pos);assert.equal(s.coins,baseline.coins);assert.equal(s.energy,baseline.energy);assert.deepEqual(s.inventory,baseline.inventory);};
   const poseAttr=feature==='space'?'data-space-pose':feature==='sky'?'data-sky-pose':feature==='art'?'data-art-pose':'data-library-pose';
   async function move(x,z,dx,dz,k){
    const exact=await armCivicStop(page,{attr:poseAttr,x,z,dx,dz,key:k,tolerance:.18,axisTolerance:.26,touch:q.touch});
    if(!q.touch){await page.keyboard.down(k);try{await exact();}finally{await page.keyboard.up(k);}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();
    const b=await stick.boundingBox();assert(b&&b.y>=0&&b.y+b.height<=q.h,'stick is visible in the room');
    const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*25,y:cy+dz*25,id:1}]});
    try{await exact();}catch(err){
     console.error('movement failure',q.lang,feature,{x,z,dx,dz,pose:await room.getAttribute(poseAttr),pad:await stick.boundingBox()});
     await civicScreenshot(context,page,output,'room-movement-failure-'+feature+'-'+q.lang);
     throw err;
    }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   async function simulateFailure(field){
    await page.evaluate(({key,field})=>{
     const set=Storage.prototype.setItem;window.restoreArchiveQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state[field])throw new DOMException('synthetic test','QuotaExceededError');return set.call(this,k,v);};
    },{key,field});
   }
   await open();
   const dialog=page.locator('[data-island-interior]');
   const b=await dialog.boundingBox();assert(b&&b.width>=q.w-2&&b.height>=q.h-2);
   if(feature!=='art')await checkCivicView(room,feature,hero,wear);
   if(process.env.CIVIC_SEASON_PROOF==='1')await verifyCivicSeason({context,page,room,kind:feature,act,save,time,hero,lang:q.lang,output});
   if(feature==='space'){
    assert.equal(await room.locator('[data-space-open]').count(),0);
    const ans=i=>room.locator('[data-space-answer="'+i+'"]'),count=n=>room.locator('[data-space-cards="'+n+'"]');
    await move(1,5,-1,0,'KeyA');await move(1,2,0,-1,'KeyW');
    await act(room.locator('[data-space-open=daylight]'));
    await room.locator('[data-space-view=day]').waitFor();await act(room.locator('[data-space-switch]'));await room.locator('[data-space-view=night]').waitFor();
    await act(ans(0));await room.locator('[data-space-result=wrong]').waitFor();assert.equal((await save()).spaceLog,undefined);
    if(q.lang==='ja'){
     await simulateFailure('spaceLog');await act(ans(1));await room.locator('[data-space-result=save-failed]').waitFor();
     assert.equal((await save()).spaceLog,undefined);await page.evaluate(()=>window.restoreArchiveQA());
    }
    await act(ans(1));await count(1).waitFor();assert.deepEqual((await save()).spaceLog.seen,['daylight']);
    if(q.lang==='ja'&&process.env.CIVIC_FALLBACK!=='1')await civicScreenshot(context,page,output,'island-space-day-night-ja');
    await act(room.locator('[data-space-close]'));await move(3,2,1,0,'KeyD');
    await act(room.locator('[data-space-open=worlds]'));await act(room.locator('[data-space-switch]'));
    assert.equal(await room.locator('[data-space-view=outer] li').count(),4);
    await act(ans(0));await count(2).waitFor();await act(room.locator('[data-space-close]'));
    await move(5,2,1,0,'KeyD');await act(room.locator('[data-space-open=orbit]'));
    await act(room.locator('[data-space-switch]'));await room.locator('[data-space-view=outer]').waitFor();
    await act(ans(2));await count(3).waitFor();
    if(q.lang==='ja'&&process.env.CIVIC_FALLBACK!=='1')await civicScreenshot(context,page,output,'island-space-planets-ja');
    assertUnchanged(await save());assert.equal((await save()).skyLedger,undefined);
    await act(room.locator('[data-space-back]'));
    const launch=page.locator('[data-museum-space-open]');await launch.waitFor();
    await act(dialog.locator(':scope > header > button'));await open(true);
    await count(3).waitFor();
    await move(3,2,0,-1,'KeyW');await act(room.locator('[data-space-open=worlds]'));assert.equal(await ans(0).count(),0);
    assert.deepEqual((await save()).spaceLog,{version:1,seen:['daylight','worlds','orbit']});
    assert.deepEqual(errors,[]);console.log('PASS',q.lang,feature,q.w,q.h,'museum entry, three exhibits, model controls, wrong/save failure, 3 cards persisted, no energy/coins');
   }else if(feature==='library'){
    await at(3,5).waitFor();
    assert.equal(await room.locator('[data-library-borrow]').count(),0);
    await move(1,5,-1,0,'KeyA');await move(1,2,0,-1,'KeyW');
    await act(room.locator('[data-library-book=tideMap]'));await act(room.locator('[data-library-sample]'));
    await room.locator('[data-library-book-open=tideMap][data-library-page="1"]').waitFor();
    assert.equal((await save()).library,undefined);
    await act(room.locator('[data-library-close-book]'));
    await move(3,2,1,0,'KeyD');
    const borrow=room.locator('[data-library-borrow]');
    if(q.lang==='ja'){
     await simulateFailure('library');await act(borrow);await room.locator('[data-library-result=save-failed]').waitFor();
     assert.equal((await save()).library,undefined);assertUnchanged(await save());
     await page.evaluate(()=>window.restoreArchiveQA());
    }
    await act(borrow);await room.locator('[data-library-loan=tideMap]').waitFor();assert.equal((await save()).library.loans[0].id,'tideMap');
    await move(5,2,1,0,'KeyD');await act(room.locator('[data-library-read=tideMap]'));
    await act(room.locator('[data-library-next]'));await act(room.locator('[data-library-bookmark]'));
    await room.locator('[data-library-result=bookmarked]').waitFor();assert.equal((await save()).library.loans[0].page,1);
    assertUnchanged(await save());
    await act(dialog.locator(':scope > header > button'));await open(true);
    await move(3,2,0,-1,'KeyW');await move(5,2,1,0,'KeyD');
    await act(room.locator('[data-library-read=tideMap]'));
    await room.locator('[data-library-book-open=tideMap][data-library-page="2"]').waitFor();
    assert.deepEqual(errors,[]);console.log('PASS',q.lang,feature,q.w,q.h,'shelf preview, real counter, room movement, borrowing, bookmark and reload; save and balances intact');
    if(q.lang==='ja')await civicScreenshot(context,page,output,'island-library-bookmark-ja');
   }else if(feature==='art'){
    await at(4,5).waitFor();assert.equal(await room.locator('[data-art-mount]').count(),0);
    const artRoom=room.locator('[data-store-room=artGallery]'),artFallback=process.env.CIVIC_FALLBACK==='1';
    const hung=artFallback?room.locator('[data-art-frame=ribbon][data-mounted=true]'):artRoom.locator('[data-art-hung="1"][data-art-painted="1"]');
    if(artFallback)await artRoom.locator('[data-island-room-avatar='+hero+']').waitFor();
    else{
     await artRoom.locator('[data-room-hero='+hero+'][data-art-hung="0"]').waitFor();
     if(process.env.ISLAND_HERO_ASSETS)await artRoom.locator('[data-room-hero-render=model][data-room-look=satchel][data-room-hair=clip-mint]').waitFor();
    }
    await move(4,4,0,-1,'KeyW');
    const exhibit=room.locator('[data-art-mount=ribbon]');
    await act(exhibit);await act(room.locator('[data-art-cancel]'));assert.equal((await save()).museumArt,undefined);
    await act(exhibit);
    if(q.lang==='ja'){
     await simulateFailure('museumArt');await act(room.locator('[data-art-confirm]'));await room.locator('[data-art-result=save-failed]').waitFor();
     assert.equal((await save()).museumArt,undefined);assertUnchanged(await save());
     assert.equal(await hung.count(),0,'failed save must not display the painting');await page.evaluate(()=>window.restoreArchiveQA());
    }
    await act(room.locator('[data-art-confirm]'));await hung.waitFor();
    assert.deepEqual((await save()).museumArt,{version:1,mounted:['ribbon'],studied:[]});
    await move(1,4,-1,0,'KeyA');await move(1,2,0,-1,'KeyW');
    await act(room.locator('[data-art-inspect=ribbon]'));await act(room.locator('[data-art-observe=ribbon]'));
    assert.deepEqual((await save()).museumArt,{version:1,mounted:['ribbon'],studied:['ribbon']});assertUnchanged(await save());
    await act(dialog.locator(':scope > header > button'));await open(true);
    await hung.waitFor();
    await move(1,5,-1,0,'KeyA');await move(1,2,0,-1,'KeyW');
    await act(room.locator('[data-art-inspect=ribbon]'));assert(await room.locator('[data-art-observe=ribbon]').isDisabled());
    assert.deepEqual(errors,[]);console.log('PASS',q.lang,feature,q.w,q.h,'physical curator and frame, original artwork display, card, failed-save protection and reload');
    if(q.lang==='ja')await room.screenshot({path:join(output,'island-art-observation-ja.png')});
   }else{
    await at(3,5).waitFor();assert.equal(await room.locator('[data-sky-open]').count(),0);
    await move(3,2,0,-1,'KeyW');await act(room.locator('[data-sky-open]'));
    await room.locator('[data-moon-diagram=new][data-moon-lit="0"]').waitFor();
    const next=room.locator('[data-sky-next]'),record=room.locator('[data-sky-record]');
    await act(next);assert(await record.isDisabled());
    await act(next);await room.locator('[data-moon-diagram=firstQuarter][data-moon-lit="50"]').waitFor();
    if(q.lang==='ja'){
     await simulateFailure('skyLedger');await act(record);await room.locator('[data-sky-result=save-failed]').waitFor();
     assert.equal((await save()).skyLedger,undefined);assertUnchanged(await save());await page.evaluate(()=>window.restoreArchiveQA());
    }
    await act(record);assert.deepEqual((await save()).skyLedger.recorded,['firstQuarter']);
    await act(next);await act(next);await room.locator('[data-moon-diagram=full][data-moon-lit="100"]').waitFor();
    await act(record);assert.deepEqual((await save()).skyLedger.recorded,['firstQuarter','full']);assertUnchanged(await save());
    await act(dialog.locator(':scope > header > button'));await open(true);
    await room.locator('[data-sky-card=full][data-current=true]').waitFor();
    await move(3,2,0,-1,'KeyW');await act(room.locator('[data-sky-open]'));
    for(let i=0;i<4;i++)await act(next);
    await room.locator('[data-moon-diagram=full][data-moon-lit="100"]').waitFor();assert(await record.isDisabled());
    assert.deepEqual(errors,[]);console.log('PASS',q.lang,feature,q.w,q.h,'physical console, new/quarter/full lighting, explicit cards, reload and unchanged progress');
    if(q.lang==='ja')await civicScreenshot(context,page,output,'island-moon-observatory-ja');
   }
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
