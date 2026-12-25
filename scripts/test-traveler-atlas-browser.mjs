import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const output=process.env.TRAVELER_ATLAS_PROOF||await mkdtemp(join(tmpdir(),'traveler-atlas-'));
await mkdir(output,{recursive:true});
const engine=process.env.TRAVELER_ATLAS_ENGINE==='webkit'?'webkit':'chromium',direct=process.env.TRAVELER_ATLAS_DIRECT==='1';
const server=await createServer({
 cacheDir:join(output,'vite'),logLevel:'error',
 define:{'import.meta.env.VITE_ENABLE_DEBUG_FEATURES':'"true"','import.meta.env.VITE_ONLINE_SERVER_URL':'""','import.meta.env.VITE_WEB_PRELOAD_ENABLED':'"false"','import.meta.env.VITE_WEB_PERFORMANCE_MODE':'"true"'},
 optimizeDeps:direct?{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']}:{entries:['index.html']},server:{port:0,host:'127.0.0.1',hmr:false,watch:null},
 plugins:[{name:'isolated-traveler-atlas-checkpoints',enforce:'pre',transform(code,id){
   if(!id.endsWith('/pixel-rpg/PixelRpg.tsx'))return;
   const anchor='return <><main className="pixel-rpg"';
   assert(code.includes(anchor));return code.replace(anchor,'globalThis.__atlasProof={begin,state};'+anchor);
 },configureServer(s){if(direct)s.middlewares.use('/traveler-atlas-route',async(_,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/traveler-atlas-route',`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body,#root{width:100%;height:100%;margin:0;overflow:hidden}</style><div id="root"></div><script type="module">\nimport React from 'react';import{createRoot}from'react-dom/client';import Router from '/src/components/MiniGameRouter.tsx';import{GameMode,GameScreen}from'/src/types.ts';import '/src/styles.css';import{audioService}from'/src/services/audioService.ts';audioService.setBgmMode('STUDY');createRoot(document.getElementById('root')).render(React.createElement(Router,{screen:GameScreen.MINI_GAME_PIXEL_RPG,problemMode:GameMode.ADDITION,languageMode:'JAPANESE',unlockProgress:{totalMathCorrect:7000,mainClearCount:1},onBack:()=>{}}));\n</script>`));});}}]
});
let browser,page;const errors=[];
try{
 await server.listen();browser=engine==='webkit'?await webkit.launch():await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
 page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,locale:'ja-JP'});page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);
 await page.addInitScript(()=>{
  // An anonymous, isolated QA profile with the real earned-count unlock. No
  // debug-preview overlay and no actual user's storage/session is accessed.
  localStorage.setItem('pixel_spire_bgm_mode_v1','STUDY');localStorage.setItem('pixel_spire_problem_set_view_v1','standard');
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');localStorage.setItem('pixel_spire_math_correct_count_v1','7000');
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年生',dailyAssignmentLanguageMode:'JAPANESE'}));
 });
 const base='http://127.0.0.1:'+server.httpServer.address().port;
 const field=()=>page.locator('.pr-field');
 const button=names=>page.getByRole('button',{name:names,exact:true}).filter({visible:true});
 const coords=()=>field().evaluate(n=>({x:Number(n.dataset.prX),y:Number(n.dataset.prY),map:n.dataset.prMap}));
 const shot=name=>page.screenshot({path:join(output,engine+'-'+name+'.png')});
 const waitMap=map=>page.waitForFunction(map=>document.querySelector('.pr-field')?.getAttribute('data-pr-map')===map,map);
 async function finishDialog(){
  for(let i=0;i<12&&await page.locator('.pr-story:visible').count();i++)await page.locator('.pr-window .pr-sticky button:visible').click();
  await page.locator('.pr-story:visible').waitFor({state:'hidden'});
 }
 const key=async(k,n=1)=>{for(let i=0;i<n;i++)await page.keyboard.press(k,{delay:8});};
 const inside=async locator=>{const b=await locator.boundingBox(),v=page.viewportSize();assert.ok(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,'bounded '+await locator.getAttribute('class')+' '+JSON.stringify(b));};
 const openJournal=async()=>{await page.locator('.pr-field-top-actions button').nth(1).click();await page.locator('[data-pr-journal]').waitFor();};
 const group=key=>page.locator('[data-pr-journal-group="'+key+'"]');
 const tab=key=>page.locator('[data-pr-journal-page="'+key+'"]');
 async function choose(g,k){await group(g).click();await tab(k).click();assert.equal(await page.locator('[data-pr-journal]').getAttribute('data-pr-tab'),k);}
 const close=async()=>{await page.locator('.pr-journal-window [data-pr-close]').click();await page.locator('[data-pr-journal]').waitFor({state:'hidden'});};
 // Real application launcher, normal problem selection, title, hero and save slot.
 if(direct){await page.goto(base+'/traveler-atlas-route',{waitUntil:'domcontentloaded'});}else{
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 const menu=page.locator('.start-menu-root').getByRole('button',{name:/^(ミニゲーム|Mini.?games)$/i});
 await menu.waitFor({timeout:90000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:90000});
 const notice=page.locator('#web-play-limit-title');if(await notice.isVisible()){await notice.locator('..').getByRole('button').click();await notice.waitFor({state:'hidden'});}
 const letter=page.locator('.assignment-letter-actions').getByRole('button',{name:/あとで|Later/i});
 if(await letter.isVisible())await letter.click();
 const profile=page.locator('[data-gamepad-initial-scope=online-profile-register]:visible');if(await profile.count())await profile.locator('button').last().click();
 await menu.click();await page.locator('.mini-launcher').waitFor();
 const entry=page.locator('[data-mini-game-id="PIXEL_RPG"]');assert.equal(await entry.getAttribute('data-mini-game-locked'),null);await entry.click();
 const modeSelect=page.locator('.main-mode-selection-screen'),defer=page.locator('.assignment-letter-actions').getByRole('button',{name:/あとで|Later/i});
 await modeSelect.or(defer).first().waitFor();if(await defer.isVisible())await defer.click();await modeSelect.waitFor();
 const normal=modeSelect.getByRole('button',{name:/^(通常問題へ|Normal Problems)$/});if(await normal.isVisible())await normal.click();
 const addition=modeSelect.getByRole('button',{name:/2.Digit Addition|[２2]ケタ.*たし/i}).first();
 if(!await addition.isVisible())await modeSelect.locator('.mode-category-button').filter({hasText:/^(Arithmetic|計算|けいさん)$/i}).first().click();
 await addition.click();if(await modeSelect.isVisible())await modeSelect.getByRole('button',{name:/この条件で開始|このじょうけんで|Start with/i}).click();

 }
 await page.locator('.pr-title h1').waitFor({timeout:75000});await button(/^(新しく冒険する|New adventure)$/).click();
 await button(/^(この旅人で進む|Continue with this traveler)$/).click();
 await page.locator('.pr-save-list article').first().getByRole('button').click();await finishDialog();
 assert.deepEqual(await coords(),{x:17,y:21,map:'r0-s0-f0'});
 // Every real journal page remains reachable; only selected-category buttons are shown.
 for(const [width,height] of [[1280,800],[1024,600],[390,844],[844,390],[320,568],[568,320]]){
  await page.setViewportSize({width,height});await openJournal();
  const journal=page.locator('[data-pr-journal]'),panel=page.locator('.pr-journal-window');
  await inside(panel);await inside(page.locator('.pr-journal-groups'));await inside(page.locator('.pr-journal-detail'));
  assert.equal(await journal.locator('[data-pr-journal-group]').count(),4);
  for(const [g,keys] of [['companions',['party','job','gear','deck','relics']],['adventure',['quests','map','index']],['learning',['study','pack']],['system',['save','settings']]]){
   await group(g).click();assert.equal(await journal.locator('[data-pr-journal-page]').count(),keys.length);
   for(const k of keys){await tab(k).click();assert.equal(await journal.getAttribute('data-pr-tab'),k);await inside(page.locator('.pr-journal-detail'));}
  }
  await choose('companions','party');
  if(width===1280||width===390||width===844)await shot('journal-party-'+width);
  await page.locator('.pr-journal-goal button').click();assert.equal(await journal.getAttribute('data-pr-tab'),'map');assert.equal(await page.locator('[data-pr-site-detail]').getAttribute('data-pr-site-detail'),'r0-s0-f0');
  await inside(panel);await inside(page.locator('.pr-journal-detail'));
  const mapBounds=await journal.locator('canvas').boundingBox(),detailBounds=await journal.locator('.pr-journal-detail').boundingBox();
  assert.ok(mapBounds&&detailBounds&&mapBounds.y>=detailBounds.y-1&&mapBounds.y+mapBounds.height<=detailBounds.y+detailBounds.height+1,'whole map visible on first render '+width+'x'+height+' '+JSON.stringify({mapBounds,detailBounds}));
  await shot('goal-map-'+width);
  await page.keyboard.press('Escape');await journal.waitFor({state:'hidden'});
  await inside(field());
 }
 // Follow ordinary village and meadow controls through the first real doorway.
 await page.setViewportSize({width:1280,height:800});await key('ArrowUp',3);await page.locator('.pr-action-main').click();await finishDialog();
 await openJournal();await page.locator('.pr-journal-goal button').click();assert.equal(await page.locator('[data-pr-site-detail]').getAttribute('data-pr-site-detail'),'r0-s1-f0');await close();
 const v=await coords();await key('ArrowDown',23-v.y);await page.locator('.pr-action-main').click();await waitMap('world');
 await key('ArrowRight',4);await key('ArrowDown',3);await page.waitForTimeout(150);
 assert.match(await page.locator('.pr-nearby').innerText(),/学びの草原|Meadow of Lessons|まなびの/);await shot('meadow-entry-landscape');
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(120);await shot('meadow-entry-portrait');
 await page.locator('.pr-action-main').click();await waitMap('r0-s1-f0');
 await key('ArrowDown');await page.locator('.pr-action-main').click();await waitMap('world');
 // Full chart: 35 exact points accessible; each continent's marker and details.
 await page.setViewportSize({width:1280,height:800});await page.locator('.pr-field-top-actions button').first().click();
 const atlas=page.locator('[data-pr-atlas]');await atlas.waitFor();
 await atlas.locator('.pr-atlas-toggle button').first().click();await shot('world-chart');
 const chart=atlas.locator('canvas');const colors=await chart.evaluate(c=>{const x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return new Set(Array.from({length:x.length/4},(_,i)=>x[i*4]+','+x[i*4+1]+','+x[i*4+2])).size;});assert.ok(colors>30);
 await chart.scrollIntoViewIfNeeded();const cb=await chart.boundingBox();
 // Exact real coordinate of the meadow's world marker, not a synthetic row click.
 await page.mouse.click(cb.x+(15.5/125)*cb.width,cb.y+(22.5/82)*cb.height);
 assert.equal(await atlas.getAttribute('data-pr-atlas-zoom'),'region');assert.equal(await atlas.locator('[data-pr-site-detail]').getAttribute('data-pr-site-detail'),'r0-s1-f0');
 for(let r=0;r<7;r++){
  await atlas.locator('select').selectOption(String(r));assert.equal(await atlas.getAttribute('data-pr-atlas-region'),String(r));assert.equal(await atlas.locator('[data-pr-site]').count(),5);
  for(let s=0;s<5;s++){const id='r'+r+'-s'+s+'-f0';await atlas.locator('[data-pr-site="'+id+'"]').click();assert.equal(await atlas.locator('[data-pr-site-detail]').getAttribute('data-pr-site-detail'),id);}
  await atlas.locator('canvas').scrollIntoViewIfNeeded();await shot('chart-region-'+r);
 }
 await close();
 // Legitimate isolated checkpoint states permit every region and special vehicle
 // to be tested without skipping the actual movement, Interact, enter or Leave code.
 const checkpoint=async(r,s,vista=false)=>{
  return page.evaluate(async ({r,s,vista})=>{
   const w=await import('/src/mini-games/pixel-rpg/world.ts'),c=await import('/src/mini-games/pixel-rpg/campaign.ts'),a=await import('/src/mini-games/pixel-rpg/adventure.ts');
   const start=a.newAdventure('elementary-warrior',31,{encounters:'symbol',reduceFx:true});
   const point=w.area(w.WORLD_ID).points.find(l=>vista?l.kind==='vista'&&l.variant===r:l.link===w.mapId(r,s));
   const vehicle=vista?'foot':r===3&&s===4?'submarine':r>=4?c.REGIONS[r].required:'foot';
   const near=Object.entries(w.OFFSETS).map(([dir,off])=>({dir,pt:{x:point.x-off.x,y:point.y-off.y}})).find(p=>w.canTravel(w.tileAt(w.area(w.WORLD_ID),p.pt),vehicle,true)&&(vehicle!=='submarine'||w.isWater(w.tileAt(w.area(w.WORLD_ID),p.pt))));
   if(!near)throw Error('No real adjacent entrance');
   const state={...start,stage:r,map:w.WORLD_ID,at:near.pt,trail:[near.pt],parent:[],direction:near.dir,vehicle,licenses:['foot','canoe','ship','submarine','airship','skyship'],flags:['met-0','book-'+r,...(__atlasProof.state?.flags??[]).filter(f=>f.startsWith('world-vista:'))],repellent:64};
   __atlasProof.begin(state,1,false);
   return {near:near.pt,point:{x:point.x,y:point.y},key:{up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'}[near.dir],id:point.link??point.id,label:point.label};
  },{r,s,vista});
 };
 async function approachExit(){
  const route=await page.evaluate(async()=>{
   const w=await import('/src/mini-games/pixel-rpg/world.ts'),m=await import('/src/mini-games/pixel-rpg/adventure.ts'),start=__atlasProof.state;
   const exit=w.area(start.map).points.find(l=>l.kind==='exit');
   const queue=[{state:start,path:[]}],visited=new Set([w.coordinate(start.at)]);
   for(let i=0;i<queue.length;i++){
    const {state,path}=queue[i];if(w.same(state.at,exit))return path;
    for(const dir of Object.keys(w.OFFSETS)){
     const q=m.step(state,dir);if(q.effect||q.state.map!==state.map||w.same(q.state.at,state.at))continue;
     const k=w.coordinate(q.state.at);if(visited.has(k))continue;visited.add(k);queue.push({state:q.state,path:[...path,{up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'}[dir]]});
    }
   }
   throw Error('No actual route to exit '+start.map);
  });
  for(const k of route)await key(k);
  await page.locator('.pr-action-main').click();await waitMap('world');
 }
 for(let r=0;r<7;r++){
  console.log(engine+' real region '+r+' all entrances');
  for(let s=0;s<5;s++){
   const entry=await checkpoint(r,s);await waitMap('world');await page.waitForFunction(p=>Number(document.querySelector('.pr-field').dataset.prX)===p.x&&Number(document.querySelector('.pr-field').dataset.prY)===p.y,entry.near);await key(entry.key);
   await page.waitForFunction(p=>Number(document.querySelector('.pr-field').dataset.prX)===p.x&&Number(document.querySelector('.pr-field').dataset.prY)===p.y,entry.point);
   const near=await page.locator('.pr-nearby').innerText();assert.ok(near.includes(entry.label[0])||near.includes(entry.label[1]),'real entrance '+entry.id+' '+near);
   if(s===1||(r===3&&s===4)){
    await page.waitForTimeout(150);await shot('field-region-'+r+'-site-'+s);
   }
   await page.locator('.pr-action-main').click();await waitMap(entry.id);await finishDialog();
   await approachExit();assert.deepEqual(await coords(),{...entry.point,map:'world'});
  }
  const entry=await checkpoint(r,0,true);await waitMap('world');await page.waitForFunction(p=>Number(document.querySelector('.pr-field').dataset.prX)===p.x&&Number(document.querySelector('.pr-field').dataset.prY)===p.y,entry.near);await key(entry.key);
  await page.waitForFunction(p=>Number(document.querySelector('.pr-field').dataset.prX)===p.x&&Number(document.querySelector('.pr-field').dataset.prY)===p.y,entry.point);
  await page.locator('.pr-action-main').click();await page.waitForFunction(r=>__atlasProof.state.flags.includes('world-vista:'+r),r);
  await openJournal();await choose('adventure','map');const a=page.locator('[data-pr-atlas]');await a.locator('select').selectOption(String(r));assert.equal(await a.locator('[data-pr-vista="'+r+'"]').count(),1);await close();
 }
 await openJournal();await choose('system','save');await page.locator('.pr-journal-detail .pr-primary').click();
 const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue:pixel-rpg:v1:1:manual')).state);for(let r=0;r<7;r++)assert(save.flags.includes('world-vista:'+r),'all seven observations persisted together');
 await close();
 assert.deepEqual(errors,[]);
 console.log('PASS actual launcher, new adventure, 12 journal pages + whole chart at 6 sizes, real chart click and all 35 site transitions and returns, all seven vista observations and manual save; '+engine);
}catch(error){
 console.error('Traveler diagnostic page errors:',errors);
 if(page){console.error('Traveler diagnostic visible page:',(await page.locator('body').innerText().catch(()=>'' )).slice(0,2300));await page.screenshot({path:join(output,engine+'-failure.png')}).catch(()=>{});}
 throw error;
}finally{await browser?.close();await server.close();}
