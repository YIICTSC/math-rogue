import assert from 'node:assert/strict';
import {walkMuseumAisle} from './fixtures/island-museum-walk-browser.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-museum-study-loop-'));
await mkdir(output,{recursive:true});
const key='gakuro-island-save-v1',now=Date.parse('2026-12-05T10:00:00+09:00');
const plantProof=process.env.PLANT_COUNTER_PROOF==='1',roomProof=plantProof&&process.env.PLANT_ROOM_PROOF==='1';
const spec=[
 {lang:'ja',w:1200,h:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,counter:'寄贈カウンター',back:'展示室に戻る',wings:['history','geology','deep']},
 {lang:'en',w:390,h:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,counter:'Donation desk',back:'Back to gallery',wings:['hometown','space']},
 {lang:'hi',w:844,h:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,counter:'きぞう カウンター',back:'てんじしつに もどる',wings:['dinosaur','art']},
];
const entryFocusModes=new Set(['space','hometown','dinosaur','art']);
const wingEntryProof=process.env.MUSEUM_WING_ENTRY_PROOF==='1';
const modes={
 history:['data-museum-history-open','data-island-history-gallery','data-history-position','data-history-back'],
 geology:['data-museum-geology-open','data-island-geology','data-geology-pos','data-geology-back'],
 deep:['data-museum-deep-open','data-island-deep-gallery','data-deep-zone','data-deep-back'],
 hometown:['data-museum-hometown-open','data-island-hometown-wing','data-hometown-pose','data-hometown-back'],
 space:['data-museum-space-open','data-island-space','data-space-pose','data-space-back'],
 dinosaur:['data-dinosaur-open','data-island-dino-wing','data-dino-pose','data-dino-back'],
 art:['data-museum-art-open','data-island-art-gallery','data-art-pose','data-art-leave'],
};
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-museum-study-loop',configureServer(s){
   s.middlewares.use('/museum-study-loop',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/museum-study-loop','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 for(const q of spec.filter(q=>!process.env.MUSEUM_LOOP_CASE||process.env.MUSEUM_LOOP_CASE===q.lang)){
  const touch=q.lang!=='ja',fallback=process.env.CIVIC_FALLBACK==='1';
  const viewport=wingEntryProof&&q.lang==='hi'?{width:568,height:320}:{width:q.w,height:q.h};
  const context=await browser.newContext({viewport,hasTouch:touch,timezoneId:'Asia/Tokyo',locale:q.lang==='en'?'en-US':'ja-JP'});
  try{
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[];
   if(process.env.ISLAND_HERO_ASSETS)await routeCivicHero(page,'magic-minato');
   page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
   const url='http://127.0.0.1:'+vite.httpServer.address().port+'/museum-study-loop?lang='+q.lang;
   await page.clock.setFixedTime(now);await page.goto(url,{waitUntil:'domcontentloaded'});
   const showcase=process.env.PLANT_ALL_VISUAL==='1';
   const fixture=await page.evaluate(async({key,now,fallback,cardProof,showcase})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'しおかぜ島',playerName:'ひなた',avatar:'magic-minato'},now);
    s.position=e.islandFacilityDoor(e.getIslandForState(s),'facility-museum');s.energy=24;s.coins=17;
    const ids={fossil:['fossil-vertebra'],fish:h.MUSEUM_ROOM_STATIONS.fish.map(t=>t.ids[0]),insect:['butterfly'],sea:['seaStar']};
    for(const id of Object.values(ids).flat())s.inventory[id]=1;
    if(cardProof){ids.fish.push('medaka');ids.sea.push('octopus');s.inventory.medaka=1;s.inventory.octopus=1;}
    // Keep this transactional test funded as the museum gains more display stations.
    // Gameplay cost stays one energy per successful donation.
    s.energy=Math.max(s.energy,Object.values(ids).flat().length+8);
    s.inventory.tomatoSeed=2;s.inventory.tomato=3;s.inventory.carrotSeed=0;
    if(showcase){
     const {CROP_IDS}=await import('/src/mini-games/gakuro-island/farmCatalog.ts');
     s.plantDonations=Object.fromEntries(CROP_IDS.map(id=>[id,true]));
    }
    const old=JSON.parse(e.writeIslandSave(s));delete old.state.museumSeaStarObservation;delete old.state.recipeJournal;delete old.state.townJournal;delete old.state.facilityConstruction;
    old.state.bank={version:1,balance:12,revision:1,receipts:[{action:'deposit',amount:12,day:1,minute:600,balance:12}]};
    localStorage.setItem(key,JSON.stringify(old));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',fallback?'low':'normal');
    return {ids,extra:cardProof?['medaka']:[]};
   },{key,now,fallback,showcase,cardProof:process.env.SPECIMEN_CARDS_PROOF==='1'});
   const a=l=>touch?l.tap():l.click(),b=(name,root=page)=>root.getByRole('button',{name,exact:typeof name==='string'});
   const hall=page.locator('[data-island-museum]'),study=page.locator('[data-island-study]');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const stable=async()=>{const {clockMinutes,seasonalPickups,...rest}=await save();return rest;};
   async function enter(reload=false){
    if(reload)await page.reload({waitUntil:'commit'});
    await a(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const p=page.locator('[data-island-problem-entry]');await a(b(q.math,p));await a(b(q.unit,p).first());await a(b(q.start,p));await a(b(q.resume));
    await a(page.locator('[data-island-facility-entry=facility-museum]'));await hall.waitFor();
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.residentProgression?.playedDays===1,key);
   }
   async function visit(room){
    if(await hall.getAttribute('data-museum-room')===room)return;
    const nav=hall.locator('nav.island-museum-rooms button');
    await a(nav.nth(['fossil','fish','insect','sea'].indexOf(room)));
    await hall.and(page.locator('[data-museum-room='+room+']')).waitFor();
   }
   async function openStudy(button,answer=false){
    const before=await stable();await a(button);await study.waitFor();
    assert(await study.evaluate(el=>el.matches(':modal')),'Study is the active native layer');
    if(answer){
     const board=study.locator('[data-gamepad-zone=unit-board-return]');
     const answers=study.locator('[data-gamepad-zone=challenge-options]');
     await board.or(answers.first()).first().waitFor();
     if(await board.isVisible())await a(board);
     const stem=await study.locator('.basic-challenge-question h3').innerText();
     const [x,y]=stem.match(/\d+/g).map(Number);
     await a(study.locator('[data-gamepad-zone=challenge-options]').filter({hasText:new RegExp('^'+(x+y)+'$')}));
     await study.and(page.locator('[data-island-question="2"]')).waitFor();
    }
    return before;
   }
   async function returnStudy(button,before,answer=false){
    await a(study.locator(':scope > header > button'));
    await study.waitFor({state:'detached'});await button.waitFor();
    if(!touch)await button.evaluate(el=>new Promise((resolve,reject)=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
     document.activeElement===el?resolve():reject(Error('Study did not restore focus'));
    }))));
    const after=await stable();assert.deepEqual(after,{...before,energy:before.energy+(answer?3:0)});
   }
   const plantCounter=hall.locator('[data-island-plant-counter]');
   const openPlants=()=>a(hall.locator('[data-plant-counter-open]'));
   const plantRoom=page.locator('[data-plant-room]');
   const roomPoint=async()=>(await plantRoom.getAttribute('data-plant-room-pos')).split(',').map(Number);
   const plantAxis=(axis,cut,less)=>page.waitForFunction(({axis,cut,less})=>{
    const value=Number(document.querySelector('[data-plant-room]')?.getAttribute('data-plant-room-pos')?.split(',')[axis]);
    return Number.isFinite(value)&&(less?value<=cut:value>=cut);
   },{axis,cut,less});
   const walkPlant=async(key,axis,cut,less)=>{
    // Use bounded real key pulses and read the released-key position. A held
    // key may be cleared while the room resumes after closing an inspection.
    // Reissuing the input also prevents overshoot on slow software-GPU runners.
    for(let i=0;i<80;i++){
     const value=(await roomPoint())[axis];
     if(less?value<=cut:value>=cut)return;
     await page.keyboard.press(key,{delay:Math.min(150,Math.max(40,Math.round(Math.abs(cut-value)*220)))});
    }
    assert.fail('could not walk '+key+' to '+cut+' from '+(await roomPoint()).join(','));
   };
   // A held key can advance several frames after the position poll on a busy WebGL runner.
   // Align from the released-key position with short inputs before crossing the narrow doorway.
   const alignPlantDoor=async()=>{
    const center=4,tolerance=.15;
    for(let i=0;i<32;i++){
     const [x]=await roomPoint();
     if(Math.abs(x-center)<=tolerance)return;
     await page.keyboard.press(x<center?'ArrowRight':'ArrowLeft',{delay:Math.min(125,Math.max(34,Math.round(Math.abs(x-center)*220)))});
    }
    assert.fail('could not align with the plant room doorway: '+(await roomPoint()).join(','));
   };
   const openRoom=async()=>{
    await a(hall.locator('[data-plant-room-open]'));await plantRoom.waitFor();
    await plantRoom.locator('[data-store-room=plantGallery][data-store-renderer='+(fallback?'map':'webgl')+']').waitFor();
   };
   const openTomatoRecord=async()=>{
    await walkPlant('ArrowUp',1,2.06,true);await walkPlant('ArrowLeft',0,2.14,true);
    await plantRoom.and(page.locator('[data-plant-nearby=tomato]')).waitFor();
    await a(plantRoom.locator('[data-plant-room-action]'));
    await plantRoom.locator('[data-plant-room-record=tomato]').waitFor();
   };
   const assertWingEntry=async wing=>{
    const heading=wing.locator('[data-museum-wing-heading]');
    await heading.evaluate(el=>new Promise((resolve,reject)=>requestAnimationFrame(()=>{
     const dialog=el.closest('[data-island-interior=museum]');
     const top=dialog.querySelector(':scope > header').getBoundingClientRect().bottom;
     const rect=el.getBoundingClientRect();
     if(document.activeElement!==el||rect.top<top||rect.bottom>innerHeight)
      return reject(Error('The new wing should focus its visible heading: '+el.textContent));
     resolve();
    })));
   };
   await enter();
   if(wingEntryProof){
    const before=await stable(),position=await hall.getAttribute('data-museum-position');
    for(const mode of entryFocusModes){
     const [entry,sceneAttr,,exit]=modes[mode],open=hall.locator('['+entry+']');
     await open.focus();
     await page.keyboard.press('Enter');
     const wing=page.locator('[data-island-museum-wing='+mode+']');
     await wing.locator('['+sceneAttr+']').waitFor();
     await assertWingEntry(wing);
     if(mode==='space')await civicScreenshot(context,page,output,'museum-wing-focus-'+q.lang);
     await page.keyboard.press('Tab');
     assert(await wing.evaluate(el=>el.contains(document.activeElement)),'Tab must not jump behind the museum');
     await a(wing.locator('['+exit+']'));await hall.waitFor();
     await open.evaluate(el=>new Promise((resolve,reject)=>requestAnimationFrame(()=>{
      document.activeElement===el?resolve():reject(Error('The gallery shortcut did not regain focus'));
     })));
     assert.equal(await hall.getAttribute('data-museum-position'),position);
    }
    assert.deepEqual(await stable(),before);
    assert.deepEqual(errors,[]);
    console.log('PASS',q.lang,'four new wings focus their visible title, Tab enters the room, Back returns to the original shortcut, save unchanged');
    continue;
   }
   if(showcase){
    // Dedicated all-nine fixture, separate from the actual donation/save tests below.
    assert(!fallback&&process.env.ISLAND_HERO_ASSETS,'showcase requires WebGL and the selected protagonist model');
    await openRoom();
    await plantRoom.locator('[data-plant-specimens="511"][data-room-hero-render=model]').waitFor();
    await civicScreenshot(context,page,output,'museum-plants-all-nine-'+q.lang);
    assert.deepEqual(errors,[]);
    console.log('PASS',q.lang,'nine donated plants and selected protagonist rendered in the real gallery');
    continue;
   }
   if(plantProof){
    const at=await hall.getAttribute('data-museum-position');
    await openPlants();
    await plantCounter.waitFor();
    assert.equal(await plantCounter.locator('[data-plant-row]').count(),9);
    assert(await plantCounter.locator('[data-plant-donate=carrot]').isDisabled());
    const before=await stable(), donate=plantCounter.locator('[data-plant-donate=tomato]');
    await page.evaluate(k=>{
     const set=Storage.prototype.setItem;
     window.restorePlantStorageForTest=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(key,value){
      if(key===k&&JSON.parse(value).state.plantDonations?.tomato)throw new DOMException('Synthetic write failure','QuotaExceededError');
      return set.call(this,key,value);
     };
    },key);
    await a(donate);
    await plantCounter.getByRole('status').filter({hasText:/保存できなかったため変更していません|Nothing changed because saving failed|ほぞんできなかったので/}).waitFor();
    assert(await donate.isEnabled());
    assert.deepEqual(await stable(),before);
    assert.equal(await plantCounter.locator('[data-plant-donation-count]').getAttribute('data-plant-donation-count'),'0');
    await page.evaluate(()=>window.restorePlantStorageForTest());
    await a(donate);
    await plantCounter.locator('[data-plant-row=tomato][data-plant-donated=true]').waitFor();
    assert.equal(await donate.count(),0,'a second tomato seed cannot be donated');
    assert.deepEqual(await stable(),{...before,inventory:{...before.inventory,tomatoSeed:1},energy:before.energy-1,plantDonations:{tomato:true}});
    await a(plantCounter.locator('[data-plant-observe=tomato]'));
    const selected=plantCounter.locator('[data-plant-selected=tomato]');
    await selected.waitFor();
    const btn=hall.locator('[data-museum-study=plant-preview]');
    const snapshot=await openStudy(btn);
    await returnStudy(btn,snapshot);
    await selected.waitFor();
    await a(hall.locator('[data-facility-inspection]').getByRole('button',{name:/台帳に戻る|Back to the register|きろくに もどる/}));
    await a(b(q.back,hall));
    assert.equal(await hall.getAttribute('data-museum-position'),at);
    await plantCounter.waitFor({state:'detached'});
    console.log('PASS',q.lang,'seed donation, failed save, retry, duplicate guard and same plant after study');
    if(roomProof){
     const beforeRoom=await stable();
     await openRoom();const room=plantRoom;
     if(!fallback&&process.env.ISLAND_HERO_ASSETS)await room.locator('[data-room-hero=magic-minato][data-room-hero-render=model]').waitFor();
     if(fallback)await room.locator('[data-island-room-avatar=magic-minato]').waitFor();
     if(!fallback)await room.locator('[data-plant-specimens="1"]').waitFor();
     if(process.env.MUSEUM_STUDY_CAPTURE==='1')await civicScreenshot(context,page,output,'museum-plant-gallery-'+q.lang);
     const initial=await roomPoint(),action=room.locator('[data-plant-room-action]');
     assert.equal(await room.getAttribute('data-plant-nearby'),'exit');
     if(touch){
      const stick=room.locator('[data-island-stick]');
      const r=await stick.boundingBox();
      assert(r&&r.width>20&&r.height>20);
      const cdp=await context.newCDPSession(page), x=r.x+r.width*.5,y=r.y+r.height*.5;
      try{
       await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
       await stick.and(room.locator('[data-active=true]')).waitFor();
       await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-42,id:1}]});
       await plantAxis(1,7.2,true);
      }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
      assert((await roomPoint())[1]<initial[1]-.7);
     }else await walkPlant('ArrowUp',1,7.2,true);
     await walkPlant('ArrowLeft',0,3.08,true);
     await room.and(page.locator('[data-plant-nearby=desk]')).waitFor();
     await a(action);
     const counter=room.locator('[data-island-plant-counter]');
     await counter.locator('[data-plant-donation-count="1"]').waitFor();
     await a(room.getByRole('button',{name:q.back,exact:true}));
     const deskPoint=await roomPoint();
     assert(Math.abs(deskPoint[0]-3.08)<.36);
     await openTomatoRecord();
     const record=room.locator('[data-plant-room-record=tomato]');
     const exhibitPoint=await roomPoint();
     const model=record.locator('[data-island-fossil-model=tomato]');
     if(fallback)await model.locator('span').waitFor();
     else{
      await model.and(record.locator('[data-island-specimen-angle=front]')).waitFor();
      await a(record.locator('[data-museum-angle=above]'));
      assert.equal(await model.getAttribute('data-island-specimen-angle'),'above');
     }
     const card=record.locator('[data-museum-specimen-card=tomato]');
     await a(card.locator('summary').first());
     if(fallback)await a(card.locator('.island-specimen-hint summary'));
     const beforeCard=await stable();
     await a(card.locator('[data-museum-specimen-choice="0"]'));
     await card.locator('[data-museum-specimen-result=retry]').waitFor();
     await a(card.locator('[data-museum-specimen-choice="1"]'));
     await card.locator('[data-museum-specimen-result=found]').waitFor();
     if(process.env.MUSEUM_STUDY_CAPTURE==='1')await civicScreenshot(context,page,output,'museum-plant-observation-'+q.lang);
     assert.deepEqual(await stable(),beforeCard,'observation cards do not charge seed or energy');
     const learn=room.locator('[data-museum-study=plant-room]');
     const beforeLesson=await openStudy(learn);
     await page.keyboard.down('ArrowDown');await page.waitForTimeout(270);await page.keyboard.up('ArrowDown');
     assert.deepEqual(await roomPoint(),exhibitPoint);
     await returnStudy(learn,beforeLesson);
     await record.waitFor();
     if(!fallback)assert.equal(await model.getAttribute('data-island-specimen-angle'),'above');
     await card.locator('[data-museum-specimen-result=found]').waitFor();
     const answerInRoom=q.lang==='ja';
     if(answerInRoom){
      const beforeAnswer=await openStudy(learn,true);
      await returnStudy(learn,beforeAnswer,true);
      await record.waitFor();
      assert.deepEqual(await roomPoint(),exhibitPoint,'answering must return to the same plant');
     }
     await a(room.getByRole('button',{name:/展示室に戻る|Back to the gallery|てんじしつに もどる/}));
     assert.deepEqual(await roomPoint(),exhibitPoint);
     // Leave the tomato exhibit by its open eastern aisle, then cross the
     // center at z=3 rather than blindly through the pedestal at (4,1).
     // This is a physical walk in both renderers; the original overshoot and
     // doorway alignment checks are still exercised below.
     await walkPlant('ArrowRight',0,2.6,false);
     await walkPlant('ArrowDown',1,3.2,false);
     const [,aisleZ]=await roomPoint();
     assert(aisleZ>=3.2&&aisleZ<4,'cross the clear central aisle');
     if(!fallback){
      await walkPlant('ArrowRight',0,5.2,false);
      assert((await roomPoint())[0]>=5.2,'WebGL test must exercise correcting an eastward overshoot');
     }
     await alignPlantDoor();
     const [exitX,exitZ]=await roomPoint();
     assert(Math.abs(exitX-4)<=.15&&exitZ<8.22,'walk toward the south door from inside its lane');
     await page.keyboard.down('ArrowDown');try{await room.waitFor({state:'detached'});}finally{await page.keyboard.up('ArrowDown');}
     await hall.waitFor();
     assert.equal(await hall.getAttribute('data-museum-position'),at);
     assert.deepEqual(await stable(),{...beforeRoom,energy:beforeRoom.energy+(answerInRoom?3:0)},'only a correct answer can change energy');
     console.log('PASS',q.lang,'walkable plant specimen gallery, desk, same 3D/2D room position on study, and real doorway exit');
    }
   }else assert.equal(await hall.locator('[data-plant-room-open]').count(),1,'the plant gallery is available in an ordinary build');
   // Use the real museum counter; none of the specimens start donated.
   for(const [room,ids] of Object.entries(fixture.ids)){
    await visit(room);await a(b(q.counter,hall));
    for(const id of ids){
     assert.equal(await hall.locator('[data-museum-exhibit='+id+']').getAttribute('data-placed'),'false');
     const before=await save(), beforeStable=await stable();
     assert(before.energy>0,`Fixture ran out of energy before ${room}/${id}`);
     const donation=hall.locator('[data-museum-donate='+id+']'), flag=room+'Donations';
     await page.evaluate(({key,id,flag})=>{
      const set=Storage.prototype.setItem;
      window.restoreMuseumStorageForTest=()=>{Storage.prototype.setItem=set;};
      Storage.prototype.setItem=function(k,value){
       if(k===key&&JSON.parse(value).state[flag]?.[id]===true)throw new DOMException('Synthetic write failure','QuotaExceededError');
       return set.call(this,k,value);
      };
     },{key,id,flag});
     await a(donation);
     const notice=hall.getByRole('status').filter({hasText:/保存できなかったため変更していません|Nothing changed because saving failed|ほぞんできなかったので/});
     // A thrown write must neither place a specimen in memory nor consume a resource.
     assert.equal(await hall.locator('[data-museum-exhibit='+id+']').getAttribute('data-placed'),'false','uncommitted donation showed a display');
     await notice.waitFor({timeout:4000});
     assert(await donation.isEnabled(),'failed write must leave a retry button');
     assert.deepEqual(await stable(),beforeStable);
     if(room==='fossil'&&process.env.MUSEUM_DONATION_CAPTURE==='1')await civicScreenshot(context,page,output,'museum-retry-'+q.lang);
     await page.evaluate(()=>window.restoreMuseumStorageForTest());
     await a(donation);
     await hall.locator('[data-museum-exhibit='+id+'][data-placed=true]').waitFor();
     const after=await save();assert.equal(before.inventory[id]-after.inventory[id],1);assert.equal(before.energy-after.energy,1);
     assert.equal(await hall.locator('[data-museum-donate='+id+']').count(),0);
     if(room==='fossil'&&process.env.MUSEUM_DONATION_CAPTURE==='1')await civicScreenshot(context,page,output,'museum-saved-'+q.lang);
    }
    await a(b(q.back,hall));
   }
   if(process.env.SPECIMEN_CARDS_PROOF==='1'){
    const data=await page.evaluate(async()=>{
     const {MUSEUM_ROOM_STATIONS}=await import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts');
     const {specimenObservation}=await import('/src/mini-games/gakuro-island/museumSpecimenCards.ts');
     return Object.entries(MUSEUM_ROOM_STATIONS).flatMap(([room,stations])=>stations.flatMap(station=>station.ids)
      .filter(id=>id!=='seaStar').map(id=>({room,id,...specimenObservation(id)})));
    });
    for(const [room,minimum] of Object.entries({fossil:80,fish:100,insect:100,sea:49})){
     assert(data.filter(c=>c.room===room).length>=minimum,'Missing '+room+' cards (sea star uses its own card)');
    }
    assert.equal(new Set(data.map(c=>c.id)).size,data.length);
    for(const item of data){
     assert.equal(item.choices.length,3); assert([0,1,2].includes(item.correct));
     for(const lang of [0,1,2]){
      assert.equal(new Set(item.choices.map(a=>a[lang])).size,3);
      assert(item.choices.every(a=>a[lang].length>3));assert(item.detail[lang].length>10);
     }
    }
    const route=[
     ['fossil',fixture.ids.fossil[0]],
     ['fish',fixture.ids.fish[0]],
     ['fish',fixture.extra[0]],
     ['fish',fixture.ids.fish[1]],
     ['insect',fixture.ids.insect[0]],
     ['sea',fixture.ids.sea[1]],
    ];
    for(const [room,id] of route){
     // Re-enter each physical display from the gallery entrance, using the normal walking controls.
     if(await hall.getAttribute('data-museum-room')===room)await visit(room==='fossil'?'fish':'fossil');
     await visit(room);
     await walkMuseumAisle(page,hall,{room,exhibit:id,donated:fixture.ids[room]});
     await a(hall.locator('.island-museum-direction .island-primary'));
     if(room==='fish'&&id===fixture.extra[0]){
      const other=hall.locator('[data-museum-specimen-card='+fixture.ids.fish[0]+']');
      await a(other.locator(':scope > summary'));
      const correct=data.find(c=>c.id===fixture.ids.fish[0]).correct;
      await a(other.locator('[data-museum-specimen-choice="'+correct+'"]'));
      const name=await page.evaluate(async id=>(await import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts')).EXHIBIT_INFO[id].names[{ja:0,en:1,hi:2}[document.location.search.split('=')[1]]],id);
      await a(b(name,hall.locator('.island-museum-habitat-choices')));
      await other.waitFor({state:'detached'});
     }
     const newCard=hall.locator('[data-museum-specimen-card='+id+']');
     await newCard.waitFor();
     assert.equal(await newCard.getAttribute('open'),null);
     assert.equal(await newCard.locator('[data-museum-specimen-result]').count(),0);
     const where=await hall.getAttribute('data-museum-position'),pre=await stable();
     const index=data.find(c=>c.id===id).correct;
     await a(newCard.locator(':scope > summary'));
     const textClue=newCard.locator('.island-specimen-hint');
     const clueText=data.find(c=>c.id===id).detail[{ja:0,en:1,hi:2}[q.lang]];
     if(fallback){
      await hall.locator('[data-island-fossil-model='+id+'][data-island-fossil-renderer=fallback]').waitFor();
      await a(textClue.locator('summary'));
      assert.equal(await textClue.locator('p').innerText(),clueText);
      await a(textClue.locator('summary'));
     }else{
      await hall.locator('[data-island-fossil-model='+id+'][data-island-fossil-renderer=ready]').waitFor();
     }
     await a(newCard.locator('[data-museum-specimen-choice="'+((index+1)%3)+'"]'));
     await newCard.locator('[data-museum-specimen-result=retry]').waitFor();
     await a(newCard.locator('[data-museum-specimen-choice="'+index+'"]'));
     const correctButton=newCard.locator('[data-museum-specimen-choice="'+index+'"]');
     const hit=newCard.locator('[data-museum-specimen-result=found]');
     await hit.waitFor();
     assert.deepEqual(await stable(),pre);
     if(process.env.SPECIMEN_CAPTURE==='1'&&room!=='fossil'&&id!==fixture.extra[0]){
      await newCard.locator(':scope > summary').scrollIntoViewIfNeeded();
      await civicScreenshot(context,page,output,'museum-specimen-'+q.lang+'-'+id);
     }
     const studyButton=hall.locator('[data-museum-study=inspect]');
     const snap=await openStudy(studyButton,q.lang==='ja'&&room==='fossil');
     await returnStudy(studyButton,snap,q.lang==='ja'&&room==='fossil');
     await hit.waitFor();assert.equal(await correctButton.getAttribute('aria-pressed'),'true');
     assert.notEqual(await newCard.getAttribute('open'),null);
     assert.equal(await hall.getAttribute('data-museum-position'),where);
     await a(b(q.back,hall));
    }
    await visit('fossil');await visit('sea');
    console.log('PASS',q.lang,fallback?'2D':'WebGL',data.length+' multilingual observation cards; six live exhibit paths; wrong/retry; correct; no charge; same opened card and location after learning');
   }
   await walkMuseumAisle(page,hall,{room:'sea',exhibit:'seaStar',stationId:'shore',donated:fixture.ids.sea});
   const inspect=hall.locator('.island-museum-direction .island-primary');
   if(!fallback&&q.lang==='ja'){
    const watch=hall.locator('[data-museum-watch-open]');await a(watch);
    await hall.locator('[data-museum-focus=shore]').waitFor();
    await a(hall.locator('[data-museum-watch-exit]'));
   }
   await a(inspect);
   const card=hall.locator('[data-museum-observation]');
   await card.and(hall.locator('[data-museum-observation=blank]')).waitFor();
   const pos=await hall.getAttribute('data-museum-position');
   await a(card.locator('[data-museum-observation-choice=tips]'));
   await card.and(hall.locator('[data-museum-observation=tips]')).waitFor();
   const inspection=hall.locator('[data-facility-inspection]:modal');
   const inspectStudy=inspection.locator('[data-museum-study=inspect]');
   assert.equal(await inspectStudy.count(),1);
   const area=await inspectStudy.boundingBox();
   assert(area&&area.height>=44&&area.x>=0&&area.y>=0&&area.y+area.height<=q.h, 'Study stays on screen outside the scrolling specimen');
   if(process.env.MUSEUM_STUDY_CAPTURE==='1')await civicScreenshot(context,page,output,'museum-study-inspect-'+q.lang);
   const before=await openStudy(inspectStudy,q.lang==='ja');
   if(process.env.MUSEUM_STUDY_CAPTURE==='1')await civicScreenshot(context,page,output,'museum-study-active-'+q.lang);
   await returnStudy(inspectStudy,before,q.lang==='ja');
   await inspection.waitFor();
   assert.equal(await hall.getAttribute('data-museum-position'),pos);
   assert.equal(await card.getAttribute('data-museum-observation'),'tips');
   await a(b(q.back,hall));
   for(const mode of q.wings){
    const [entry,sceneAttr,stayAttr,exit]=modes[mode];await a(hall.locator('['+entry+']'));
    const wing=page.locator('[data-island-museum-wing='+mode+']'),scene=wing.locator('['+sceneAttr+']');
    await scene.waitFor();
    if(entryFocusModes.has(mode))await assertWingEntry(wing);
    if(mode==='history'||mode==='geology'){
     // 3D choice screens may use arrow keys themselves. The museum must
     // not walk behind the study overlay even while these keys are held.
     await page.keyboard.down('KeyA');await page.waitForTimeout(260);await page.keyboard.up('KeyA');
    }
    if(mode==='deep'){
     // Deep sea is the PC wing in this matrix: walk from the entrance to the actual 1500 m console.
     const walk=async(key,direction,threshold,low)=>{
      await page.keyboard.down(key);
      try{await page.waitForFunction(({direction,threshold,low})=>{
       const raw=document.querySelector('[data-deep-pose]')?.getAttribute('data-deep-pose');
       const coordinate=Number(raw?.split(',')[direction]);
       return Number.isFinite(coordinate)&&(low?coordinate<=threshold:coordinate>=threshold);
      },{direction,threshold,low});}
      finally{await page.keyboard.up(key);}
     };
     await walk('KeyW',1,1.33,true);await walk('KeyD',0,7.97,false);
     await a(wing.locator('[data-deep-inspect=midnight]'));await wing.locator('[data-deep-inspection=midnight]').waitFor();
     assert(await wing.locator('[data-deep-record]').isDisabled());await a(wing.locator('[data-deep-toggle-lamp]'));
     await a(wing.locator('[data-deep-record]'));
     await wing.locator('[data-deep-observed="1"]').waitFor();
    }
    const stay=mode==='deep'?'data-deep-pose':stayAttr;
    const where=await scene.getAttribute(stay),btn=(mode==='deep'?wing.locator('[data-facility-inspection]'):wing).locator('[data-museum-study='+mode+']');
    if((mode==='history'||mode==='deep')&&process.env.MUSEUM_STUDY_CAPTURE==='1'){
     await btn.scrollIntoViewIfNeeded();
     await civicScreenshot(context,page,output,'museum-study-wing-'+mode+'-'+q.lang);
    }
    const snap=await openStudy(btn);
    await page.keyboard.down('KeyW');await page.waitForTimeout(420);await page.keyboard.up('KeyW');
    assert.equal(await scene.getAttribute(stay),where);
    await returnStudy(btn,snap);
    assert.equal(await scene.getAttribute(stay),where);
    if(mode==='deep'){
     assert.equal(await scene.getAttribute('data-deep-lamp'),'true');
     assert.equal(await scene.getAttribute('data-deep-zone'),'midnight');
     await a(wing.locator('[data-island-service-close]'));
    }
    await a(wing.locator('['+exit+']'));await hall.waitFor();
   }
   const paid=await stable();
   assert.equal(paid.coins,17);assert.equal(paid.bank.balance,12);
   await enter(true);assert.deepEqual(await stable(),paid);
   for(const [room,ids] of Object.entries(fixture.ids)){
    await visit(room);for(const id of ids)assert.equal(await hall.locator('[data-museum-exhibit='+id+']').getAttribute('data-placed'),'true');
   }
   assert.equal((await save()).museumSeaStarObservation,'tips');
   if(plantProof){
    await openPlants();await plantCounter.locator('[data-plant-donation-count="1"]').waitFor();
    assert.equal(await plantCounter.locator('[data-plant-donate=tomato]').count(),0);
    assert.equal((await save()).inventory.tomatoSeed,1);
    assert.equal((await save()).inventory.tomato,3);
    await a(b(q.back,hall));
    if(roomProof){
     await openRoom();
     await walkPlant('ArrowUp',1,7.2,true);await walkPlant('ArrowLeft',0,3.08,true);
     await openTomatoRecord();
     assert.deepEqual(await stable(),paid,'the same donated record remains readable after restarting without charging the player again');
     console.log('PASS',q.lang,'the donated specimen record can be revisited from the preparation room after restarting');
    }
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,fallback?'2D':'WebGL','actual donations with failed-write retry, saved observation, study return and frozen movement in',q.wings,'same save after reopening');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
