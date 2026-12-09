import assert from 'node:assert/strict';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';
import {armCivicStop,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-terrain-plan-'));
await mkdir(output,{recursive:true});
const mixed=process.env.TERRAIN_OUTDOOR==='1';
const access=process.env.TERRAIN_ACCESS_PROOF==='1';
const relocation=process.env.TERRAIN_FIXTURE_MOVE==='1';
const accessFacility='facility-bakery';
const screenshots=process.env.TERRAIN_QA_NO_SHOTS!=='1';
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',seed:'ribbon-river',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',seed:'sunrise-mile',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',seed:'clover-shores',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-terrain-plan',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.TERRAIN_CASE&&process.env.TERRAIN_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   await disableCivicWebgl(context);
   if(process.env.TERRAIN_FRAME_PROOF==='1')await context.addInitScript(()=>{
    window.islandGlClears=0;
    for(const type of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
     if(!type||!Object.hasOwn(type.prototype,'clear'))continue;
     const clear=type.prototype.clear;
     type.prototype.clear=function(...args){window.islandGlClears++;return clear.apply(this,args);};
    }
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
   if(process.env.ISLAND_HERO_ASSETS)await routeCivicHero(page,'magic-minato');
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const setup=await page.evaluate(async ({key,time,type,low,seed,zone,facility,relocation})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),t=await import('/src/mini-games/gakuro-island/terrainPlanActions.ts');
    const {constructionScenario,fixtureMoveScenario}=await import('/scripts/fixtures/island-terrain-plan-scenario.mjs');
    const a=relocation?fixtureMoveScenario(e,t,seed,time):constructionScenario(e,t,seed,time,type,zone,facility);
    const legacy=JSON.parse(e.writeIslandSave(a.s));
    // Earlier island save without facility plan or recent room journals.
    for(const field of ['facilityConstruction','townJournal','springJournal','campJournal','recipeJournal'])delete legacy.state[field];
    legacy.state.bank={version:1,balance:17,revision:1,receipts:[{action:'deposit',amount:17,day:1,minute:600,balance:17}]};
    const restored=e.readIslandSave(JSON.stringify(legacy));
    if(!restored)throw Error('Legacy save did not load');
    const result=t.stageTerrainPlan(restored,t.createTerrainPlanHistory(),a.ops);
    if(result.code!=='ready')throw Error('Legacy edit blocked: '+result.code);
    localStorage.setItem(key,JSON.stringify(legacy));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {s:restored,ops:a.ops,move:a.move,path:a.path,expected:result.state,door:facility?e.islandFacilityDoor(e.getIslandForState(restored),facility):null};
   },{key,time,relocation,seed:q.seed,type:q.lang==='en'?'channel':'pond',low:q.lang==='en'&&!access,zone:mixed?(access?'near-facility':q.lang==='ja'?'west':'cape'):undefined,facility:access?accessFacility:undefined});
   const act=loc=>q.touch?loc.tap():loc.click(),field=page.locator('[data-island-phase=field]'),pane=page.locator('[data-island-terrain-plan]');
   const hit=sel=>act(pane.locator(sel)),apply=pane.locator('[data-terrain-apply]');
   const aft=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const layers=['customPonds','customChannel','raisedTerrain','customPaths','outdoorFixtures','inventory','energy','position','coins','bank','facilityConstruction'];
   const expectSaved=async expected=>{const s=await aft();for(const k of layers)assert.deepEqual(s[k],expected[k],k);};
   const tile=({x,z})=>pane.locator(`[data-terrain-cell="${x-setup.s.position.x},${z-setup.s.position.z}"]`);
   const status=code=>pane.locator(`[data-terrain-state="${code}"]`);
   async function enter(reload=false){
    if(reload)await page.reload({waitUntil:'commit'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await field.waitFor();
   }
   async function open(){
    await act(page.getByRole('button',{name:q.lang==='en'?'Island map':q.lang==='hi'?'しまの ちず':'島の地図',exact:true}));
    await act(page.locator('[data-open-island-terrain-plan]'));await pane.waitFor();
   }
   async function close(){await act(page.locator('.island-sheet').filter({has:pane}).locator(':scope > header > button'));}
   const fallback=process.env.CIVIC_FALLBACK==='1',countsBefore=Object.keys(setup.s.customPaths).length;
   const checkScene=async built=>{
    const scene=field.locator('[data-island-scene][data-island-renderer="'+(fallback?'2d':'webgl')+'"]');
    if(fallback){
     const canvas=scene.locator('canvas');
     await canvas.waitFor();
     if(built){
      await canvas.and(scene.locator('[data-island-highland-2d="1"]')).waitFor();
      if(mixed)await canvas.and(scene.locator('[data-island-outdoor-2d="1"]')).waitFor();
      await canvas.and(scene.locator(water.kind==='pond'?'[data-island-pond-discs="1"]':'[data-island-channel-2d="2"]')).waitFor();
     }
     return;
    }
    const host=scene.locator('.gi-scene-host[data-island-laid-paths="'+(countsBefore+Number(built))+'"]');
    await host.waitFor();
    if(built&&mixed)await host.and(scene.locator('[data-island-outdoor-fixtures="1"]')).waitFor();
    if(process.env.ISLAND_HERO_ASSETS)await host.and(scene.locator('[data-island-hero-ready="magic-minato"]')).waitFor();
    if(built){
     await host.and(scene.locator('[data-island-highland-tiles="1"][data-island-highland-draws="1"]')).waitFor();
     if(water.kind==='pond')assert(Number(await host.getAttribute('data-island-pond-triangles'))>0,'3D pond geometry');
     else await host.locator('canvas[data-island-channel-webgl="2"]').waitFor();
    }else{
     assert.equal(await host.getAttribute('data-island-highland-tiles'),null);
     assert.equal(await host.getAttribute('data-island-pond-triangles'),null);
     assert.equal(await host.locator('[data-island-channel-webgl]').count(),0);
    }
   };
   let entranceCount;
   async function guide(expected,shot){
    const labels=q.lang==='en'?['Island notebook','Island records','Back']:q.lang==='hi'?['アイランドノート','しまの きろく','もどる']:['アイランドノート','島の記録','戻る'];
    const button=(name)=>page.getByRole('button',{name,exact:true});
    await act(button(labels[0]));await act(button(labels[1]));
    const view=page.locator('[data-island-life-guide]'),areas=view.locator('[data-life-area]');
    await view.waitFor();assert.equal(await areas.count(),11);
    assert.equal(await view.locator('[data-life-area=landscape] b').textContent(),String(expected));
    const stage=await view.locator('[data-life-stage]').getAttribute('data-life-stage');
    assert.equal(await view.locator('[data-life-stage]').getAttribute('data-life-ready'),'0');
    assert.equal(stage,'0');
    const hall=view.locator('[data-life-area=services]');
    await act(hall);assert.equal(await hall.getAttribute('aria-pressed'),'true');
    const entries=await view.locator('[data-life-entrances]').textContent();
    assert(/(\d+) \/ \1$/.test(entries),entries);
    if(entranceCount===undefined)entranceCount=entries;else assert.equal(entries,entranceCount,'same existing entrances');
    await act(view.locator('[data-life-area=landscape]'));
    if(access)assert.equal((await view.locator('[data-life-decorated]').textContent()).match(/[0-9]+$/)?.[0],String(Number(expected>0&&mixed)),'decorated route count');
    if(screenshots&&shot&&(!fallback||process.env.GUIDE_SHOT==="1")){
     await view.locator('[data-life-stage]').scrollIntoViewIfNeeded();
     await civicScreenshot(context,page,output,'island-life-guide-'+q.lang);
    }
    await act(button(labels[2]));
   }
   async function travelTo(target,adjacent=false){
    const step=q.touch?async(label,tile)=>{
     const [x,z]=tile.split(',').map(Number);
     const [dx,dz]={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[label];
     const stick=field.locator('[data-island-stick]').first(), box=await stick.boundingBox();
     assert(box&&box.y>=0&&box.y+box.height<=q.h);
     const end=await armCivicStop(page,{attr:'data-island-pose',x,z,dx,dz,touch:true,tolerance:.18,axisTolerance:.4,timeout:22000});
     const c=await context.newCDPSession(page),cx=box.x+box.width/2,cy=box.y+box.height/2;
     try{
      await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
      await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*26,y:cy+dz*26,id:1}]});
      await end();
     }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    }:null;
    return walkToIslandFacility(page,accessFacility,{target,adjacent,step});
   }
   async function verifyAccess(capture=false,protectDoor=false){
    const door=field.locator('[data-island-facility-entry='+accessFacility+']');
    const origin=await field.getAttribute('data-island-position');
    if(protectDoor){
     assert((await travelTo(path.point))>0,'walk on the new paved tile');
     assert.equal(await field.getAttribute('data-island-position'),path.point.x+','+path.point.z);
    }
    const approachSteps=await travelTo(null,protectDoor);
    if(!protectDoor)assert(approachSteps>0,'walk from the edited area instead of seeding the facility door');
    if(protectDoor){
     const [x,z]=(await field.getAttribute('data-island-position')).split(',').map(Number);
     await open();
     const before=await aft();
     await hit('[data-terrain-tool=place]');
     await pane.locator('[data-terrain-fixture]').selectOption('outdoor-bench');
     const protectedCell=pane.locator('[data-terrain-cell="'+(setup.door.x-x)+','+(setup.door.z-z)+'"]');
     await act(protectedCell);
     assert.equal(await protectedCell.getAttribute('data-path-stencil-blocked'),'true','facility entrance protected');
     assert(await apply.isDisabled());
     await expectSaved(before);await close();await travelTo(null);
    }
    await door.waitFor();
    assert.equal(await field.getAttribute('data-island-position'),setup.door.x+','+setup.door.z);
    console.log('DOOR',q.lang,protectDoor?'protected':'reopen',setup.door);
    if(capture)await civicScreenshot(context,page,output,'terrain-facility-exterior-'+q.lang);
    await act(door);
    const room=page.locator('[data-island-interior=bakery]');
    await room.waitFor();
    console.log('ROOM',q.lang);
    if(!fallback){
     await room.locator('[data-store-renderer=webgl]').waitFor();
     console.log('ROOM_GL',q.lang);
     if(process.env.ISLAND_HERO_ASSETS)await room.locator('[data-room-hero=magic-minato][data-room-hero-render=model]').waitFor();
    }
    if(capture)await civicScreenshot(context,page,output,'terrain-facility-interior-'+q.lang);
    await act(room.locator(':scope > header > button'));await door.waitFor();
    assert.equal(await field.getAttribute('data-island-position'),setup.door.x+','+setup.door.z);
    await travelTo(setup.s.position);
    assert.equal(await field.getAttribute('data-island-position'),origin,'walk back to the same edit location');
   }
   async function frameProof(){
    const mode=field.locator('.gi-scene-host');
    const sample=()=>page.evaluate(async ()=>{
     const first=window.islandGlClears,start=performance.now();await new Promise(r=>setTimeout(r,1000));
     return {draws:window.islandGlClears-first,elapsed:performance.now()-start};
    });
    await mode.and(field.locator('[data-island-frame-mode=active]')).waitFor();const active=await sample();
    await open();
    await mode.and(field.locator('[data-island-frame-mode=backdrop]')).waitFor();const quiet=await sample();
    assert(active.draws>0);
    // The existing canvas remains displayed but issues no continuous draws.
    assert.equal(quiet.draws,0,JSON.stringify({active,quiet}));
    await close();await mode.and(field.locator('[data-island-frame-mode=active]')).waitFor();
    console.log('FRAME',q.lang,JSON.stringify({active,quiet}));
   }
   if(relocation){
    const {move,path}=setup;
    await enter();await open();await hit('[data-terrain-tool=move-fixture]');
    await act(tile(move.point));
    assert.equal(await tile(move.point).getAttribute('data-terrain-fixture-site'),'from');
    assert(await apply.isDisabled(),'one tile is not a complete move');
    await act(tile(move.destination));
    assert.equal(await tile(move.destination).getAttribute('data-terrain-fixture-site'),'to');
    await hit('[data-terrain-tool=pave]');await act(tile(path.point));await status('ready').waitFor();
    await expectSaved(setup.s);
    if(screenshots){await pane.locator('[data-terrain-fixture-site=to]').scrollIntoViewIfNeeded();
     await civicScreenshot(context,page,output,'terrain-fixture-move-'+q.lang);}
    if(q.lang==='ja'){
     await page.evaluate(key=>{const original=Storage.prototype.setItem;window.restorePlan=()=>{Storage.prototype.setItem=original;};
      Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('QA','QuotaExceededError');return original.call(this,k,v);};},key);
     await act(apply);await pane.getByText('保存できませんでした。工事も材料も変わっていません。').waitFor();
     await expectSaved(setup.s);assert(await pane.locator('[data-terrain-undo]').isDisabled());
     await page.evaluate(()=>window.restorePlan());
    }
    await act(apply);await expectSaved(setup.expected);
    await hit('[data-terrain-undo]');await expectSaved(setup.s);
    await hit('[data-terrain-redo]');await expectSaved(setup.expected);
    await enter(true);await expectSaved(setup.expected);await open();
    assert(await pane.locator('[data-terrain-undo]').isDisabled());
    assert.deepEqual(errors,[]);
    console.log('FIXTURE_MOVE',q.lang,'lit, quarter-turn, preview, unchanged materials, undo/redo and reload');
    continue;
   }
   const landscapeAfter=(q.lang==='en'?3:2)+Number(mixed);
   await enter();await checkScene(false);if(!fallback&&process.env.TERRAIN_FRAME_PROOF==='1')await frameProof();await guide(0,false);await open();
   assert(await tile(setup.s.position).isDisabled());
   const [water,hill,path,outdoor]=setup.ops;
   const backdropProof=!fallback&&process.env.TERRAIN_FRAME_PROOF==='1';
   if(backdropProof)await field.locator('.gi-scene-host canvas').evaluate(canvas=>window.islandEditCanvas=canvas);
   const assertSameBackdrop=async()=>{
    if(backdropProof)assert(await field.locator('.gi-scene-host canvas').evaluate(canvas=>canvas===window.islandEditCanvas),'active edit sheet must retain the same WebGL canvas');
   };
   await hit(water.kind==='pond'?'[data-terrain-tool=dig]':'[data-terrain-tool=channel]');
   if(water.kind==='pond'){
    const bad={x:setup.s.position.x-1,z:setup.s.position.z-1};
    await act(tile(bad));await status('too-far').waitFor();assert(await apply.isDisabled());assert.equal(await pane.locator('[data-terrain-impact]').count(),0);assert.equal(await tile(bad).getAttribute('data-path-stencil-blocked'),'true');await act(tile(bad));
    await act(tile(water.point));
   }else{
    await act(tile(water.cells[0]));await status('invalid').waitFor();assert(await apply.isDisabled());
    await act(tile(water.cells[1]));
   }
   await hit('[data-terrain-tool=raise]');await act(tile(hill.point));
   await hit('[data-terrain-tool=pave]');
   const select=pane.locator('[data-terrain-paving]');
   if(q.touch)await select.selectOption('stone');else{await select.focus();await select.press('Home');assert.equal(await select.inputValue(),'stone');}
   await act(tile(path.point));
   if(outdoor){
    await hit('[data-terrain-tool=place]');
    await pane.locator('[data-terrain-fixture]').selectOption(outdoor.fixture);
    await act(tile(outdoor.point));
   }
   await status('ready').waitFor();await expectSaved(setup.s);
   const impact=pane.locator('[data-terrain-impact]');
   await impact.waitFor();assert.equal(await impact.locator('[data-terrain-impact-comparison]').count(),0);
   await act(impact.locator('summary'));await impact.locator('[data-terrain-impact-comparison]').waitFor();
   const guideImpact=await page.evaluate(async ({s,expected})=>{
    const {islandLifeGuide}=await import('/src/mini-games/gakuro-island/islandLifeGuideStats.ts');
    const a=islandLifeGuide(s),b=islandLifeGuide(expected);
    return {before:a,after:b,changed:b.areas.filter(id=>a.counts[id]!==b.counts[id])};
   },setup);
   const a=guideImpact.before,b=guideImpact.after;
   assert.equal(await impact.locator('[data-terrain-impact-entrances]').textContent(),
    `${a.entrances} / ${a.entries} → ${b.entrances} / ${b.entries}`);
   assert.equal(await impact.locator('[data-terrain-impact-fixtures]').textContent(),`${a.decoratedPaths} → ${b.decoratedPaths}`);
   assert.deepEqual(await impact.locator('[data-terrain-impact-area]').evaluateAll(rows=>rows.map(x=>x.dataset.terrainImpactArea)),guideImpact.changed);
   assert.equal(await impact.locator('[data-terrain-impact-area=landscape]').textContent(),`0 → ${landscapeAfter}`);
   assert.equal(a.progress.stage,b.progress.stage);await expectSaved(setup.s);
   if(process.env.TERRAIN_IMPACT_SHOT==='1'){
    await impact.scrollIntoViewIfNeeded();await civicScreenshot(context,page,output,'terrain-impact-'+q.lang);
   }
   await act(impact.locator('summary'));await impact.locator('[data-terrain-impact-comparison]').waitFor({state:'detached'});
   console.log('IMPACT',q.lang,'existing entrances',a.entrances,'landscape 0 ->',landscapeAfter,'old save unchanged');
   if(access)await checkScene(false);
   if(screenshots&&q.lang==='ja'&&!fallback){
    await pane.locator('[data-terrain-cost]').scrollIntoViewIfNeeded();
    await civicScreenshot(context,page,output,'terrain-plan-preview-ja');
   }
   if(q.lang==='ja'){
    await page.evaluate(key=>{const original=Storage.prototype.setItem;window.restorePlan=()=>{Storage.prototype.setItem=original;};Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.raisedTerrain?.length)throw new DOMException('QA','QuotaExceededError');return original.call(this,k,v);};},key);
    await act(apply);await pane.getByText('保存できませんでした。工事も材料も変わっていません。').waitFor();await expectSaved(setup.s);
    assert(await pane.locator('[data-terrain-undo]').isDisabled());await status('ready').waitFor();await page.evaluate(()=>window.restorePlan());
   }
   if(q.touch)await act(apply);else{await apply.focus();await page.keyboard.press('Enter');}
   await expectSaved(setup.expected);await assertSameBackdrop();assert.equal(await impact.count(),0);
   if(outdoor){
    await hit('[data-terrain-tool=pave]');await act(tile(outdoor.point));
    assert(await apply.isDisabled());
    await expectSaved(setup.expected);await hit('[data-terrain-clear]');
    await hit('[data-terrain-tool=rotate]');await act(tile(outdoor.point));await status('ready').waitFor();await act(apply);
    assert.equal((await aft()).outdoorFixtures[0].rotation,1);
    await hit('[data-terrain-undo]');await expectSaved(setup.expected);
   }
   if(access){
    await close();await checkScene(true);await guide(landscapeAfter,false);
    await verifyAccess(screenshots&&!fallback&&q.lang==='ja',true);await open();
    if(backdropProof)await field.locator('.gi-scene-host canvas').evaluate(canvas=>window.islandEditCanvas=canvas);
   }
   await hit('[data-terrain-undo]');await expectSaved(setup.s);await assertSameBackdrop();
   await close();if(access)await checkScene(false);await guide(0,false);await open();
   if(backdropProof)await field.locator('.gi-scene-host canvas').evaluate(canvas=>window.islandEditCanvas=canvas);
   await hit('[data-terrain-redo]');await expectSaved(setup.expected);await assertSameBackdrop();
   await close();
   await checkScene(true);await guide(landscapeAfter,true);
   if(screenshots&&!fallback)await civicScreenshot(context,page,output,'terrain-plan-result-'+q.lang);
   await enter(true);await expectSaved(setup.expected);await checkScene(true);await guide(landscapeAfter,false);
   if(access){await verifyAccess();console.log('ACCESS',q.lang,'draft, protected entrance, real walking and room, undo/redo, reload, separate landscape and unlock progress');}
   await open();
   assert(await pane.locator('[data-terrain-undo]').isDisabled());assert(await pane.locator('[data-terrain-redo]').isDisabled());
   if(q.lang==='ja'){
    await hit('[data-terrain-tool=unpath]');await act(tile(path.point));await status('ready').waitFor();
    const other=await context.newPage();
    await other.goto(url+'?lang=ja',{waitUntil:'commit'});
    const newer=await other.evaluate(k=>{
     const record=JSON.parse(localStorage.getItem(k));record.state.coins+=3;
     localStorage.setItem(k,JSON.stringify(record));return record.state;
    },key);
    await other.close();await page.bringToFront();
    // Background autosave must not overwrite the other tab while planning.
    await field.locator('.island-save-warning').waitFor();
    await expectSaved(newer);
    await act(apply);
    await pane.getByText('別のタブで島が更新されました。島を開き直してください。').waitFor();
    await expectSaved(newer);
    assert(await pane.locator('[data-terrain-undo]').isDisabled());
    await enter(true);await expectSaved(newer);await checkScene(true);if(outdoor)await open();
   }
   if(outdoor){
    await hit('[data-terrain-tool=remove]');await act(tile(outdoor.point));
    assert.equal(await pane.locator('[data-terrain-state]').getAttribute('data-terrain-state'),'ready',JSON.stringify({case:q.lang,origin:setup.s.position,position:await field.getAttribute('data-island-position'),fixture:outdoor.point,savedFixtures:(await aft()).outdoorFixtures}));
    await act(apply);
    assert.equal((await aft()).outdoorFixtures,undefined);
    await hit('[data-terrain-undo]');await expectSaved({...setup.expected,coins:setup.expected.coins+(q.lang==='ja'?3:0)});
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,water.kind,fallback?'fallback':'WebGL',q.seed,'old-save bank retained; launcher, grid, invalid preview, atomic save retry, single undo/redo, no precharge, reload');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
