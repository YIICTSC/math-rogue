import assert from 'node:assert/strict';
import {createServer as reservePort} from 'node:net';
import {createRequire} from 'node:module';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-visit-local-ui-'));
await mkdir(output,{recursive:true});
const probe=reservePort();
const port=await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',()=>resolve(probe.address().port));});
await new Promise((resolve,reject)=>probe.close(err=>err?reject(err):resolve()));
const origin='http://127.0.0.1:'+port,at=new Date(2026,11,10,11).valueOf();
const enableExercise=process.env.QA_ISLAND_VISIT_COOP==='1';
const compactExercise=enableExercise&&process.env.QA_ISLAND_VISIT_COMPACT==='1';
const treasureTest=enableExercise&&process.env.QA_ISLAND_VISIT_TREASURE==='1';
const insects=enableExercise&&process.env.QA_ISLAND_VISIT_INSECTS==='1';
const pondTest=insects||enableExercise&&process.env.QA_ISLAND_VISIT_POND==='1';
const buildingTest=enableExercise&&process.env.QA_ISLAND_VISIT_BUILD==='1';
const {outputFiles:[file]}=await build({entryPoints:['server/islandVisitLoopback.ts'],bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
const nodeModule={exports:{}};
new Function('require','module','exports',file.text)(createRequire(import.meta.url),nodeModule,nodeModule.exports);
// Existing visit controls keep a fixed server fixture clock. The pond plays against
// the real loopback timer so a cue can only appear from the actual server tick.
let pondClockStart=null;
const serverClock=()=>pondClockStart===null?at:at+Math.max(0,Math.floor(performance.now()-pondClockStart));
const visit=await nodeModule.exports.startIslandVisitLoopback({enabled:true,origin,now:serverClock,...(enableExercise?{cooperativeEnabled:true}:{})});
let vite,browser;
const contexts=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  define:{'import.meta.env.VITE_ISLAND_VISIT_LOOPBACK':JSON.stringify('1'),'import.meta.env.VITE_ISLAND_VISIT_LOOPBACK_PORT':JSON.stringify(String(visit.port)),
   'import.meta.env.VITE_ISLAND_VISIT_COOP':JSON.stringify(enableExercise?'1':'0')},
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null},plugins:[{name:'local-island-visit-ui',configureServer(v){
   v.middlewares.use('/island-visit-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await v.transformIndexHtml('/island-visit-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1']});

 async function session(config){
  const c=await browser.newContext({viewport:config.viewport??(config.touch?{width:390,height:844}:{width:1120,height:740}),hasTouch:config.touch,locale:config.touch?'en-US':'ja-JP'});
  contexts.push(c);
  await c.addInitScript(()=>{
   const Native=window.WebSocket,created=[];
   let nextFailure='';
   window.failNextLocalVisitConnection=kind=>{nextFailure=kind;};
   window.WebSocket=new Proxy(Native,{construct(target,args,newTarget){
    if(!String(args[0]).endsWith('/island-visit-loopback'))return Reflect.construct(target,args,newTarget);
    const attempt=nextFailure;nextFailure='';
    if(attempt==='throw')throw new Error('Simulated local connection unavailable');
    if(attempt==='stall')return new class extends EventTarget{
     readyState=0;
     close(){this.readyState=3;this.dispatchEvent(new Event('close'));}
    }();
    const s=Reflect.construct(target,args,newTarget);created.push(s);return s;
   }});
   window.endLocalVisitTransport=()=>created.at(-1)?.close();
   window.localVisitTransportCount=()=>created.length;
  });
  const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.clock.setFixedTime(at);
  await page.goto(origin+'/island-visit-test?lang='+config.lang,{waitUntil:'domcontentloaded'});
  const before=await page.evaluate(async({at,who})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const f=await import('/src/mini-games/gakuro-island/islandFieldStations.ts');
   const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'Local island',playerName:who,avatar:'high-school-warrior'},at);
   const world=f.islandFieldStationWorld(s),board=f.islandFieldStations(world).find(x=>x.id==='board');
   const atBoard=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-board.x)+Math.abs(p.z-board.z)===1);
   if(!atBoard)throw new Error('synthetic board route unavailable');
   s.position={x:atBoard.x,z:atBoard.z};
   localStorage.setItem('gakuro-island-save-v1',e.writeIslandSave(s));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
   return {inventory:s.inventory,coins:s.coins,position:s.position};
  },{at,who:config.who});
  const click=locator=>config.touch?locator.tap():locator.click();
  const button=(name,root=page)=>root.getByRole('button',{name});
  await click(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const picker=page.locator('[data-island-problem-entry]');
  await click(picker.getByRole('button',{name:config.touch?'Math':'計算',exact:true}));
  await click(button(config.touch?/Math G1: Addition and Subtraction/:/1(?:けた|ケタ)のたし算/,picker).first());
  await click(button(config.touch?/Start with These Settings/:/この条件で開始/,picker));
  await click(button(config.touch?/Continue/:/つづきから/));
  await click(page.locator('[data-island-learning-board-open]'));
  await click(page.locator('[data-island-visit-entry]'));
  const panel=page.locator('[data-island-visit-panel]'),phase=name=>panel.locator('[data-island-visit-phase="'+name+'"]').waitFor();
  return {before,errors,page,panel,phase,click,button};
 }

 const host=await session({lang:'ja',who:'Local Host',touch:false});
 const guest=await session({lang:'en',who:'Local Guest',touch:true,viewport:compactExercise?{width:568,height:320}:undefined});
 const open=host.button('招待を開く',host.panel);
 assert(await open.isDisabled());
 const checked=host.panel.getByRole('checkbox');
 const scope=host.panel.getByLabel('見学できる範囲');
 const draft=host.panel.locator('[data-island-visit-host-preview] svg');
 assert(await checked.isDisabled());
 await scope.selectOption('whole');const wholeSize=await draft.getAttribute('viewBox');
 assert.notEqual(wholeSize,'0 0 7 7');
 await checked.check();assert(await open.isEnabled());
 await scope.selectOption('near');assert(await open.isDisabled());assert(!(await checked.isChecked()));
 assert.equal(await draft.getAttribute('viewBox'),'0 0 7 7');
 const confirmedShape=await draft.locator('path').evaluateAll(paths=>paths.map(p=>[p.getAttribute('d'),p.getAttribute('fill')]));
 await checked.check();
 await host.page.screenshot({path:join(output,'normal-island-visit-host-preview-ja.png'),animations:'disabled'});
 await host.click(open);await host.phase('hosting');
 const code=await host.panel.locator('.island-visit-code').innerText();assert.match(code,/^[A-F0-9]{16}$/);
 await guest.panel.getByLabel('Invitation code').fill(code);
 await guest.click(guest.button('Request a visit',guest.panel));await guest.phase('waiting');
 assert.equal(await guest.panel.locator('[data-island-visit-map]').count(),0);
 const another=await session({lang:'en',who:'Another Guest',touch:true,viewport:compactExercise?{width:320,height:568}:undefined});
 await another.panel.getByLabel('Invitation code').fill(code);
 await another.click(another.button('Request a visit',another.panel));await another.phase('waiting');
 const status=host.panel.getByRole('status');
 await status.filter({hasText:'承認待ち：2人'}).waitFor();
 const approve=host.button(/見学者 [0-9]+を承認/,host.panel).first();
 await approve.focus();await host.page.keyboard.press('Enter');await guest.phase('viewing');
 await host.page.waitForFunction(()=>document.activeElement?.matches('[data-island-visit-waiting-seat]'));
 await host.page.screenshot({path:join(output,'normal-island-visit-host-next-request-ja.png'),animations:'disabled'});
 await host.page.keyboard.press('Tab');
 await host.page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')?.endsWith('を承認'));
 await host.page.keyboard.press('Tab');
 await host.page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')?.endsWith('の申請を断る'));
 await host.page.keyboard.press('Space');await another.phase('ended');
 await status.filter({hasText:'承認待ち：0人。承認済み：1人。'}).waitFor();
 await host.page.waitForFunction(()=>document.activeElement?.matches('[data-island-visit-panel] [role=status]'));
 await guest.panel.getByRole('img',{name:'Shared terrain-only map'}).waitFor();
 const visible=await guest.panel.innerText();assert(!visible.includes('Local Host')&&!visible.includes(code));
 const received=guest.panel.locator('[data-island-visit-map] svg');
 assert.equal(await received.getAttribute('viewBox'),'0 0 7 7');
 assert.deepEqual(await received.locator('path').evaluateAll(paths=>paths.map(p=>[p.getAttribute('d'),p.getAttribute('fill')])),confirmedShape);
 await guest.page.screenshot({path:join(output,'normal-island-visit-approved-en.png'),animations:'disabled'});
 assert.equal(await guest.panel.locator('[data-island-visit-guest-walk]').count(),0,'walking starts only on request');
 await guest.click(guest.panel.locator('[data-island-visit-start-walk]'));
 const walk=guest.panel.locator('[data-island-visit-guest-walk]');await walk.waitFor();
 await guest.page.waitForFunction(()=>document.activeElement?.hasAttribute('data-island-visit-guest-controls'));
 const pos=walk.locator('[data-island-visit-guest-position]'),startPos=await pos.getAttribute('data-island-visit-guest-position');
 assert.match(startPos,/^\d+,\d+$/);
 let moved=false;for(const key of ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft']){
  await guest.page.keyboard.press(key);
  if(await pos.getAttribute('data-island-visit-guest-position')!==startPos){moved=true;break;}
 }
 assert(moved,'the approved guest can step from the spawn');
 await guest.page.screenshot({path:join(output,'normal-island-visit-walk-en.png'),animations:'disabled'});
 // A second guest can be viewing when the first alternates between walking and the map.
 await another.click(another.button('Start over',another.panel));await another.phase('idle');
 await another.panel.getByLabel('Invitation code').fill(code);
 await another.click(another.button('Request a visit',another.panel));await another.phase('waiting');
 await host.click(host.button(/見学者 [0-9]+を承認/,host.panel));await another.phase('viewing');
 await status.filter({hasText:'承認待ち：0人。承認済み：2人。'}).waitFor();
 const exercise='[data-island-visit-cooperative]';
 if(enableExercise){
  assert.equal(await guest.panel.locator(exercise).count(),0,'a guest has no opt-in control before the host starts');
  const hostGame=host.panel.locator(exercise),firstGame=guest.panel.locator(exercise),secondGame=another.panel.locator(exercise);
  await host.click(hostGame.getByRole('button',{name:'協力観察を始める',exact:true}));
  await firstGame.locator('button').filter({hasText:'Join cooperative observations'}).waitFor();
  await secondGame.locator('button').filter({hasText:'Join cooperative observations'}).waitFor();
  assert.equal(await walk.locator('[data-island-visit-observation-marker]').count(),0);
  await guest.click(firstGame.getByRole('button',{name:'Join cooperative observations'}));
  if(compactExercise)await walk.locator('[data-island-visit-walk-progress]').getByText(/Observations 0\//).waitFor();
  else await firstGame.getByText(/Observations complete: 0/).waitFor();
  assert.equal(await secondGame.locator('li').count(),0,'approved but not joined: do not expose landmark locations');
  assert.match(await secondGame.getAttribute('data-island-visit-cooperative'),/^offered$/);
  await another.click(secondGame.getByRole('button',{name:'Join cooperative observations'}));
  await secondGame.getByText(/Observations complete: 0/).waitFor();
  await another.click(another.panel.locator('[data-island-visit-start-walk]'));
  const secondWalk=another.panel.locator('[data-island-visit-guest-walk]');await secondWalk.waitFor();
  const goals=(await firstGame.locator('li').allTextContents()).map(t=>{
   const match=t.match(/Landmark (\d+) \((\d+), (\d+)\):/);
   assert(match,'projection-relative checkpoint is visible in the accessible list');
   return {id:+match[1],x:+match[2]-1,z:+match[3]-1};
  });
  assert(goals.length>=2&&goals.length<=4);
  const openTiles=await walk.locator('svg rect').evaluateAll(rects=>rects
   .filter(rect=>!['#448fc2','#60b4d2'].includes(rect.getAttribute('fill')))
   .map(rect=>[rect.getAttribute('x'),rect.getAttribute('y')].join(',')));
  const allowed=new Set(openTiles);
  const routeTo=(from,goal)=>{
   const [x,z]=from.split(',').map(Number),q=[[x,z,[]]],seen=new Set([from]);
   for(const [a,b,path] of q){
    if(a===goal.x&&b===goal.z)return path;
    for(const [dx,dz,key] of [[0,-1,'ArrowUp'],[1,0,'ArrowRight'],[0,1,'ArrowDown'],[-1,0,'ArrowLeft']]){
     const to=[a+dx,b+dz].join(',');
     if(!seen.has(to)&&allowed.has(to)){seen.add(to);q.push([a+dx,b+dz,[...path,key]]);}
    }
   }
   throw new Error('Cannot reach checkpoint '+goal.id);
  };
  const centered=(locator,hit=true)=>locator.evaluate((element,check)=>{
   const rect=element.getBoundingClientRect(),body=element.closest('.island-visit-body').getBoundingClientRect();
   const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
   return {x,y,height:rect.height,visible:rect.top>=body.top&&rect.bottom<=body.bottom&&rect.left>=body.left&&rect.right<=body.right
     &&(!check||element.contains(document.elementFromPoint(x,y)))};
  },hit);
  const directTap=async(session,locator)=>{
   const target=await centered(locator);
   assert(target.visible&&target.height>=44,JSON.stringify(target));
   await session.page.touchscreen.tap(target.x,target.y);
  };
  const layout=(view)=>view.evaluate(section=>{
   const body=section.closest('.island-visit-body'),dialog=body.closest('dialog');
   const collect=el=>{const r=el?.getBoundingClientRect();return r?{left:r.left,top:r.top,width:r.width,height:r.height,bottom:r.bottom}:null;};
   const progress=section.querySelector('[data-island-visit-walk-progress]'),box=progress?.getBoundingClientRect();
   const covering=box&&document.elementFromPoint(box.left+box.width/2,box.top+box.height/2);
   return {viewport:[innerWidth,innerHeight],scrollTop:body.scrollTop,clientHeight:body.clientHeight,scrollHeight:body.scrollHeight,
    body:collect(body),header:collect(dialog.querySelector('header')),headerDisplay:getComputedStyle(dialog.querySelector('header')).display,
    headerTitleSize:getComputedStyle(dialog.querySelector('h3')).fontSize,headerButtonSize:getComputedStyle(dialog.querySelector('header button')).fontSize,bar:collect(section.querySelector('[data-island-visit-guest-bar]')),
    progress:collect(progress),controls:collect(section.querySelector('[data-island-visit-guest-controls]')),
    covering:covering?.outerHTML.split('>')[0].slice(0,240)};
  });
  const observe=async(s,view,goal)=>{
   const here=await view.locator('[data-island-visit-guest-position]').getAttribute('data-island-visit-guest-position');
   assert.match(here,/^\d+,\d+$/);
   const beforeFocus=compactExercise?await layout(view):null;
   await view.locator('[data-island-visit-guest-controls]').focus();
   const afterFocus=compactExercise?await layout(view):null;
   const taps={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
   for(const key of routeTo(here,goal)){
    if(compactExercise&&goal.id===1)await directTap(s,view.locator('[data-island-visit-guest-direction="'+taps[key]+'"]'));
    else await s.page.keyboard.press(key);
   }
   const action=view.locator('[data-island-visit-observe="'+goal.id+'"]');
   if(compactExercise){
    const progress=view.locator('[data-island-visit-walk-progress]');
    await progress.getByText('Move: arrows / WASD',{exact:true}).waitFor();
    const fit=await Promise.all([centered(progress),centered(action),...await Promise.all(['up','down','left','right'].map(key=>
      centered(view.locator('[data-island-visit-guest-direction="'+key+'"]'))))]);
    const afterMovement=await layout(view);
    console.log('COMPACT CHECKPOINT '+JSON.stringify({goal:goal.id,beforeFocus,afterFocus,afterMovement,fit}));
    if(!fit.every(x=>x.visible))await s.page.screenshot({path:join(output,'compact-failed-'+afterMovement.viewport.join('x')+'.png'),animations:'disabled'});
    assert(fit.every(x=>x.visible),'progress, observation, and all arrows must be hit-visible without scrolling: '+JSON.stringify(fit));
    assert(fit.slice(1).every(x=>x.height>=44),'all compact actions must keep a 44px target');
    if(goal.id===1)await s.page.screenshot({path:join(output,s===guest?'small-cooperative-landscape-mark.png':'small-cooperative-portrait-mark.png'),animations:'disabled'});
    await directTap(s,action);
   }else await s.click(action);
  };
  for(const goal of goals){
   await observe(guest,walk,goal);
   await observe(another,secondWalk,goal);
  }
  if(compactExercise){
   for(const view of [walk,secondWalk]){
    const done=view.locator('[data-island-visit-walk-progress] [role=status]').getByText('All observations complete!',{exact:true});
    await done.waitFor();assert((await centered(done,false)).visible,'completion caption stays in the viewport');
    assert.equal(await done.getAttribute('aria-live'),'polite');
   }
  }else{
   await firstGame.getByText('All observations are complete!',{exact:true}).waitFor();
   await secondGame.getByText('All observations are complete!',{exact:true}).waitFor();
  }
  await hostGame.getByText('すべての観察が完了しました！',{exact:true}).waitFor();
  await guest.page.screenshot({path:join(output,'normal-island-visit-cooperative-complete-en.png'),animations:'disabled'});
  await host.click(hostGame.getByRole('button',{name:'協力観察を終了',exact:true}));
  await firstGame.waitFor({state:'detached'});await secondGame.waitFor({state:'detached'});
  assert.equal(await walk.locator('[data-island-visit-observation-marker]').count(),0,'stopping only closes the exercise, not the walk');
  await guest.phase('viewing');await another.phase('viewing');
  await secondWalk.locator('[data-island-visit-guest-controls]').focus();
  await another.page.keyboard.press('Escape');await secondWalk.waitFor({state:'detached'});
  if(compactExercise&&!pondTest){
   await guest.page.setViewportSize({width:390,height:844});
   await another.page.setViewportSize({width:390,height:844});
  }
 }else assert.equal(await host.panel.locator(exercise).count(),0,'normal mode offers no exercise control');
 if(treasureTest){
  const hunt='[data-island-visit-treasure]', h=host.panel.locator(hunt), a=guest.panel.locator(hunt), b=another.panel.locator(hunt);
  const hostGame=host.panel.locator(exercise);
  await host.click(h.getByRole('button',{name:'宝さがしを始める',exact:true}));
  await a.getByRole('button',{name:'Join treasure hunt',exact:true}).waitFor();
  await b.getByRole('button',{name:'Join treasure hunt',exact:true}).waitFor();
  await hostGame.waitFor({state:'detached'});
  assert.equal(await a.locator('[data-treasure-map-marker]').count(),0,'maps with clues require separate consent');
  await guest.click(a.getByRole('button',{name:'Join treasure hunt',exact:true}));
  await a.getByRole('img',{name:'Treasure map with chests and the start'}).waitFor();
  assert.equal(await b.locator('[data-treasure-map-marker]').count(),0,'first guest consent does not join the second guest');
  await another.click(b.getByRole('button',{name:'Join treasure hunt',exact:true}));
  await b.getByRole('img',{name:'Treasure map with chests and the start'}).waitFor();
  const readClue=async section=>{
   const text=await section.locator('[data-treasure-clue]').textContent();
   const marks=await section.locator('[data-treasure-map-marker]').evaluateAll(nodes=>nodes.map(el=>({
    id:Number(el.getAttribute('data-treasure-map-marker')),x:Number(el.getAttribute('data-x')),z:Number(el.getAttribute('data-z')),
   })));
   const start=marks.find(x=>x.id===0),steps=[...text.matchAll(/(\d+) squares? (east|west|north|south)/g)];
   assert(steps.length>0,'player-facing clue explains the answer');
   const dx=steps.reduce((n,[,amount,direction])=>n+Number(amount)*(direction==='east'?1:direction==='west'?-1:0),0);
   const dz=steps.reduce((n,[,amount,direction])=>n+Number(amount)*(direction==='south'?1:direction==='north'?-1:0),0);
   const solutions=marks.filter(m=>m.id>0&&m.x===start.x+dx&&m.z===start.z+dz);
   assert.equal(solutions.length,1);
   return {guess:solutions[0].id,wrong:marks.find(m=>m.id>0&&m.id!==solutions[0].id).id};
  };
  const {guess,wrong}=await readClue(a);
  assert.deepEqual(await readClue(b),{guess,wrong});
  const choice=(p,id)=>p.locator('[data-treasure-choice="'+id+'"]');
  await guest.click(choice(a,wrong));
  await a.getByRole('alert').getByText(/does not match the clue/i).waitFor();
  await guest.click(choice(a,guess));
  await a.getByText(/Your answer is recorded/).waitFor();
  await b.getByText(/choose a chest to confirm/i).waitFor();
  assert.equal(await a.locator('[data-treasure-choice]').count(),0,'the first guest cannot also confirm');
  await guest.click(a.getByRole('button',{name:'Leave treasure hunt only',exact:true}));
  await b.locator('[data-treasure-updated]').waitFor();await b.getByText(/Pick one chest that matches the clue/).waitFor();
  await a.getByRole('button',{name:'Join treasure hunt',exact:true}).waitFor();
  await guest.click(a.getByRole('button',{name:'Join treasure hunt',exact:true}));
  await another.click(choice(b,guess));
  await a.getByText(/choose a chest to confirm/i).waitFor();
  await guest.page.screenshot({path:join(output,'island-coop-treasure-map-en.png'),animations:'disabled'});
  const confirm=choice(a,guess);
  assert((await confirm.boundingBox()).height>=44,'treasure buttons have a comfortable touch target');
  await guest.click(confirm);
  await a.getByText('Two guests found the treasure chest!',{exact:true}).waitFor();
  await b.getByText('Two guests found the treasure chest!',{exact:true}).waitFor();
  await h.getByText('2人で宝箱を見つけました！',{exact:true}).waitFor();
  await guest.page.screenshot({path:join(output,'island-coop-treasure-complete-en.png'),animations:'disabled'});
  await host.click(h.getByRole('button',{name:'宝さがしを終了',exact:true}));
  await a.waitFor({state:'detached'});await b.waitFor({state:'detached'});
  await guest.phase('viewing');await another.phase('viewing');
  await hostGame.getByRole('button',{name:'協力観察を始める',exact:true}).waitFor();
  console.log('PASS actual local treasure map and clue, wrong answer, separate opt-in, withdrawal resets without leaving, two different arrivals confirm and normal visit continues');
 }

 if(buildingTest){
  const selector='[data-island-visit-building]',h=host.panel.locator(selector),a=guest.panel.locator(selector),b=another.panel.locator(selector);
  await h.getByRole('combobox',{name:'設計図'}).selectOption('lookout');
  await host.click(h.getByRole('button',{name:'協力工作を始める',exact:true}));
  await a.getByRole('button',{name:'Join the building activity',exact:true}).waitFor();
  await b.getByRole('button',{name:'Join the building activity',exact:true}).waitFor();
  await host.panel.locator('[data-island-visit-treasure]').waitFor({state:'detached'});
  await host.panel.locator(exercise).waitFor({state:'detached'});
  assert.equal(await a.locator('[data-build-cell]').count(),0);
  await guest.click(a.getByRole('button',{name:'Join the building activity',exact:true}));
  await a.getByText('Waiting for at least two builders.',{exact:true}).waitFor();
  assert.equal(await a.locator('[data-build-cell]:enabled').count(),0,'one guest cannot place blocks');
  assert.equal(await b.locator('[data-build-cell]').count(),0,'other visitor needs separate assent before blueprint is sent');
  await another.click(b.getByRole('button',{name:'Join the building activity',exact:true}));
  await a.getByText('Lookout',{exact:true}).waitFor();
  await a.locator('[data-build-cell]:enabled').first().waitFor();
  const places=await a.locator('[data-build-cell]').evaluateAll(nodes=>nodes.map(el=>({
   cell:el.getAttribute('data-build-cell'),material:el.getAttribute('data-build-target'),
  })));
  assert.equal(places.length,6);
  const at=(p,n)=>p.locator('[data-build-cell="'+n+'"]');
  const choose=(p,m)=>p.locator('[data-build-material="'+m+'"]');
  const place=async(s,p,{cell,material})=>{
   await s.click(choose(p,material));
   await s.click(at(p,cell));
   await p.locator('[data-build-cell="'+cell+'"][data-build-placed]').waitFor();
  };
  await guest.click(choose(a,'wood'));
  await guest.click(at(a,places[0].cell));
  await a.getByRole('alert').filter({hasText:'Choose the material shown in this square.'}).waitFor();
  assert.equal(await a.locator('[data-build-placed]').count(),0);
  await place(guest,a,places[0]);
  await b.locator('[data-build-cell="'+places[0].cell+'"][data-build-placed]').waitFor();
  await guest.click(a.getByRole('button',{name:'Leave building activity only',exact:true}));
  await b.locator('[data-build-updated]').waitFor();
  await b.getByText('Waiting for at least two builders.',{exact:true}).waitFor();
  assert.equal(await b.locator('[data-build-placed]').count(),0,'withdrawn designer leaves no test pieces');
  await a.getByRole('button',{name:'Join the building activity',exact:true}).waitFor();
  await guest.click(a.getByRole('button',{name:'Join the building activity',exact:true}));
  for(const p of places.slice(0,3))await place(guest,a,p);
  await a.getByText(/You placed your share/i).waitFor();
  assert.equal(await a.locator('[data-build-cell]:enabled').count(),0);
  await b.locator('[data-build-cell]:enabled').first().waitFor();
  assert((await b.locator('[data-build-cell]:enabled').first().boundingBox()).height>=44);
  await another.page.screenshot({path:join(output,'island-build-blueprint-in-progress.png'),animations:'disabled'});
  for(const p of places.slice(3))await place(another,b,p);
  await a.getByText('You completed the blueprint together!',{exact:true}).waitFor();
  await b.getByText('You completed the blueprint together!',{exact:true}).waitFor();
  await h.getByText('みんなで設計図を完成させました！',{exact:true}).waitFor();
  await another.page.screenshot({path:join(output,'island-build-blueprint-complete.png'),animations:'disabled'});
  await host.click(h.getByRole('button',{name:'協力工作を終了',exact:true}));
  await a.waitFor({state:'detached'});await b.waitFor({state:'detached'});
  await guest.phase('viewing');await another.phase('viewing');
  console.log('PASS actual tabletop construction: host picks plan, two visitors join independently, material match, share limits, withdrawal/rejoin, completion and return to normal visit');
 }
 if(pondTest){
  pondClockStart=performance.now();
  const selector='[data-island-visit-pond]',h=host.panel.locator(selector),a=guest.panel.locator(selector),b=another.panel.locator(selector);
  const saved=async ({page})=>page.evaluate(()=>localStorage.getItem('gakuro-island-save-v1'));
  const beforePond=await Promise.all([host,guest,another].map(saved));
  const guestWasWalking=await guest.panel.locator('[data-island-visit-guest-walk]').count()>0;
  const joinLabel=insects?'Join the insect-catching activity':'Join the fishing activity';
  const leave=insects?'Leave insect-catching activity only':'Leave fishing activity only';
  const waiting=insects?'Waiting for at least two bug catchers.':'Waiting for at least two anglers.';
  const act=p=>p.locator('[data-pond-action]');
  const count=(p,n)=>p.locator('[data-pond-count="'+n+'"]').waitFor();
  const visibleRect=locator=>locator.evaluate(el=>{
   const r=el.getBoundingClientRect(),body=el.closest('.island-visit-body').getBoundingClientRect();
   const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   return r.top>=body.top-.5&&r.bottom<=Math.min(body.bottom,innerHeight)+.5&&r.left>=0&&r.right<=innerWidth&&
    (el===hit||el.contains(hit));
  });
  const waitBite=(p)=>p.locator(insects?'[data-insect-cue="landed"]':'[data-pond-float="bite"]').waitFor();
  const playCatch=async(s,p)=>{
   await s.click(act(p));await waitBite(p);await s.click(act(p));
  };
  await host.click(h.getByRole('button',{name:insects?'共同虫取りを始める':'共同釣りを始める',exact:true}));
  await a.getByRole('button',{name:joinLabel,exact:true}).waitFor();await b.getByRole('button',{name:joinLabel,exact:true}).waitFor();
  if(compactExercise){
   assert(await visibleRect(a.getByText(insects?'Net the insect when it lands. This does not change your island items or records.':'Reel in at the signal. This does not change your island items or records.',{exact:true})), 'pond instructions visible in small landscape');
   assert(await visibleRect(a.getByRole('button',{name:joinLabel,exact:true})), 'pond join control visible in small landscape');
  }
  await host.panel.locator('[data-island-visit-building]').waitFor({state:'detached'});
  await guest.click(a.getByRole('button',{name:joinLabel,exact:true}));
  await a.getByText(waiting,{exact:true}).waitFor();
  assert(await act(a).isDisabled());
  assert.equal(await b.locator('[data-pond-action]').count(),0);
  await another.click(b.getByRole('button',{name:joinLabel,exact:true}));
  await guest.click(act(a));
  await a.locator(insects?'[data-insect-cue="flying"]':'[data-pond-float="waiting"]').waitFor();
  await act(a).press('Enter');
  await a.getByText(insects?'The insect flew away. Approach again!':'The fish got away. Cast again!',{exact:true}).waitFor();
  await count(b,0);
  await guest.click(act(a));
  await waitBite(a);
  const cue=a.locator('[data-pond-cue]');
  assert.equal(await cue.getAttribute('role'),'status');
  if(compactExercise){
   assert(await visibleRect(cue),'bite label must be fully visible in a small landscape');
   assert(await visibleRect(act(a)),'reel must be directly touchable with the cue still visible');
  }
  const touch=await act(a).boundingBox();assert(touch&&touch.height>=44&&touch.width>=44);
  await a.screenshot({path:join(output,insects?'island-meadow-landed-en.png':'island-pond-bite-en.png'),animations:'disabled'});
  if(compactExercise){
   const bounds=await act(a).boundingBox();await guest.page.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  }else await act(a).press('Enter');
  await count(h,1);await count(b,1);
  await guest.click(a.getByRole('button',{name:leave,exact:true}));
  await count(h,0);await count(b,0);
  await b.getByText(waiting,{exact:true}).waitFor();assert(await act(b).isDisabled());
  await guest.click(a.getByRole('button',{name:joinLabel,exact:true}));
  await playCatch(guest,a);await playCatch(another,b);
  await a.getByText(insects?'You caught two insects together!':'You caught two fish together!',{exact:true}).waitFor();
  await b.getByText(insects?'You caught two insects together!':'You caught two fish together!',{exact:true}).waitFor();
  await h.getByText(insects?'2人で虫をつかまえた！':'2人でつれた！',{exact:true}).waitFor();
  await b.screenshot({path:join(output,insects?'island-meadow-complete-en.png':'island-pond-complete-en.png'),animations:'disabled'});
  await host.click(h.getByRole('button',{name:insects?'共同虫取りを終了':'共同釣りを終了',exact:true}));
  await a.waitFor({state:'detached'});await b.waitFor({state:'detached'});
  await guest.phase('viewing');await another.phase('viewing');
  await guest.panel.locator(guestWasWalking?'[data-island-visit-guest-walk]':'[data-island-visit-map]').waitFor({state:'visible'});
  await another.panel.locator('[data-island-visit-map]').waitFor({state:'visible'});
  assert.deepEqual(await Promise.all([host,guest,another].map(saved)),beforePond,'fishing must not touch the ordinary local save');
  if(compactExercise){
   await guest.page.setViewportSize({width:390,height:844});
   await another.page.setViewportSize({width:390,height:844});
  }
  console.log(`PASS actual noticeboard ${insects?'meadow':'pond'}: two distinct guests, early retry, live cue, 44px keyboard/touch controls, withdrawal, completion, return and unchanged ordinary saves`);
 }
 const startWalk=guest.panel.locator('[data-island-visit-start-walk]');
 const backToMap=guest.button('Back to terrain map',walk);
 assert.equal(await backToMap.count(),1,'the walking screen must offer a return to the map without leaving the visit');
 assert(await backToMap.evaluate(el=>{
  const r=el.getBoundingClientRect(),top=el.closest('dialog').getBoundingClientRect().top;
  return r.height>=44&&r.top>=top&&r.bottom<=innerHeight&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===el;
 }),'the map return is already visible and tappable without scrolling on a phone');
 const visitedTile=await pos.getAttribute('data-island-visit-guest-position');
 if(!enableExercise)assert.notEqual(visitedTile,startPos);
 const visitSocketCount=await guest.page.evaluate(()=>window.localVisitTransportCount());
 await guest.click(backToMap);await walk.waitFor({state:'detached'});
 await guest.phase('viewing');await startWalk.waitFor();
 await guest.page.waitForFunction(()=>document.activeElement?.hasAttribute('data-island-visit-start-walk'));
 assert.deepEqual(await received.locator('path').evaluateAll(paths=>paths.map(p=>[p.getAttribute('d'),p.getAttribute('fill')])),confirmedShape);
 await guest.page.screenshot({path:join(output,'normal-island-visit-back-to-map-en.png'),animations:'disabled'});
 await guest.click(startWalk);await walk.waitFor();
 await guest.page.waitForFunction(()=>document.activeElement?.hasAttribute('data-island-visit-guest-controls'));
 assert.equal(await pos.getAttribute('data-island-visit-guest-position'),visitedTile,'same-visit map navigation preserves the walking position');
 await guest.page.screenshot({path:join(output,'normal-island-visit-walk-back-control-en.png'),animations:'disabled'});
 await guest.page.keyboard.press('Escape');await walk.waitFor({state:'detached'});
 await guest.phase('viewing');
 await guest.page.waitForFunction(()=>document.activeElement?.hasAttribute('data-island-visit-start-walk'));
 await status.filter({hasText:'承認待ち：0人。承認済み：2人。'}).waitFor();
 await another.phase('viewing');
 assert.equal(await guest.page.evaluate(()=>window.localVisitTransportCount()),visitSocketCount,'map/walk navigation never creates another connection');
 assert.deepEqual(await another.panel.locator('[data-island-visit-map] svg path').evaluateAll(paths=>paths.map(p=>[p.getAttribute('d'),p.getAttribute('fill')])),confirmedShape);
 await another.click(another.button('Leave visit',another.panel));await another.phase('idle');
 await status.filter({hasText:'承認待ち：0人。承認済み：1人。'}).waitFor();
 await guest.click(startWalk);await walk.waitFor();
 assert.equal(await pos.getAttribute('data-island-visit-guest-position'),visitedTile);
 // The guest's transport fails once before it can connect, then stalls without a response.
 // Same-tab recovery must not ask the host to approve the visit again.
 await guest.page.evaluate(()=>window.endLocalVisitTransport());
 await guest.phase('paused');await walk.waitFor({state:'detached'});
 await host.panel.getByText(/見学者 [0-9]+ · 一時停止/).waitFor();
 const retry=guest.button('Reconnect in this tab',guest.panel);
 await guest.page.evaluate(()=>window.failNextLocalVisitConnection('throw'));
 await guest.click(retry);
 const failed=guest.panel.getByRole('status').filter({hasText:'Could not reconnect yet'});
 await failed.waitFor();await retry.waitFor();
 assert.equal(await guest.panel.locator('[data-island-visit-map]').count(),0);
 await guest.page.evaluate(()=>window.failNextLocalVisitConnection('stall'));
 await guest.click(retry);
 await guest.panel.getByRole('status').filter({hasText:'Reconnecting. Terrain is still hidden.'}).waitFor();
 assert.equal(await retry.count(),0);
 await guest.panel.getByText(/Invitation time left/).waitFor();
 await failed.waitFor();await retry.waitFor();
 assert.equal(await guest.panel.locator('[data-island-visit-map]').count(),0);
 await guest.page.screenshot({path:join(output,'normal-island-visit-guest-retry-en.png'),animations:'disabled'});
 await guest.click(retry);await guest.phase('viewing');
 assert.equal(await walk.count(),0,'guest transport recovery must not resume walking');
 assert.deepEqual(await guest.panel.locator('[data-island-visit-map] svg path').evaluateAll(paths=>paths.map(p=>[p.getAttribute('d'),p.getAttribute('fill')])),confirmedShape);
 await guest.page.screenshot({path:join(output,'normal-island-visit-guest-recovered-en.png'),animations:'disabled'});
 await host.page.evaluate(()=>window.endLocalVisitTransport());
 await host.phase('paused');await guest.phase('paused');
 await walk.waitFor({state:'detached'});
 assert.equal(await guest.panel.locator('[data-island-visit-map]').count(),0);
 await host.click(host.button('この画面で再接続',host.panel));await host.phase('hosting');await guest.phase('viewing');
 assert.equal(await walk.count(),0,'reconnection must not reopen the walking view');
 await guest.click(guest.panel.locator('[data-island-visit-start-walk]'));await walk.waitFor();
 await host.button(/見学者 [0-9]+の許可を取り消す/,host.panel).focus();
 await host.page.keyboard.press('Enter');await guest.phase('ended');await walk.waitFor({state:'detached'});
 await status.filter({hasText:'承認待ち：0人。承認済み：0人。'}).waitFor();
 await host.page.waitForFunction(()=>document.activeElement?.matches('[data-island-visit-panel] [role=status]'));
 await host.button('招待を終了',host.panel).focus();await host.page.keyboard.press('Enter');await host.phase('idle');
 assert(await scope.evaluate(el=>document.activeElement===el),'keyboard host can choose an area directly after ending');
 assert.equal(await scope.inputValue(),'');
 assert(await checked.isDisabled()&&!(await checked.isChecked())&&await open.isDisabled());
 await guest.click(guest.button('Start over',guest.panel));await guest.phase('idle');
 await guest.page.setViewportSize({width:360,height:640});
 await guest.panel.getByLabel('Terrain to share').selectOption('near');
 await guest.panel.getByRole('checkbox').check();
 await guest.click(guest.button('Open invitation',guest.panel));await guest.phase('hosting');
 const mobileCode=await guest.panel.locator('.island-visit-code').innerText();
 await host.panel.getByLabel('招待番号',{exact:true}).fill(mobileCode);
 await host.click(host.button('見学を申し込む',host.panel));await host.phase('waiting');
 const mobileApprove=guest.button(/Approve Guest [0-9]+/,guest.panel);
 const touchBounds=await mobileApprove.boundingBox();assert(touchBounds.height>=44&&touchBounds.width>=44);
 await guest.click(mobileApprove);await host.phase('viewing');
 await guest.page.waitForFunction(()=>document.activeElement?.matches('[data-island-visit-panel] [role=status]'));
 await guest.page.screenshot({path:join(output,'normal-island-visit-host-touch-en.png'),animations:'disabled'});
 await guest.click(guest.button(/Revoke access for Guest [0-9]+/,guest.panel));await host.phase('ended');
 await guest.page.waitForFunction(()=>document.activeElement?.matches('[data-island-visit-panel] [role=status]'));
 assert.equal(await guest.panel.locator('[data-island-visit-map]').count(),0);
 await guest.click(guest.button('End invitation',guest.panel));await guest.phase('idle');
 const mobileScope=guest.panel.getByLabel('Terrain to share'),mobileConsent=guest.panel.getByRole('checkbox'),mobileOpen=guest.button('Open invitation',guest.panel);
 assert(await mobileScope.evaluate(el=>document.activeElement===el),'touch host should return to the area selector');
 assert.equal(await mobileScope.inputValue(),'');
 assert(await mobileConsent.isDisabled()&&!(await mobileConsent.isChecked())&&await mobileOpen.isDisabled());
 await guest.page.screenshot({path:join(output,'normal-island-visit-host-reinvite-en.png'),animations:'disabled'});
 // A fixed server clock simulates the expiry packet not reaching the host.
 await mobileScope.selectOption('whole');await mobileConsent.check();
 await guest.click(mobileOpen);await guest.phase('hosting');
 const expiry=await guest.page.evaluate(async()=>{
  const {VISIT_MAX_MS}=await import('/src/mini-games/gakuro-island/islandVisitWire.ts');
  return VISIT_MAX_MS;
 });
 await guest.page.clock.setFixedTime(serverClock()+expiry);
 await guest.phase('expired');
 assert.equal(await guest.panel.locator('.island-visit-code').count(),0);
 assert.equal(await guest.button('Reconnect in this tab',guest.panel).count(),0);
 await guest.page.screenshot({path:join(output,'normal-island-visit-host-expired-en.png'),animations:'disabled'});
 await guest.click(guest.button('Start over',guest.panel));await guest.phase('idle');
 assert(await mobileScope.evaluate(el=>document.activeElement===el),'expired host returns to the terrain selector');
 assert.equal(await mobileScope.inputValue(),'');
 assert(await mobileConsent.isDisabled()&&!(await mobileConsent.isChecked())&&await mobileOpen.isDisabled());
 await guest.page.screenshot({path:join(output,'normal-island-visit-host-expired-restart-en.png'),animations:'disabled'});
 await guest.click(guest.button('Back to bulletin board',guest.panel));
 await guest.panel.waitFor({state:'detached'});
 await guest.page.waitForFunction(()=>document.activeElement?.hasAttribute('data-island-visit-entry'));
 for(const {page,before,errors} of [host,guest,another]){
  const local=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state;return {inventory:s.inventory,coins:s.coins,position:s.position};});
  assert.deepEqual(local,before);assert.deepEqual(errors,[]);
 }
 console.log(compactExercise?'PASS cooperative 568×320 and 320×568: no-scroll landmark touch targets, keyboard, visible completion, and terrain-only fallback with unchanged saves':enableExercise?'PASS actual noticeboard cooperative walk, host start, separate guest opt-in, all checkpoints completed by two visitors, terrain-only fallback and unchanged saves':
  'PASS ordinary noticeboard, opt-in only, actual 2-context consent, mobile terrain-only view, transport pause/resume/revoke, focus and private saves unchanged.');
}finally{
 for(const c of contexts)await c.close();
 await browser?.close();await vite?.close();await visit.close();
}
