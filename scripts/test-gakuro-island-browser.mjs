import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';
import assert from 'node:assert/strict';
import {walkMuseumAisle} from './fixtures/island-museum-walk-browser.mjs';
import {mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
let vite,browser;
const launch=()=>chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
 args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
const errors=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await launch();
 let page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  // Count actual draws on the outdoor canvas, not other overlays or browser
  // frames, and never configure the application from this observer.
  const draws=new WeakMap();
  const proto=WebGL2RenderingContext.prototype,clear=proto.clear;
  proto.clear=function(...args){draws.set(this.canvas,(draws.get(this.canvas)??0)+1);return clear.apply(this,args);};
  window.islandDrawCount=canvas=>draws.get(canvas)??0;
 });
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 const contextAction=async(target,method='tap')=>{
   const hud=page.locator('[data-island-context-actions]');
   const action=typeof target==='string'?hud.getByRole('button',{name:target,exact:true,includeHidden:true}):target;
   await action.waitFor({state:'attached'}); // The nearby action must really exist.
   if(!await action.isVisible()){
     const more=hud.locator('details.island-hud-more');
     assert.equal(await more.getAttribute('open'),null);
     await more.locator('summary')[method]();
     assert.equal(await more.getAttribute('open'),'');
   }
   await action.waitFor({state:'visible'});
   await action[method]();
 };
 await page.goto(url);
 let card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 const kotoba=page.locator('button[data-mini-game-id=KOTOBA_LIFE]');
 const chooseIsland=async()=>{
   await card.click();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.locator('.main-mode-selection-screen').waitFor();
   const heading=entry.locator('.study-heading h2');
   await heading.waitFor({state:'attached'});
   assert.equal((await heading.textContent()).trim(),'モード選択');
   // The shared picker hides only its decorative heading in short landscape.
   // Verify the same actual picker and retain the visible heading check elsewhere.
   const compact=await page.evaluate(()=>matchMedia('(orientation: landscape) and (max-height: 600px)').matches);
   if(compact)assert.equal(await heading.isVisible(),false,'Short landscape intentionally folds the heading');
   else await entry.getByRole('heading',{name:'モード選択',exact:true}).waitFor();
   await page.screenshot({path:join(output,'island-problem-choice.png')});
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card.waitFor();
 assert.equal(await card.isEnabled(),true,'No points or clears are required');
 assert.equal(await card.evaluate(el=>el.previousElementSibling?.dataset.miniGameId),'KOTOBA_LIFE','Island follows Kotoba Biyori');
 assert.equal(await page.locator('.mini-game-select-grid button').first().getAttribute('data-mini-game-id'),'MUSIC_CREATOR');
 await card.locator('.mini-game-select-card-icon img').evaluate(async img=>{
  if(!img.currentSrc.includes('/mini-game-launcher/gakuro-island.webp'))throw Error('Island needs its own small icon');
  await img.decode();
  if(img.naturalWidth!==img.naturalHeight)throw Error('Expected square menu artwork');
 });
 for(const [width,height,file] of [[1280,800,'menu-desktop.png'],[390,844,'menu-phone.png'],[844,390,'menu-landscape.png']]){
  await page.setViewportSize({width,height});
  // Read both cards in one layout pass after changing the viewport.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const [islandBounds,kotobaBounds]=await page.locator('button[data-mini-game-id=GAKURO_ISLAND],button[data-mini-game-id=KOTOBA_LIFE]').evaluateAll(
    nodes=>nodes.reverse().map(el=>{const {width,height}=el.getBoundingClientRect();return {width,height};}));
  assert(islandBounds&&kotobaBounds&&Math.abs(islandBounds.height-kotobaBounds.height)<2&&Math.abs(islandBounds.width-kotobaBounds.width)<2,
   'Island and Kotoba cards use equal grid cells at '+width+'×'+height+' (measured '+JSON.stringify([islandBounds,kotobaBounds])+')');
  assert.notEqual(await card.evaluate(el=>getComputedStyle(el).gridColumn),'1 / -1','Island cannot span the grid');
  await page.screenshot({path:join(output,file)});
 }
 await page.setViewportSize({width:1280,height:800});
 await chooseIsland();
 await page.getByRole('heading',{name:'ひろがれ学ロアイランド'}).waitFor();
 await page.screenshot({path:join(output,'title.png')});
 await button('はじめから').click();
 assert.equal(await page.getByRole('group',{name:'島候補'}).count(),0);
 assert.equal(await page.locator('[data-island-tent-option]').count(),8);
 await page.getByLabel('島の名前').fill('はるかぜ島');
 await page.getByLabel('プレイヤーの名前').fill('せかい');
 const hero=page.getByRole('combobox',{name:'主人公を選ぶ'});
 assert.equal(await hero.locator('optgroup[label="高校編"] option').count(),9);
 assert.equal(await hero.locator('optgroup[label="マジック編"] option').count(),17);
 await hero.selectOption('high-school-warrior');
 await page.locator('.island-hero-thumb img').evaluate(img=>img.decode());
 await page.screenshot({path:join(output,'hero-picker.png')});
 await button('島へ出発').click();
 await page.locator('[data-island-phase=field]').waitFor();
 await page.locator('[data-island-renderer=webgl] canvas').waitFor();
 await page.locator('[data-island-hero-ready="high-school-warrior"]').waitFor();
 await page.evaluate(async()=>{ const {getIsland,ISLAND_SAVE_KEY,readIslandSave}=await import('/src/mini-games/gakuro-island/engine.ts'); const save=readIslandSave(localStorage.getItem(ISLAND_SAVE_KEY)); if(save.seed!=='ribbon-river'||save.name!=='はるかぜ島')throw Error('wrong island saved'); if(getIsland(save.seed).tiles.length<200)throw Error('no useful island'); });
 await page.screenshot({path:join(output,'field-desktop.png')});
 const energy=()=>page.locator('[data-island-energy]').getAttribute('data-island-energy').then(Number);
 const energyBefore=await energy();
 await page.setViewportSize({width:390,height:844});
 const [studyBox,interactBox]=await Promise.all([button('問題').boundingBox(),button('しらべる').boundingBox()]);
 assert(studyBox&&interactBox&&studyBox.x<interactBox.x&&Math.abs(studyBox.y-interactBox.y)<4,'Study stays left of Interact on phones');
 const savedPlace=await page.locator('[data-island-position]').getAttribute('data-island-position');
 const fieldCanvas=page.locator('[data-island-scene][data-island-renderer=webgl] canvas').first();
 const sameCanvas=await fieldCanvas.elementHandle();
 assert(sameCanvas);
 const countFrames=async()=>fieldCanvas.evaluate(c=>new Promise(resolve=>{
  requestAnimationFrame(()=>{const before=window.islandDrawCount(c);setTimeout(()=>resolve(window.islandDrawCount(c)-before),220);});
 }));
 const sceneFrame=(mode)=>page.locator('[data-island-scene] [data-island-frame-mode="'+mode+'"]');
 await sceneFrame('active').waitFor();
 const firstDraw=await fieldCanvas.evaluate(c=>window.islandDrawCount(c));
 await page.waitForFunction(({canvas,count})=>window.islandDrawCount(canvas)>count,{canvas:sameCanvas,count:firstDraw});
 await button('問題').tap();
 const study=page.locator('[data-island-study]');
 await sceneFrame('backdrop').waitFor();
 assert.equal(await countFrames(),0,'A static outdoor backdrop avoids drawing during Study');
 assert(await fieldCanvas.evaluate((c,first)=>c===first,sameCanvas),'Study keeps the visible outdoor canvas');
 const boardReturn=study.locator('.unit-board-return');
 if(await boardReturn.waitFor({timeout:2500}).then(()=>true,()=>false))await boardReturn.click();
 for(let index=1;index<=5;index++){
   const stem=await study.locator('.basic-challenge-question h3').innerText();
   const nums=stem.match(/\d+/g).map(Number);
   assert.equal(nums.length,2,stem);
   const correct=nums[0]+nums[1],opts=study.locator('[data-gamepad-zone=challenge-options]');
   if(index===1){
     await opts.filter({hasNotText:new RegExp('^'+correct+'$')}).first().click();
   }else{
     await opts.filter({hasText:new RegExp('^'+correct+'$')}).click();
   }
   await page.locator('[data-island-question="'+(index+1)+'"]').waitFor();
   assert.equal(await energy(),energyBefore+3*Math.max(0,index-1));
 }
 await page.screenshot({path:join(output,'island-learning-phone.png')});
 const pausedDraw=await fieldCanvas.evaluate(c=>window.islandDrawCount(c));
 await study.getByRole('button',{name:'島へ戻る'}).tap();
 await sceneFrame('active').waitFor();
 assert(await fieldCanvas.evaluate((c,first)=>c===first,sameCanvas),'Study resumes drawing on the original field');
 await page.waitForFunction(({canvas,count})=>window.islandDrawCount(canvas)>count,{canvas:sameCanvas,count:pausedDraw});
 await sameCanvas.dispose();
 await study.waitFor({state:'detached'});
 assert.equal(await page.locator('[data-island-position]').getAttribute('data-island-position'),savedPlace);
 await page.screenshot({path:join(output,'island-energy-phone.png')});
 await page.setViewportSize({width:1280,height:800});
 const pos=()=>page.evaluate(()=>document.querySelector('[data-island-position]').getAttribute('data-island-position'));
 const before=await pos();
 await page.keyboard.press('ArrowUp');
 if(await pos()===before)await page.keyboard.press('ArrowRight');
 assert.notEqual(await pos(),before,'Gameplay movement works with keyboard');

 // Move to an accessible gathering point using the same path valid inputs use,
 // then interact through the rendered HUD rather than writing game state.
 const route=await page.evaluate(async()=>{
  const {getIsland,canWalk,interact,readIslandSave,ISLAND_SAVE_KEY}=await import('/src/mini-games/gakuro-island/engine.ts');
  const [px,pz]=document.querySelector('[data-island-position]').getAttribute('data-island-position').split(',').map(Number);
  const map=getIsland('ribbon-river'),queue=[[px,pz,[]]],visited=new Set([px+','+pz]);
  const save=readIslandSave(localStorage.getItem(ISLAND_SAVE_KEY));
  for(const [x,z,keys] of queue){
    if(interact({...save,position:{x,z}}).code==='gathered')return keys;
    for(const [dx,dz,key] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
      const k=(x+dx)+','+(z+dz);
      if(!visited.has(k)&&canWalk(map,{x:x+dx,z:z+dz})){visited.add(k);queue.push([x+dx,z+dz,[...keys,key]]);}
    }
  }
  return null;
 });
 assert(route,'A resource is reachable by walking');for(const key of route)await page.keyboard.press(key);
 await button('しらべる').click();
 await page.locator('.island-message').filter({hasText:/手に入れました/}).waitFor();
 assert.equal(await energy(),energyBefore+11,'A successful gather spends exactly one energy');
 await button('アイランドノート').click();
 await page.locator('.island-list li').first().waitFor();
 await page.getByRole('button',{name:'島の地図',exact:true}).last().click();
 await page.getByRole('dialog',{name:'島の地図'}).locator('canvas').waitFor();
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').click();
   await button('閉じる').click();
 await page.setViewportSize({width:390,height:844});
 const runway=await page.evaluate(async()=>{
   const {canWalk,getIsland}=await import('/src/mini-games/gakuro-island/engine.ts');
   const map=getIsland('ribbon-river'), [px,pz]=document.querySelector('[data-island-position]').getAttribute('data-island-position').split(',').map(Number);
   const directions=[[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']];
   const queue=[[px,pz,[]]],seen=new Set([px+','+pz]);
   for(const [x,z,path] of queue){
     const clear=(dx,dz)=>canWalk(map,{x:x+dx,z:z+dz});
     if([0,1,2,3,4,5].every(dx=>[0,-1,-2].every(dz=>clear(dx,dz))))return path;
     for(const [dx,dz,k] of directions){
       const id=(x+dx)+','+(z+dz);
       if(!seen.has(id)&&clear(dx,dz)){seen.add(id);queue.push([x+dx,z+dz,[...path,k]]);}
     }
   }
   return null;
 });
 assert(runway,'Open test ground is reachable');
 for(const key of runway)await page.keyboard.press(key);
 const stick=page.getByRole('group',{name:'移動',exact:true});
 const pose=()=>page.locator('[data-island-pose]').getAttribute('data-island-pose').then(value=>value.split(',').map(Number));
 // Input dispatch can finish before React commits the last movement frame.
 const flushPose=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const [keyX,keyZ]=await pose();
 await page.keyboard.down('KeyW');await page.keyboard.down('KeyD');
 const diag=await page.waitForFunction(([x,z])=>{
   const [a,b]=document.querySelector('[data-island-pose]').dataset.islandPose.split(',').map(Number);
   return a-x>.12&&z-b>.12?[a-x,z-b]:false;
 },[keyX,keyZ]).then(handle=>handle.jsonValue());
 await page.keyboard.up('KeyW');await page.keyboard.up('KeyD');
 assert(Math.abs(diag[0]-diag[1])<.33,'W+D travel continuously on both axes');
 await flushPose();
 const atRest=await pose();
 await page.waitForTimeout(300);
 assert.deepEqual(await pose(),atRest,'Releasing both movement keys stops travel');
 const size=await stick.boundingBox();assert(size);
 const cx=Math.round(size.x+size.width/2),cy=Math.round(size.y+size.height/2);
 const client=await page.context().newCDPSession(page);
 const touch=(type,x=cx,y=cy)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y,id:1}]});
 const delta=()=>pos().then(value=>value.split(',').map(Number));
 const [startX,startZ]=await delta();
 await touch('touchStart');
 await page.waitForTimeout(260);
 assert.deepEqual(await delta(),[startX,startZ],'The center does not move the player');
 const [stickX,stickZ]=await pose();
 await touch('touchMove',cx+35,cy-16);
 const angle=await page.waitForFunction(([x,z])=>{
   const [a,b]=document.querySelector('[data-island-pose]').dataset.islandPose.split(',').map(Number);
   return a-x>.19&&z-b>.07?[a-x,z-b]:false;
 },[stickX,stickZ]).then(handle=>handle.jsonValue());
 assert(angle[1]/angle[0]>.25&&angle[1]/angle[0]<.68,'An off-axis stick tilt carries the actual 360-degree direction');
 await touch('touchMove',cx+35,cy);
 await page.waitForFunction(x=>Number(document.querySelector('[data-island-position]').dataset.islandPosition.split(',')[0])>=x+2,startX);
 await touch('touchMove',cx,cy-36);
 await touch('touchMove',cx,cy-38);
 await page.waitForFunction(z=>Number(document.querySelector('[data-island-position]').dataset.islandPosition.split(',')[1])<z,startZ);
 await touch('touchEnd');
 await page.waitForFunction(()=>document.querySelector('[data-island-stick]').dataset.active==='false');
 await flushPose();
 const released=await pose();
 await page.waitForTimeout(300);
 assert.deepEqual(await pose(),released,'Releasing the stick stops movement');
 assert.equal(await stick.getAttribute('data-active'),'false','The stick resets after release');
 await touch('touchStart');
 await touch('touchMove',cx-32,cy);
 await touch('touchCancel');
 await page.waitForFunction(()=>document.querySelector('[data-island-stick]').dataset.active==='false');
 await flushPose();
 const canceled=await pose();
 await page.waitForTimeout(300);
 assert.deepEqual(await pose(),canceled,'Canceled touch cannot leave movement running');
 assert.equal(await stick.getAttribute('data-active'),'false','Canceled touch resets the stick');
 await client.detach();
 await page.screenshot({path:join(output,'field-phone.png')});
 await page.setViewportSize({width:844,height:390});
 const bottom=await button('しらべる').boundingBox();assert(bottom&&bottom.y+bottom.height<=390);
 await page.screenshot({path:join(output,'field-landscape.png')});
 const returnPos=await pos();
 await button('島のタイトルへ').click();
 await page.reload();
 await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 assert.equal(await pos(),returnPos,'Continue restores the saved position');
 assert.equal(await page.evaluate(async()=>{const {ISLAND_SAVE_KEY}=await import('/src/mini-games/gakuro-island/engine.ts');return JSON.parse(localStorage.getItem(ISLAND_SAVE_KEY)).state.name;}),'はるかぜ島');
 const walkTo=async target=>{
   const path=await page.evaluate(async target=>{
     const {canWalk,canStepIslandSurface,getResidents,interact,readIslandSave,ISLAND_SAVE_KEY}=await import('/src/mini-games/gakuro-island/engine.ts');
     const {getIslandTraversal}=await import('/src/mini-games/gakuro-island/islandBridgeTopology.ts');
     const {nearbyIslandDoors}=await import('/src/mini-games/gakuro-island/islandDoorway.ts');
     const {nearbyInsect}=await import('/src/mini-games/gakuro-island/insects.ts');
     const {beginDive}=await import('/src/mini-games/gakuro-island/diving.ts');
     const {fossilSites}=await import('/src/mini-games/gakuro-island/fossils.ts');
     const {farmPlots}=await import('/src/mini-games/gakuro-island/farm.ts');
     const {enterHome,homeEntrance}=await import('/src/mini-games/gakuro-island/home.ts');
     const {fishingSpot}=await import('/src/mini-games/gakuro-island/fishing.ts');
     const save=readIslandSave(localStorage.getItem(ISLAND_SAVE_KEY));
     const map=getIslandTraversal(save);
     const [x,z]=document.querySelector('[data-island-position]').dataset.islandPosition.split(',').map(Number);
     const doorway=target==='home-side'?homeEntrance(save):null;
     const isDoor=(x,z)=>doorway?.x===x&&doorway.z===z;
     const landmark=map.entities.find(e=>e.id===target);
     const publicDoor=doorway?{key:'home',point:doorway}:landmark?{key:landmark.id,point:{x:landmark.x,z:landmark.z+1}}:null;
     const atPublicDoor=p=>publicDoor&&nearbyIslandDoors([publicDoor],p,tile=>canWalk(map,tile)).length>0;
     const queue=[[x,z,[]]],seen=new Set([x+','+z]);
     for(const [px,pz,keys] of queue){
       const simulated={...save,position:{x:px,z:pz}};
       const result=interact(simulated);
       if(target==='home-side'&&!isDoor(px,pz)&&enterHome(simulated)&&atPublicDoor(simulated.position))return keys;
       if(target==='resident'&&getResidents(simulated).some(e=>Math.abs(e.x-px)+Math.abs(e.z-pz)<=1))return keys;
       if((target==='wood'&&result.state.inventory.wood>save.inventory.wood)||(target==='stone'&&result.state.inventory.stone>save.inventory.stone)||(target==='fossil'&&fossilSites(simulated).some(s=>s.available&&Math.abs(s.x-px)+Math.abs(s.z-pz)<=1))||(target==='farm'&&farmPlots(simulated).some(s=>Math.abs(s.x-px)+Math.abs(s.z-pz)<=1))||((target==='shop'||target==='hall')&&atPublicDoor(simulated.position))||(target==='water'&&fishingSpot(simulated))||(target==='insect'&&nearbyInsect(simulated))||(target==='coast'&&beginDive(simulated)))return keys;
       for(const [dx,dz,k] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
         const id=(px+dx)+','+(pz+dz);
         if(!seen.has(id)&&!isDoor(px+dx,pz+dz)&&canStepIslandSurface(save,{x:px,z:pz},{x:px+dx,z:pz+dz})){seen.add(id);queue.push([px+dx,pz+dz,[...keys,k]]);}
       }
     }
     return null;
   },target);
   assert(path,'Reachable fishing objective: '+target);
   for(const key of path){
     const before=await pos();
     await page.keyboard.press(key);
     assert.notEqual(await pos(),before,'Every planned key step applies before the next interaction ('+target+')');
   }
 };
 await walkTo('wood');await button('しらべる').click();
 await walkTo('hall');await contextAction('工作台を開く','click');
 await page.locator('[data-island-service=craft]').click();
 await page.getByRole('dialog',{name:'工作台'}).locator('li').filter({hasText:'つりざお'}).getByRole('button',{name:'作る'}).click();
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').click();
   await button('閉じる').click();
 await walkTo('water');
 await contextAction('つりをする','click');
 await page.locator('[data-island-fishing=waiting]').waitFor();
 await button('ひきあげる').click();
 await page.getByText('早すぎた！ウキが沈むまで待とう。').waitFor();
 await page.setViewportSize({width:390,height:844});
 await contextAction('つりをする','tap');
 // Capture proof after the input instead of using up the real bite window.
 await page.locator('[data-island-fishing=bite]').waitFor();
 await page.keyboard.press('KeyE');
 await page.getByText(/つれた！/).waitFor();
 await page.screenshot({path:join(output,'fishing-phone.png')});
 await button('アイランドノート').tap();await button('魚図鑑').tap();
 assert.equal(await page.locator('[data-fish-discovered=true]').count(),1);
 await page.screenshot({path:join(output,'fish-guide-phone.png')});
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await button('島のタイトルへ').click();await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 await button('アイランドノート').tap();await button('魚図鑑').tap();
 assert.equal(await page.locator('[data-fish-discovered=true]').count(),1,'Fish guide survives reload');
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await walkTo('insect');
 await contextAction('虫をとる','tap');
 await page.getByText('案内所の工作台で虫とりあみを作ろう。').waitFor();
 await walkTo('wood');await button('しらべる').click();
 await walkTo('hall');await contextAction('工作台を開く','click');
 await page.locator('[data-island-service=craft]').click();
 await page.getByRole('dialog',{name:'工作台'}).locator('li').filter({hasText:'虫とりあみ'}).getByRole('button',{name:'作る'}).click();
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').click();
   await button('閉じる').click();
 await walkTo('insect');
 await page.waitForTimeout(700); // Let the camera settle at the bug before capturing the progress image.
 await page.screenshot({path:join(output,'bug-catching-phone.png')});
 await contextAction('虫をとる','tap');
 await page.getByText(/つかまえた！/).waitFor();
 await button('アイランドノート').tap();await button('虫図鑑').tap();
 assert.equal(await page.locator('[data-island-bug-found=true]').count(),1);
 await page.screenshot({path:join(output,'bug-guide-phone.png')});
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await button('島のタイトルへ').click();await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 await button('アイランドノート').tap();await button('虫図鑑').tap();
 assert.equal(await page.locator('[data-island-bug-found=true]').count(),1,'Bug guide survives reload');
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await page.locator('[data-island-hero-ready="high-school-warrior"]').waitFor();
 await button('アイランドノート').tap();await button('設定').tap();
 await hero.selectOption('magic-akari');
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await page.locator('[data-island-hero-ready="magic-akari"]').waitFor();
 await page.screenshot({path:join(output,'magic-hero-field-phone.png')});
 await button('島のタイトルへ').click();await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 await page.locator('[data-island-hero-ready="magic-akari"]').waitFor();
 await walkTo('coast');
 const shore=await pos();
 await contextAction('海に入る','tap');
 await page.locator('[data-island-dive=surface]').waitFor();
 assert.notEqual(await pos(),shore);
 const diveRoute=await page.evaluate(async shore=>{
   const {readIslandSave,ISLAND_SAVE_KEY}=await import('/src/mini-games/gakuro-island/engine.ts');
   const {beginDive,moveDive,seaSpots}=await import('/src/mini-games/gakuro-island/diving.ts');
   const [x,z]=shore.split(',').map(Number),base={...readIslandSave(localStorage.getItem(ISLAND_SAVE_KEY)),position:{x,z}};
   const first=beginDive(base),seen=new Set([first.position.x+','+first.position.z]),queue=[[first,[]]];
   for(const [dive,keys] of queue){
     if(seaSpots(base,dive).some(p=>p.available&&p.x===dive.position.x&&p.z===dive.position.z))return keys;
     for(const [dx,dz,k] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
       const next=moveDive(base,dive,dx,dz),key=next.position.x+','+next.position.z;
       if(!seen.has(key)){seen.add(key);queue.push([next,[...keys,k]]);}
     }
   }
   return null;
 },shore);
 assert(diveRoute,'An available seabed discovery is reachable');
 for(const key of diveRoute)await page.keyboard.press(key);
 await page.waitForTimeout(650);
 await page.screenshot({path:join(output,'sea-swim-phone.png')});
 await button('もぐる').tap();
 await page.locator('[data-island-dive=underwater]').waitFor();
 await page.waitForTimeout(550);
 await button('海の幸をとる').tap();
 await page.getByText(/海の幸を見つけた！/).waitFor();
 await contextAction('岸に戻る','tap');assert.equal(await pos(),shore,'Return to the starting coast');
 await button('アイランドノート').tap();await button('海の幸図鑑').tap();
 assert.equal(await page.locator('[data-island-sea-found=true]').count(),1);
 await page.screenshot({path:join(output,'sea-guide-phone.png')});
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await walkTo('fossil');
 await page.locator('[data-island-fossil-markers=glb]').waitFor();
 const missingToolEnergy=await energy();
 await contextAction('ここを掘る','tap');
 await page.getByText('工作台でシャベルを作ろう。').waitFor();
 assert.equal(await energy(),missingToolEnergy,'Missing tool does not spend energy');
 await walkTo('wood');await button('しらべる').tap();
 await walkTo('stone');await button('しらべる').tap();
 await walkTo('hall');await contextAction('工作台を開く','tap');
 await page.locator('[data-island-service=craft]').tap();
 await page.getByRole('dialog',{name:'工作台'}).locator('li').filter({hasText:'シャベル'}).getByRole('button',{name:'作る'}).tap();
 await page.getByRole('dialog',{name:'工作台'}).getByText('シャベルができました。').waitFor();
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await walkTo('fossil');
 await page.waitForTimeout(500);
 await page.screenshot({path:join(output,'fossil-dig-phone.png')});
 const beforeDig=await energy();
 await contextAction('ここを掘る','tap');
 await page.getByText(/未鑑定の化石を掘り出した/).waitFor();
 assert.equal(await energy(),beforeDig-1);
 const afterDig=await energy();
 await page.keyboard.press('KeyG');
 assert.equal(await energy(),afterDig,'An extra attempt at the same position does not spend energy');
 await walkTo('hall');await contextAction('工作台を開く','tap');
 await page.locator('[data-island-service=fossils]').tap();
 await page.getByRole('button',{name:/^化石の鑑定/}).tap();
 const appraisal=page.getByRole('dialog',{name:'化石の鑑定'});
 await appraisal.locator('[data-island-fossil-model=fossil-unassessed-lump][data-island-fossil-renderer=ready]').waitFor();
 await page.screenshot({path:join(output,'fossil-appraisal-phone.png')});
 await appraisal.getByRole('button',{name:'1個鑑定する'}).tap();
 await appraisal.locator('[data-island-fossil-model]:not([data-island-fossil-model=fossil-unassessed-lump])[data-island-fossil-renderer=ready]').waitFor();
 assert.equal(await energy(),afterDig-1);
 const fossil=await appraisal.locator('[data-island-fossil-model]').getAttribute('data-island-fossil-model');
 assert(fossil&&fossil.startsWith('fossil-'));
 await appraisal.getByRole('button',{name:'化石図鑑',exact:true}).last().tap();
 assert.equal(await page.locator('[data-island-fossil-found=true]').count(),1);
 await page.locator('[data-island-fossil-renderer=ready]').waitFor();
 await page.screenshot({path:join(output,'fossil-guide-phone.png')});
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await button('島のタイトルへ').click();await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 await button('アイランドノート').tap();await button('化石図鑑').tap();
 assert.equal(await page.locator('[data-island-fossil-found=true]').count(),1,'Identified specimen survives reload');
 assert.equal(await page.locator('[data-island-fossil-model]').getAttribute('data-island-fossil-model'),fossil);
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await walkToIslandFacility(page,'facility-museum');
 const outside=await pos();
 await contextAction(page.locator('[data-island-facility-entry=facility-museum]'));
 const museum=page.getByRole('dialog',{name:'島の博物館'});
 await museum.locator('[data-museum-renderer=webgl] canvas').waitFor();
 await museum.locator('[data-museum-count="0"]').waitFor();
 await museum.getByRole('button',{name:'寄贈カウンター',exact:true}).tap();
 const donation=museum.locator('[data-museum-donate="'+fossil+'"]');
 const beforeDonation=await energy();
 await donation.tap();
 await museum.getByText('寄贈しました。展示室で見られます。').waitFor();
 await museum.locator('[data-museum-count="1"]').waitFor();
 assert.equal(await energy(),beforeDonation-1);
 assert.equal(await donation.count(),0);
 await museum.getByRole('button',{name:'展示室に戻る',exact:true}).tap();
 await museum.locator('[data-island-museum-models="1"]').waitFor();
 const donatedSlot=museum.locator('[data-museum-exhibit="'+fossil+'"][data-placed=true]');
 await donatedSlot.waitFor();
 const roomPosition=()=>museum.locator('[data-island-museum]').getAttribute('data-museum-position');
 const from=await roomPosition();
 const {steps}=await walkMuseumAisle(page,museum.locator('[data-island-museum]'),{room:'fossil',exhibit:fossil,donated:[fossil],requireMove:true});
 assert(steps.length>0,'Exhibit is reached by walking');
 assert.notEqual(await roomPosition(),from,'Real key input moves away from the museum entrance');
 await museum.getByRole('button',{name:'展示を調べる',exact:true}).waitFor();
 await page.screenshot({path:join(output,'museum-gallery-phone.png')});
 await page.keyboard.press('KeyE');
 await museum.locator('[data-museum-inspected="'+fossil+'"]').waitFor();
 await museum.locator('[data-island-fossil-renderer=ready]').waitFor();
 await page.screenshot({path:join(output,'museum-inspect-phone.png')});
 await museum.getByRole('button',{name:'展示室に戻る',exact:true}).tap();
 await museum.locator('[data-museum-renderer=webgl] canvas').dispatchEvent('webglcontextlost',{cancelable:true});
 await museum.locator('[data-museum-renderer="2d"]').waitFor();
 assert.ok((await donatedSlot.textContent()).trim()!=='—','Text label survives without WebGL');
 await museum.getByRole('button',{name:'展示を調べる',exact:true}).tap();
 await museum.locator('[data-museum-inspected="'+fossil+'"]').waitFor();
 if(await museum.locator('[data-facility-inspection][open]').count())await museum.locator('[data-island-service-close]').tap();
 await museum.getByRole('button',{name:'島へ出る',exact:true}).tap();
 assert.equal(await pos(),outside);
 await button('島のタイトルへ').click();await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 await contextAction(page.locator('[data-island-facility-entry=facility-museum]'));
 await museum.locator('[data-museum-count="1"]').waitFor();
 const habitats=[['魚の水族館','fish'],['昆虫展示室','insect'],['海の幸展示室','sea']];
 for(const [label,habitat] of habitats){
   await museum.getByRole('button',{name:label,exact:true}).tap();
   const currentRoom=museum.locator('[data-museum-room="'+habitat+'"]');
   await currentRoom.locator('[data-museum-count="0"]').waitFor();
   await currentRoom.getByRole('button',{name:'寄贈カウンター',exact:true}).tap();
   const donate=currentRoom.locator('[data-museum-donate]').first(),id=await donate.getAttribute('data-museum-donate');
   const before=await energy();await donate.tap();
   await currentRoom.locator('[data-museum-count="1"]').waitFor();
   assert.equal(await energy(),before-1);
   const info=currentRoom.locator('[data-museum-exhibit="'+id+'"][data-placed=true]');
   await info.waitFor();
   await currentRoom.getByRole('button',{name:'展示室に戻る',exact:true}).tap();
   await currentRoom.locator('[data-museum-fixtures=glb][data-island-museum-models="1"]').waitFor();
   const directions=await page.evaluate(async data=>{
     const {MUSEUM_ENTRY,museumStep,museumDistance}=await import('/src/mini-games/gakuro-island/museumLayout.ts');
     const {MUSEUM_ROOM_STATIONS}=await import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts');
     const stations=MUSEUM_ROOM_STATIONS[data.habitat], target=stations.find(s=>s.ids.includes(data.id));
     const queue=[[MUSEUM_ENTRY,[]]],seen=new Set();
     for(const [p,history] of queue){
       if(museumDistance(target,p)<=1.64)return history;
       if(history.length>=10)continue;
       for(const [x,z,key] of [[1,0,'ArrowRight'],[0,1,'ArrowDown'],[-1,0,'ArrowLeft'],[0,-1,'ArrowUp']]){
         const next=museumStep(p,x,z,stations),coord=next.x.toFixed(3)+','+next.z.toFixed(3);
         if(!seen.has(coord)){seen.add(coord);queue.push([next,[...history,key]]);}
       }
     }
     return null;
   },{habitat,id});
   assert(directions?.length);
   for(const key of directions)await page.keyboard.press(key);
   const inspect=currentRoom.getByRole('button',{name:'展示を調べる',exact:true});
   await inspect.waitFor();
   await page.screenshot({path:join(output,'museum-'+habitat+'-phone.png')});
   await inspect.tap();await currentRoom.locator('[data-museum-inspected="'+id+'"]').waitFor();
   await currentRoom.locator('[data-island-fossil-renderer=ready][data-island-fossil-model="'+id+'"]').waitFor();
   await page.screenshot({path:join(output,'museum-'+habitat+'-inspect-phone.png')});
   await currentRoom.locator('[data-island-service-close]').tap();
 }
 if(await museum.locator('[data-facility-inspection][open]').count())await museum.locator('[data-island-service-close]').tap();
 await museum.getByRole('button',{name:'島へ出る',exact:true}).tap();
 await button('島のタイトルへ').click();await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 await contextAction(page.locator('[data-island-facility-entry=facility-museum]'));
 for(const [label,habitat] of habitats){
   await museum.getByRole('button',{name:label,exact:true}).tap();
   await museum.locator('[data-museum-room="'+habitat+'"] [data-museum-count="1"]').waitFor();
 }
 if(await museum.locator('[data-facility-inspection][open]').count())await museum.locator('[data-island-service-close]').tap();
 await museum.getByRole('button',{name:'島へ出る',exact:true}).tap();
 await walkTo('wood');await button('しらべる').tap();
 await walkTo('stone');await button('しらべる').tap();
 await walkTo('hall');await contextAction('工作台を開く','tap');
 const farmWorkshop=page.getByRole('dialog',{name:'工作台'});
 const starter=farmWorkshop.getByRole('button',{name:'はじめての種をもらう',exact:true});
 await page.locator('[data-island-service=life]').tap();
 await starter.tap();
 await farmWorkshop.getByText(/初めての種を受け取りました/).waitFor();
 assert.equal(await starter.count(),0,'Starter seeds do not repeat');
 await page.locator('[data-island-service=craft]').tap();
 await farmWorkshop.locator('li').filter({hasText:'じょうろ'}).getByRole('button',{name:'作る',exact:true}).tap();
 await farmWorkshop.getByText('じょうろができました。').waitFor();
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await walkTo('farm');await page.screenshot({path:join(output,'farm-ground-phone.png')});
 await contextAction('畑をみる','tap');
 const plot=page.getByRole('dialog',{name:'島の畑'});
 const farmEnergy=await energy();
 await plot.locator('[data-farm-sow=tomisatoWatermelon]').tap();
 await plot.locator('[data-farm-stage=planted]').waitFor();
 assert.equal(await energy(),farmEnergy-1);
 const farmClock=await page.evaluate(()=>Date.now());
 for(let i=0;i<3;i++){
   if(i>0)await page.clock.setFixedTime(farmClock+i*86400000);
   const water=plot.getByRole('button',{name:'水をやる',exact:true});
   await water.tap();
   if(i<2)await plot.getByRole('button',{name:'今日は水やり済み',exact:true}).waitFor();
 }
 await plot.locator('[data-farm-stage=ripe]').waitFor();
 await page.screenshot({path:join(output,'farm-ripe-phone.png')});
 await plot.getByRole('button',{name:'収穫する',exact:true}).tap();
 await plot.locator('[data-farm-stage=empty]').waitFor();
 assert.equal(await energy(),farmEnergy-5);
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();await button('アイランドノート').tap();
 const inventory=page.getByRole('dialog',{name:'持ち物'});
 await inventory.getByRole('listitem').filter({hasText:'富里のスイカ'}).waitFor();
 await page.screenshot({path:join(output,'farm-inventory-phone.png')});
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await walkTo('hall');await contextAction('工作台を開く','tap');
 await page.locator('[data-island-service=life]').tap();
 await farmWorkshop.getByRole('button',{name:'料理台を開く',exact:true}).tap();
 const kitchen=page.getByRole('dialog',{name:'料理台'});
 const energiesBeforeCook=await energy();
 await kitchen.locator('[data-farm-cook=watermelonSorbet]').tap();
 await kitchen.getByText('料理ができました！').waitFor();
 assert.equal(await energy(),energiesBeforeCook-1);
 await page.screenshot({path:join(output,'farm-kitchen-phone.png')});
 await kitchen.getByRole('button',{name:'外へ出る',exact:true}).tap();
 await kitchen.waitFor({state:'hidden'});
 await walkTo('resident');
 const talkButton=page.locator('[data-island-talk]'),person=await talkButton.getAttribute('data-island-talk');
 assert(person);
 const beforeTalk=await energy();
 await contextAction(talkButton);
 const friendDialog=page.getByRole('dialog',{name:'住民と話す'});
 await sceneFrame('conversation').waitFor();
 await page.locator('[data-island-conversation-zoom]').waitFor();
 assert.equal(await countFrames(),0,'Resident dialogue stops drawing after its establishing zoom');
 const bond=friendDialog.locator('[data-island-resident="'+person+'"]');
 await friendDialog.locator('[data-resident-friendship="1"]').waitFor();
 assert.equal(await energy(),beforeTalk,'Talking does not spend energy');
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();await contextAction(talkButton);
 assert.equal(await bond.getAttribute('data-resident-friendship'),'1','A second same-day conversation never increases friendship');
 await bond.locator('[data-resident-command=gift]').tap();
 const gift=bond.locator('[data-resident-gift=watermelonSorbet]');
 await gift.tap();await bond.locator('[data-resident-gifted]').waitFor();
 const points=person==='shion'?'4':'3';
 assert.equal(await bond.getAttribute('data-resident-friendship'),points);
 assert.equal(await energy(),beforeTalk-1);
 assert.equal(await gift.count(),0);
 await page.screenshot({path:join(output,'friendship-gift-phone.png')});
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await button('島のタイトルへ').click();await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 await button('アイランドノート').tap();
 assert.equal(await inventory.getByRole('listitem').filter({hasText:/シャーベット/}).count(),0,'Gift item remains spent after reload');
 await page.getByRole('button',{name:'住民の名簿',exact:true}).tap();
 await page.getByRole('dialog',{name:'住民の名簿'}).getByText(new RegExp('なかよし度 '+points+'$')).waitFor();
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 const houseStudyEnergy=await energy();
 await button('問題').tap();
 if(await boardReturn.waitFor({timeout:2500}).then(()=>true,()=>false))await boardReturn.click();
 for(let i=0;i<2;i++){
  const [a,b]=(await study.locator('.basic-challenge-question h3').innerText()).match(/\d+/g).map(Number);
  await study.locator('[data-gamepad-zone=challenge-options]').filter({hasText:new RegExp('^'+(a+b)+'$')}).click();
  await page.waitForFunction(n=>Number(document.querySelector('[data-island-energy]').dataset.islandEnergy)===n,houseStudyEnergy+(i+1)*3);
  await study.locator("xpath=self::*[@data-island-question='"+(i+2)+"']").waitFor();
 }
 await study.getByRole('button',{name:'島へ戻る'}).tap();await study.waitFor({state:'detached'});
 await walkTo('wood');await button('しらべる').tap();
 await walkTo('stone');await button('しらべる').tap();
 await walkTo('hall');await contextAction('工作台を開く','tap');
 await page.locator('[data-island-service=craft]').tap();
 await farmWorkshop.locator('[data-island-recipe=lantern]').getByRole('button',{name:'作る',exact:true}).tap();
 await farmWorkshop.getByText('ランタンができました。').waitFor();
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await button('アイランドノート').tap();await button('設定').tap();
 const quality=page.getByLabel('軽い画質にする');
 if(await quality.isChecked())await quality.uncheck();
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 const beforeTentApproach=await pos(),savedEnergyBeforeTent=await energy();
 // This scenario follows a deliberately lost museum WebGL context, several
 // other rooms and a quality change. Leaving and re-entering the title has
 // already been tested above and is tested again after furnishing the tent.
 // Here emulate closing the tab: prove that the live outdoor state has
 // already been persisted, then reopen that same save in a fresh browser.
 const viewport=page.viewportSize(),islandNow=await page.evaluate(()=>Date.now());
 const savedBeforeTent=await page.evaluate(async()=>{
  const {readIslandSave,ISLAND_SAVE_KEY}=await import('/src/mini-games/gakuro-island/engine.ts');
  const save=readIslandSave(localStorage.getItem(ISLAND_SAVE_KEY));
  return save&&{pos:save.position.x+','+save.position.z,energy:save.energy,lanterns:save.inventory.lantern};
 });
 assert.deepEqual(savedBeforeTent,{pos:beforeTentApproach,energy:savedEnergyBeforeTent,lanterns:1},
   'The outdoor tile, energy and crafted lantern are saved before the tab closes');
 const savedContext=await page.context().storageState();
 await browser.close();browser=await launch();
 page=await browser.newPage({viewport,hasTouch:true,locale:'ja-JP',storageState:savedContext});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 await page.clock.setFixedTime(islandNow);
 await page.goto(url);card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 await chooseIsland();await page.getByRole('button',{name:/つづきから/}).tap();
 assert.equal(await pos(),beforeTentApproach,'Outdoor tile survives a fresh browser before approaching the tent');
 assert.equal(await energy(),savedEnergyBeforeTent,'Earned energy and crafting costs survive the fresh browser');
 // The exact doorstep is itself the automatic doorway. Exercise the explicit
 // touchscreen entry from a neighboring tile, without triggering that route.
 await walkTo('home-side');
 const outdoor=await pos();
 const openTent=page.locator('[data-island-enter-home]');
 const homeDoor=await page.evaluate(async()=>{
  const {ISLAND_SAVE_KEY,readIslandSave}=await import('/src/mini-games/gakuro-island/engine.ts');
  const {homeEntrance}=await import('/src/mini-games/gakuro-island/home.ts');
  const {x,z}=homeEntrance(readIslandSave(localStorage.getItem(ISLAND_SAVE_KEY)));
  return x+','+z;
 });
 assert.notEqual(outdoor,homeDoor,'The explicit entry button is tested without stepping into the automatic doorway');
 await contextAction(openTent);
 const home=page.getByRole('dialog',{name:'マイテント'});
 await home.locator('[data-island-home-renderer=webgl] canvas').waitFor();
 assert.equal(await pos(),homeDoor,'Explicit entry anchors the outside tile to the physical door');
 const beforeFurniture=await energy();
 const indoorWalk=home.locator('[data-home-mode=walk]');
 await indoorWalk.waitFor();
 // The pose is continuous; a slow polling runner can miss the single tile
 // that the camera passes through while W is held.
 const indoorStart=(await indoorWalk.getAttribute('data-island-home-pose')).split(',').map(Number);
 await page.keyboard.down('KeyW');
 try {
   await page.waitForFunction(([startX,startZ])=>{
     const pose=document.querySelector('[data-home-mode=walk]')?.getAttribute('data-island-home-pose');
     if(!pose)return false;
     const [x,z]=pose.split(',').map(Number);
     return Math.abs(x-startX)<.015&&z<=startZ-.9;
   },indoorStart,{timeout:6000});
 } finally {await page.keyboard.up('KeyW');}
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const indoorStopped=await indoorWalk.getAttribute('data-island-home-pose');
 await page.waitForTimeout(200);
 assert.equal(await indoorWalk.getAttribute('data-island-home-pose'),indoorStopped,'Indoor movement should stop after W is released');
 await home.getByRole('button',{name:'ビルド',exact:true}).tap();
 await home.locator('[data-home-tile="3,6"]').tap();await home.locator('[data-home-place=lantern]').tap();
 await home.getByText('出入口を空けておこう。').waitFor();assert.equal(await energy(),beforeFurniture);
 await home.locator('[data-home-tile="1,2"]').tap();await home.locator('[data-home-place=lantern]').tap();
 await home.locator('[data-island-home-placed="1"]').waitFor();
 await home.locator('[data-home-action=rotate]').tap();await home.getByText('家具の向きを変えました。').waitFor();assert.equal(await energy(),beforeFurniture-2);
 await page.screenshot({path:join(output,'tent-furnished-phone.png')});
 await home.getByRole('button',{name:'島へ出る',exact:true}).tap();assert.equal(await pos(),homeDoor,'Indoor exit and reload retain the physical outside doorway');
 await button('島のタイトルへ').click();await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 assert.equal(await pos(),homeDoor,'Indoor exit and reload retain the physical outside doorway');await contextAction(openTent);
 await home.getByRole('button',{name:'ビルド',exact:true}).tap();
 await home.locator('[data-home-tile="1,2"][data-home-tile-kind=lantern]').tap();
 await home.locator('[data-home-action=remove]').tap();
 await home.getByText('家具を持ち物に戻しました。').waitFor();assert.equal(await energy(),beforeFurniture-3);
 await home.getByRole('button',{name:'島へ出る',exact:true}).tap();
 assert.equal(await pos(),homeDoor,'Indoor exit and reload retain the physical outside doorway');
 await button('島のタイトルへ').click();
 await button('ミニゲームへ戻る').click();
 await card.waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS real mini-game hub and router, image, layout selection, WebGL field, keyboard and touch stick, gathering, inventory, map, save, fishing, fish guide, bug guide, both shared GLBs and persistent hero selection, coastal diving and sea guide, fossil digging/appraisal, energy and persistent 3D fossil guide, walkable museum, donation, inspection and 2D fallback, three habitat exhibits, all donations persist, farm starter, sow/water/harvest, cooking, resident gift and reload, and a furnished tent with placement, movement, exit and persistence');console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
