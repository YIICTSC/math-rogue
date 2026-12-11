import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {armCivicStop,civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
const seasonalProof=process.env.ISLAND_GUIDE_SEASON_PROOF==='1';
const guideProof=seasonalProof||process.env.ISLAND_GUIDE_HALL_PROOF==='1';
const fallbackAll=process.env.ISLAND_BOARD_FORCE_2D==='1'||guideProof&&process.env.CIVIC_FALLBACK==='1';

const work=await mkdtemp(join(tmpdir(),'island-learning-board-'));
const shots=process.env.ISLAND_BOARD_SHOTS;
if(shots)await mkdir(shots,{recursive:true});
const titleURL='/island-board-test',key='gakuro-island-save-v1',first='2026-07-01T11:00:00+09:00';
const cases=[
 {lang:'ja',width:1280,height:800,subject:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,fallback:false},
 {lang:'en',width:390,height:844,subject:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,fallback:true},
 {lang:'hi',width:844,height:390,subject:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,fallback:false},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(work,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three','three/addons/loaders/GLTFLoader.js']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-board-launcher',configureServer(server){
    server.middlewares.use(titleURL,async(_req,res)=>{
     res.setHeader('Content-Type','text/html');
     res.end(await server.transformIndexHtml(titleURL,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
    });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port;
 for(const s of cases.filter(s=>!process.env.ISLAND_BOARD_CASE||process.env.ISLAND_BOARD_CASE.split(',').includes(s.lang))){
  const touch=s.lang!=='ja';
  const context=await browser.newContext({viewport:{width:s.width,height:s.height},hasTouch:touch,locale:s.lang==='en'?'en-US':'ja-JP',timezoneId:'Asia/Tokyo'});
  let assetRequests=0;
  await context.route('**/*',r=>{
   const requestURL=r.request().url();
   if(!requestURL.startsWith(url+'/'))return r.abort();
   if(/notice-board.*\.glb(?:[?#]|$)/.test(requestURL)){
    assetRequests++;
    if(s.lang==='hi')return r.fulfill({status:404,body:'test asset not available'});
   }
   return r.continue();
  });
  const page=await context.newPage(),errors=[];
  const hero=s.lang==='en'?'high-school-warrior':'magic-minato';
  if(guideProof)await routeCivicHero(page,hero);
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(guideProof?30000:80000);
  await page.addInitScript(({fallback,seasonalProof})=>{
   const get=HTMLCanvasElement.prototype.getContext;
   if(fallback)HTMLCanvasElement.prototype.getContext=function(name,...args){
    if(/^webgl/.test(name))return null;
    return get.call(this,name,...args);
   };
   if(seasonalProof&&globalThis.AudioContext){
    const Base=AudioContext;window.guideAudio=[];window.armGuideTheme=false;
    globalThis.AudioContext=class extends Base{
     constructor(...args){super(...args);this.guideCaptured=window.armGuideTheme;if(this.guideCaptured)window.guideAudio.push(this);}
     createOscillator(){const o=super.createOscillator();if(this.guideCaptured){const stop=o.stop.bind(o);o.stop=t=>stop(t+40);}return o;}
    };
   }
   const write=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
   Storage.prototype.setItem=function(key,text){
    if(window.failIslandBoard&&key===window.islandBoardKey)throw new DOMException('test capacity','QuotaExceededError');
    return write.call(this,key,text);
   };
   Storage.prototype.removeItem=function(key){
    if(window.failIslandBoard&&key===window.islandBoardKey)throw new DOMException('test capacity','QuotaExceededError');
    return remove.call(this,key);
   };
  },{fallback:s.fallback||fallbackAll,seasonalProof});
  await page.clock.setFixedTime(new Date(first));
  await page.goto(url+titleURL+'?lang='+s.lang+(process.env.ISLAND_MISSION_ASSIGNMENT_PROOF==='1'?'&mission-assignment=1':''),{waitUntil:'commit'});
  const card=page.locator('[data-mini-game-id=GAKURO_ISLAND]');
  try{await card.waitFor();}catch(e){
   console.error('Launcher did not appear',errors,await page.locator('body').innerText().catch(()=>''));throw e;
  }
  await page.evaluate(async({key,first,low,guideProof,hero})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const {islandFieldStations}=await import('/src/mini-games/gakuro-island/islandFieldStations.ts');
   const now=new Date(first).getTime(),base=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた',...(guideProof?{avatar:hero}:{})},now);
   const world=e.getIsland(base.seed),at=world.entities.find(p=>p.kind==='hall');
   const candidates=world.tiles.filter(p=>e.canWalk(world,p)&&Math.abs(at.x-p.x)+Math.abs(at.z-p.z)===1);
   const p=candidates.find(p=>p.x===at.x&&p.z>at.z)??candidates[0];
   if(!p)throw Error('No walkable tile at the hall');
   const station=islandFieldStations(e.getIslandForState(base)).find(x=>x.id==='board');
   if(!station)throw Error('Missing separate field board');
   const pos=guideProof?p:station;
   const st={...base,position:{x:pos.x,z:pos.z},coins:19,energy:13};
   if(guideProof){st.inventory.wood=4;st.inventory.stone=4;st.wardrobe={version:1,revision:1,owned:['petal'],wear:'petal'};st.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};st.salonStyle={version:1,revision:1,look:{shape:'clip',tone:'mint'}};}
   localStorage.setItem(key,e.writeIslandSave(st));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');return {x:at.x,z:at.z};
  },{key,first,guideProof,hero,low:process.env.ISLAND_BOARD_LOW==='1'});
  const hit=locator=>touch?locator.tap():locator.click();
  const enter=async()=>{
   await hit(card);
   const chooser=page.locator('[data-island-problem-entry]');
   await hit(chooser.getByRole('button',{name:s.subject,exact:true}));
   await hit(chooser.getByRole('button',{name:s.unit}).first());
   await hit(chooser.getByRole('button',{name:s.start}));
   await hit(page.getByRole('button',{name:s.resume}).first());
   await page.locator('[data-island-phase=field]').waitFor();
   await page.locator('[data-island-renderer="'+(s.fallback||fallbackAll?'2d':'webgl')+'"]').waitFor();
  };
  const entry=page.locator('[data-island-learning-board-open]'),board=page.locator('[data-island-learning-board]');
  const open=async()=>{await hit(entry);await board.waitFor();};
  const guideButton=page.getByRole('button',{name:{ja:'工作台を開く',en:'Open workshop',hi:'こうさくだいを ひらく'}[s.lang],exact:true});
  const closeGuide=async()=>{await hit(page.locator('.island-guide-hall-sheet>header>button').first());await page.locator('[data-island-guide-hall]').waitFor({state:'detached'});};
  const visual=board.locator('[data-island-learning-board-visual]');
  let webglErrors=[];
  page.on('console',msg=>{if(msg.type()==='error'&&webglErrors.length<10)webglErrors.push(msg.text());});
  const leave=async()=>{
   if(s.lang==='ja')await page.keyboard.press('Escape');
   else await hit(page.locator('.island-sheet>header>button').first());
   await board.waitFor({state:'detached'});
   await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-island-learning-board-open'));
  };
  const snapshot=()=>page.evaluate(k=>{
   const x=JSON.parse(localStorage.getItem(k)).state;
   return {...x,clockMinutes:null};
  },key);
  const readBoard=()=>page.evaluate(async k=>{
   const d=await import('/src/mini-games/gakuro-island/islandLearningBoardData.ts');
   const identity=JSON.parse(localStorage.getItem(k)).state;
   const storageKey=d.islandLearningBoardKey(identity);
   window.islandBoardKey=storageKey;
   return localStorage.getItem(storageKey);
  },key);
  await enter();
  // Settle the first legitimate field activity without visiting or preloading
  // the learning board whose non-mutation and lazy assets are under test.
  await hit(page.locator('.island-hud-actions button').first());
  await hit(page.locator('.island-modal-stack[role=dialog] > .island-sheet > header > button').or(page.locator('.island-sheet > header > button')).first());
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.residentProgression?.playedDays===1,key);
  if(process.env.ISLAND_MISSION_ASSIGNMENT_PROOF==='1'){
   const before=await snapshot();
   await open();
   const missions=page.locator('[data-island-missions]');
   await hit(missions.locator('summary'));
   assert.equal(await missions.locator('[data-island-mission] button:disabled').count(),7);
   assert.equal(await page.locator('[data-island-mission-picker]').count(),0);
   await leave();
   await hit(page.locator('.island-study-start'));
   const study=page.locator('[data-island-study]');
   await study.waitFor();
   const fromBoard=study.locator('.unit-board-return');
   if(await fromBoard.waitFor({timeout:1800}).then(()=>true,()=>false))await hit(fromBoard);
   await study.locator('[data-gamepad-zone=challenge-options]').first().waitFor();
   await hit(study.locator('header button'));
   assert.deepEqual(await snapshot(),before);
   assert.deepEqual(errors,[]);
   console.log('PASS assigned mode hides mission access and normal Study still opens assignment questions');
   await context.close();continue;
  }
  if(guideProof){
   const fallback=s.fallback||fallbackAll,room=page.locator('[data-island-guide-hall]'),view=room.locator('[data-civic-room=guideHall]');
   const before=await snapshot();
   await hit(guideButton);
   await view.and(room.locator('[data-store-renderer='+(fallback?'map':'webgl')+']')).waitFor();
   if(fallback)await view.locator('svg[role=img]').waitFor();
   else {
    const model=view.locator('[data-room-hero='+hero+'][data-room-wear=petal][data-room-look=satchel][data-room-hair=clip-mint]');
    await model.waitFor();
    if(process.env.ISLAND_HERO_ASSETS)await model.and(view.locator('[data-room-hero-render=model]')).waitFor();
   }
   await room.evaluate(n=>n.scrollIntoView({block:'center'}));
   const pose=()=>room.getAttribute('data-guide-hall-pose');
   const move=async(x,z,dx,dz,k)=>{
    const stop=await armCivicStop(page,{attr:'data-guide-hall-pose',x,z,dx,dz,key:k,tolerance:.22,touch,timeout:10000});
    if(!touch){await page.keyboard.down(k);try{await stop();}finally{await page.keyboard.up(k);}return;}
    const pad=await room.locator('.island-stick').boundingBox();assert(pad);
    const c=await context.newCDPSession(page),px=pad.x+pad.width*.37,py=pad.y+pad.height*.62;
    try{
     await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:px,y:py,id:1}]});
     await room.locator('.island-stick[data-active=true]').waitFor({timeout:2500});
     await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:px+dx*29,y:py+dz*29,id:1}]});
     await stop();
    }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   };
   assert.equal(await pose(),'3.000,5.000');
   assert.equal(await room.locator('[data-guide-hall-use]').count(),0);
   await move(3,2,0,-1,'KeyW');await move(5,2,1,0,'KeyD');
   await room.locator('[data-guide-hall-use=workshop]').waitFor();
   if(touch)await hit(room.locator('[data-guide-hall-use=workshop]'));else await page.keyboard.press('KeyE');
   await room.and(page.locator('[data-island-guide-hall=workshop]')).waitFor();
   if(seasonalProof){
    const shift=room.locator('[data-guide-hall-open=true]'),theme=room.locator('[data-dining-theme=guideHall]'),project=room.locator('[data-guide-hall-project=summer]');
    await shift.waitFor();
    const keeper=phase=>fallback?view.locator('[data-civic-staff-map=guideHall]'):view.locator('[data-room-keeper='+phase+']');
    await keeper('present').waitFor();
    await hit(room.locator('[data-guide-hall-start-project]'));await project.waitFor();
    await hit(project.locator('[data-guide-hall-option="0"]'));await project.locator('[data-guide-hall-retry]').waitFor();
    assert.equal(await project.getAttribute('data-guide-hall-step'),'0');
    await hit(project.locator('[data-guide-hall-option="2"]'));
    assert.equal(await project.getAttribute('data-guide-hall-step'),'1');
    await hit(project.locator('[data-guide-hall-option="1"]'));await project.locator('[data-guide-hall-retry]').waitFor();
    await hit(project.locator('[data-guide-hall-option="0"]'));await project.locator('[data-guide-hall-project-complete]').waitFor();
    if(fallback)await view.locator('[data-guide-hall-map-model=summer]').waitFor();
    else await view.locator('[data-room-display="2"]').waitFor();
    assert.deepEqual(await snapshot(),before,'seasonal model does not save, consume items or change energy');
    if(shots&&!fallback)await civicScreenshot(context,page,shots,'guide-hall-seasonal-workshop-'+s.lang);
    if(!fallback){
     await page.evaluate(()=>window.armGuideTheme=true);await hit(theme);
     await page.evaluate(()=>window.armGuideTheme=false);
     await theme.and(room.locator('[aria-pressed=true]')).waitFor();
     await page.waitForFunction(()=>window.guideAudio.some(a=>a.state==='running'));
    }
    await page.clock.setFixedTime(new Date('2026-07-01T18:00:00+09:00'));
    await room.locator('[data-guide-hall-open=false]').waitFor();
    await project.waitFor({state:'detached'});await theme.waitFor({state:'detached'});
    if(fallback)await keeper('away').waitFor({state:'detached'});
    else{
     await keeper('away').waitFor();
     await view.locator('[data-room-display="0"]').waitFor();
     await page.waitForFunction(()=>window.guideAudio.length===1&&window.guideAudio[0].state==='closed');
    }
    await room.locator('[data-guide-hall-use=workshop]').waitFor();
    console.log('PASS season two steps, sample, appropriate reset, timed guide, resources unchanged',s.lang,fallback?'map':'webgl + audio cleanup');
   }else if(shots&&!fallback)await civicScreenshot(context,page,shots,'guide-hall-workshop-'+s.lang);
   await hit(page.locator('[data-island-service=craft]'));
   await hit(page.locator('[data-island-recipe=lantern] button'));
   const crafted=await snapshot();
   assert.equal(crafted.inventory.wood,before.inventory.wood-1);
   assert.equal(crafted.inventory.stone,before.inventory.stone-1);
   assert.equal(crafted.inventory.lantern,before.inventory.lantern+1);
   assert.equal(crafted.energy,before.energy-1);
   for(const k of ['coins','position','facilityConstruction','customPaths'])assert.deepEqual(crafted[k],before[k],k);
   assert.equal(await room.locator('[data-guide-hall-use=learningBoard]').count(),0,'board is no longer an indoor service');
   assert.notEqual(await pose(),'3.000,5.000','room position persists while crafting');
   await hit(page.locator('[data-island-service-close]'));
   await closeGuide();
   await open();
   if(shots&&!fallback&&!seasonalProof)await civicScreenshot(context,page,shots,'outdoor-board-'+s.lang);
   await leave();
   await page.reload({waitUntil:'commit'});await enter();
   assert.deepEqual(await snapshot(),crafted,'workshop and return preserve island position and persist crafting');
   assetRequests=0;
   console.log('PASS Guide hall via field, real stations, input, avatar, crafting and save',s.lang,fallback?'map':'webgl');
  }
  const original=await snapshot();
  assert.equal(await readBoard(),null);
  assert.equal(assetRequests,0,'hall preview must not load before opening');
  const ready404=s.lang==='hi'&&!fallbackAll?page.waitForResponse(r=>/notice-board.*\.glb/.test(r.url())&&r.status()===404,{timeout:20000}):null;
  await open();
  if(s.lang==='ja'&&!fallbackAll)try{await board.locator('[data-island-learning-board-visual="webgl"] canvas').waitFor({timeout:7000});}catch(e){
   console.error('BOARD_VISUAL_DEBUG',await visual.getAttribute('data-island-learning-board-visual'),assetRequests,webglErrors);throw e;
  }
  if(ready404)await ready404;
  if(s.lang!=='ja'||fallbackAll)assert.equal(await visual.getAttribute('data-island-learning-board-visual'),'css');
  if(process.env.ISLAND_CODE_ENTRY_PROOF==='1'){
   const code=page.locator('[data-island-code-workshop]');
   await hit(code.locator('summary'));
   for(const block of ['water','step','step'])await hit(code.locator('[data-island-code-add="'+block+'"]'));
   await hit(code.locator('[data-island-code-run]'));
   await hit(code.locator('[data-island-code-finish]'));
   await code.locator('[data-island-code-result=complete]').waitFor();
   assert.deepEqual(await snapshot(),original,'test run cannot change the actual island');
   if(shots)await page.screenshot({path:join(shots,'island-code-entry-'+s.lang+'.png')});
   await hit(code.locator('summary'));
   console.log('PASS coding workshop via real board, unchanged island save',s.lang);
  }
  const topic=id=>board.locator('[data-island-learning-topic="'+id+'"]');
  const choice=i=>board.locator('label').filter({has:page.locator('[data-island-learning-choice="'+i+'"]')});
  const result=name=>board.locator('[data-island-learning-result="'+name+'"]');
  const submit=board.locator('[data-island-learning-submit]');
  const retry=board.locator('[data-island-learning-retry]');
  const answer=async i=>{await hit(choice(i));await hit(submit);};
  await hit(topic('math'));
  await answer(1);await result('incorrect').waitFor();assert.equal(await readBoard(),null);
  await hit(retry);
  await page.evaluate(()=>window.failIslandBoard=true);
  await answer(0);await result('save-failed').waitFor();assert.equal(await readBoard(),null);
  await page.evaluate(()=>window.failIslandBoard=false);
  await hit(retry);await hit(submit);await result('correct').waitFor();
  const math=await readBoard();assert.deepEqual(JSON.parse(math).completed,['math']);
  assert.equal(await topic('math').getAttribute('data-island-learning-complete'),'true');
  if(shots&&!guideProof)await page.screenshot({path:join(shots,'island-learning-'+s.lang+'.png')});
  await hit(topic('language'));
  await answer(1);await result('correct').waitFor();
  await hit(topic('science'));
  await answer(2);await result('correct').waitFor();
  const previous=await readBoard(), oldSubjects=['math','language','science'];
  assert.deepEqual(JSON.parse(previous),{version:1,completed:oldSubjects});
  await leave();
  assert.deepEqual(await snapshot(),original,'the optional board must not alter the normal island record or energy');
  await page.reload({waitUntil:'commit'});await enter();
  assert.equal(await readBoard(),previous,'existing three-subject v1 completion is retained');
  await open();
  const progress=board.locator('[data-island-learning-progress]');
  const checkCompleted=async ids=>{
   assert.deepEqual(JSON.parse(await readBoard()),{version:1,completed:ids});
   for(const id of ['math','language','science','social','english']){
    assert.equal(await topic(id).getAttribute('data-island-learning-complete'),String(ids.includes(id)));
   }
   assert.equal(await progress.getAttribute('data-island-learning-progress'),String(ids.length));
   assert.match(await progress.innerText(),new RegExp(ids.length+' / 5$'));
  };
  await checkCompleted(oldSubjects);
  const localized={
   ja:{social:['社会',/川で島の東と西/,/川の向こうに住む友だちの家/],english:['英語',/種を買ってもいいですか/,/種を自分の手元にほしい/]},
   en:{social:['Social studies',/east and west sides/,/friend’s home on the other bank/],english:['English',/politely asks whether you can buy seeds/,/Buying puts the seeds in your bag/]},
   hi:{social:['しゃかい',/しまの ひがしと にし/,/かわの むこうの ともだちの いえ/],english:['えいご',/たねを かっても いいですか/,/たねを じぶんの もちものに/]}
  }[s.lang];
  let complete=oldSubjects;
  for(const [id,correct] of [['social',1],['english',2]]){
   const [label,prompt,hint]=localized[id];
   assert.match(await topic(id).innerText(),new RegExp(label));
   await hit(topic(id));
   assert.match(await board.locator('legend').innerText(),prompt);
   const before=await readBoard();
   await answer(0);await result('incorrect').waitFor();
   assert.match(await result('incorrect').locator('p').innerText(),hint);
   await checkCompleted(complete);
   assert.equal(await readBoard(),before,'incorrect or hint leaves bytes unchanged');
   await hit(retry);
   assert.equal(await submit.isDisabled(),true,'incorrect answer retry requires a new selection');
   await page.evaluate(()=>window.failIslandBoard=true);
   await answer(correct);await result('save-failed').waitFor();
   await checkCompleted(complete);
   assert.equal(await readBoard(),before,'quota failure leaves old v1 record intact');
   await page.evaluate(()=>window.failIslandBoard=false);
   await hit(retry);await hit(submit);
   await result('correct').waitFor();
   complete=[...complete,id];
   await checkCompleted(complete);
  }
  if(shots&&!guideProof)await page.screenshot({path:join(shots,'island-learning-five-'+s.lang+'.png')});
  const all=await readBoard();
  await leave();await page.reload({waitUntil:'commit'});await enter();await open();
  assert.equal(await readBoard(),all,'five subjects survive returning through the launcher');
  await checkCompleted(complete);
  if(process.env.ISLAND_MISSION_ENTRY_PROOF==='1'){
   const missions=page.locator('[data-island-missions]'),mission=missions.locator('[data-island-mission=harvest]');
   await hit(missions.locator('summary'));
   if(process.env.ISLAND_MISSION_CATALOG_PROOF==='1'&&s.lang==='en'){
    const tabs=missions.locator('.island-mission-subjects');
    for(const [label,example,count] of [['Math','recipe',7],['Language arts','journal',6],['Science','weather',5],['Social studies','safety',5],['English','directions',4]]){
     await hit(tabs.getByRole('button',{name:label,exact:true}));
     assert.equal(await missions.locator('[data-island-mission]').count(),count);
     await missions.locator('[data-island-mission='+example+']').waitFor();
    }
    await hit(tabs.getByRole('button',{name:'Math',exact:true}));
   }
   await hit(mission.getByRole('button'));
   const picker=page.locator('[data-island-mission-picker]');
   await picker.waitFor();
   await hit(picker.getByRole('button',{name:s.subject,exact:true}));
   await hit(picker.getByRole('button',{name:s.unit}).first());
   await hit(picker.getByRole('button',{name:s.start}));
   const study=page.locator('[data-island-study]');
   await study.waitFor();
   await hit(study.locator('header button'));
   await study.waitFor({state:'detached'});
   assert.deepEqual(await snapshot(),original,'leaving an unanswered mission cannot grant rewards or alter the island');
   if(shots)await page.screenshot({path:join(shots,'island-mission-entry-'+s.lang+'.png')});
   console.log('PASS optional mission opens real question bank and cancels without mutation',s.lang);
   if(process.env.ISLAND_MISSION_SUBJECT_PROOF==='1'&&s.lang==='ja'){
    const chooseSubject=label=>hit(missions.locator('.island-mission-subjects').getByRole('button',{name:label,exact:true}));
    for(const [label,id,category,unit] of [['国語','journal','国語',/かんたんなにっき/],['生活・理科','garden','理科',/しょくぶつのせい長/],['社会','routes','社会',/地図の見方/]]){
     await chooseSubject(label);
     await hit(missions.locator('[data-island-mission='+id+'] button'));
     await picker.waitFor();
     await hit(picker.getByRole('button',{name:category,exact:true}));
     if(category!=='国語'){
      const thirdGrade=picker.getByRole('button',{name:/^(小学)?3年(生)?$/});
      if(await thirdGrade.count())await hit(thirdGrade.first());
     }
     await hit(picker.getByRole('button',{name:unit}).first());
     await hit(picker.getByRole('button',{name:s.start}));
     await study.waitFor();
     const returnFromBoard=study.locator('.unit-board-return');
     if(await returnFromBoard.waitFor({timeout:1800}).then(()=>true,()=>false))await hit(returnFromBoard);
     await study.locator('[data-gamepad-zone=challenge-options]').first().waitFor();
     await hit(study.locator('header button'));await study.waitFor({state:'detached'});
     assert.deepEqual(await snapshot(),original);
     console.log('PASS Japanese mission question bank',category);
    }
    await chooseSubject('算数');
   }
   if(process.env.ISLAND_MISSION_ENGLISH_PROOF==='1'&&s.lang==='en'){
    await hit(missions.locator('.island-mission-subjects').getByRole('button',{name:'English',exact:true}));
    await hit(missions.locator('[data-island-mission=directions] button'));
    await picker.waitFor();
    await hit(picker.getByRole('button',{name:'Grade 5',exact:true}));
    await study.waitFor();
    const options=study.locator('[data-gamepad-zone=challenge-options]').first();
    const returnFromBoard=study.locator('.unit-board-return');
    if(await returnFromBoard.waitFor({timeout:1800}).then(()=>true,()=>false))await hit(returnFromBoard);
    await options.waitFor();
    await hit(study.locator('header button'));
    assert.deepEqual(await snapshot(),original,'English language mission does not grant rewards until answered');
    await hit(missions.locator('.island-mission-subjects').getByRole('button',{name:'Math',exact:true}));
    console.log('PASS English-localized EFL route opens the existing Grade 5 bank');
   }
   if(process.env.ISLAND_MISSION_REWARD_PROOF==='1'&&s.lang==='en'){
    const startMission=async()=>{
     await hit(mission.getByRole('button'));await picker.waitFor();
     await hit(picker.getByRole('button',{name:s.subject,exact:true}));
     await hit(picker.getByRole('button',{name:s.unit}).first());
     await hit(picker.getByRole('button',{name:s.start}));await study.waitFor();
    };
    const answerMission=async()=>{
     const returnFromBoard=study.locator('.unit-board-return');
     if(await returnFromBoard.waitFor({timeout:1800}).then(()=>true,()=>false))await hit(returnFromBoard);
     const q=(await study.locator('.general-challenge-question h3').innerText()).normalize('NFKC').trim();
     const options=study.locator('[data-gamepad-zone=challenge-options]');
     const optionLabels=(await options.allTextContents()).map(label=>label.normalize('NFKC').trim());
     const expected=await page.evaluate(async ({q,optionLabels})=>{
      const {NATIVE_ENGLISH_UNIT_DATA}=await import('/src/data/subjects/native_english_units.ts');
      return NATIVE_ENGLISH_UNIT_DATA.NATIVE_MATH_G1_ADD_SUB_20.find(p=>p.question.normalize('NFKC').trim()===q&&optionLabels.includes(p.answer.normalize('NFKC').trim()))?.answer;
     },{q,optionLabels});
     assert(expected,q+'; '+optionLabels.join('|'));
     await hit(options.filter({hasText:new RegExp('^'+expected.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')}));
    };
    const finishMission=async()=>{await hit(study.locator('header button'));await study.waitFor({state:'detached'});};
    await page.evaluate(k=>{
     const set=Storage.prototype.setItem;window.endMissionQuotaTest=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(key,value){
      if(key===k&&JSON.parse(value).state.learningMissions)throw new DOMException('test only','QuotaExceededError');
      return set.call(this,key,value);
     };
    },key);
    await startMission();await answerMission();await finishMission();
    assert.deepEqual(await snapshot(),original,'quota rejection cannot pay or record the mission');
    await page.evaluate(()=>window.endMissionQuotaTest());
    await startMission();await answerMission();await finishMission();
    assert.equal((await snapshot()).energy,original.energy+5);
    assert.deepEqual((await snapshot()).learningMissions,{version:1,completed:['harvest']});
    await startMission();await answerMission();await finishMission();
    assert.equal((await snapshot()).energy,original.energy+8,'repeat gives ordinary study refill, not first-clear bonus');
    await leave();await page.reload({waitUntil:'commit'});await enter();await open();
    assert.deepEqual((await snapshot()).learningMissions,{version:1,completed:['harvest']});
    await hit(missions.locator('summary'));await mission.locator('button').waitFor();
    assert.equal(await mission.getAttribute('data-complete'),'true');
    if(process.env.ISLAND_CODE_SAVE_PROOF==='1'){
     const workshop=page.locator('[data-island-code-workshop]');
     await hit(workshop.locator('summary'));
     for(const block of ['water','step','step'])await hit(workshop.locator('[data-island-code-add="'+block+'"]'));
     await hit(workshop.locator('[data-island-code-run]'));await hit(workshop.locator('[data-island-code-finish]'));
     assert.equal((await snapshot()).workshopLessons,undefined);
     await page.evaluate(k=>{
      const set=Storage.prototype.setItem;window.endWorkshopQuota=()=>{Storage.prototype.setItem=set;};
      Storage.prototype.setItem=function(key,value){
       if(key===k&&JSON.parse(value).state.workshopLessons)throw new DOMException('test only','QuotaExceededError');
       return set.call(this,key,value);
      };
     },key);
     const save=workshop.locator('[data-island-code-save]');
     await hit(save);await workshop.locator('[data-island-code-save-status=failed]').waitFor();
     assert.equal((await snapshot()).workshopLessons,undefined);
     await page.evaluate(()=>window.endWorkshopQuota());
     await hit(save);await workshop.locator('[data-island-code-save-status=saved]').waitFor();
     assert.deepEqual((await snapshot()).workshopLessons,{version:1,completed:['water']});
     assert.equal((await snapshot()).energy,original.energy+8,'lesson checkpoints never add energy');
     await leave();await page.reload({waitUntil:'commit'});await enter();await open();
     await hit(workshop.locator('summary'));
     assert.match(await workshop.locator('[data-island-code-lesson=water]').innerText(),/✓/);
     console.log('PASS optional coding clear, quota retry, and restored checkmark',s.lang);
    }
    await leave();
    assert.deepEqual(errors,[]);
    console.log('PASS mission answer, atomic quota retry, bonus once, reload',s.lang);
    await context.close();
    continue;
   }
  }
  await leave();
  assert.deepEqual(await snapshot(),original);
  assert.deepEqual(errors,[]);
  if(seasonalProof&&!s.fallback&&!fallbackAll){
   await page.clock.setFixedTime(new Date('2026-07-02T08:01:00+09:00'));
   await hit(guideButton);
   const theme=page.locator('[data-dining-theme=guideHall]');
   await theme.waitFor();
   await page.evaluate(()=>window.armGuideTheme=true);await hit(theme);
   await page.evaluate(()=>window.armGuideTheme=false);
   await page.waitForFunction(()=>window.guideAudio.length===1&&window.guideAudio[0].state==='running');
   await closeGuide();
   await page.waitForFunction(()=>window.guideAudio[0].state==='closed');
   console.log('PASS theme starts after reopening and room exit closes AudioContext before natural ending');
  }
  if(s.lang==='en'||fallbackAll)assert.equal(assetRequests,0,'no WebGL must not try a model download');
  else assert(assetRequests>=1,'normal and 404 cases should request the model');
  await context.close();
  console.log('PASS real island learning board',s.lang,s.width,s.height,'five topics, old v1 3/5 -> 5/5, localized corrective hints, retry both after quota, reload, island payload unchanged, model request count',assetRequests);
 }
}finally{await browser?.close();await vite?.close();await rm(work,{recursive:true,force:true});}
