import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'lodge-lobby-'));
await mkdir(output,{recursive:true});
const key='gakuro-island-save-v1',hero='magic-minato';
let server,browser,page;
const language=process.env.LODGE_LOBBY_CASE||'ja';
const touch=language!=='ja',flat=process.env.CIVIC_FALLBACK==='1';
const viewport=language==='ja'?{width:1200,height:760}:language==='en'?{width:390,height:844}:{width:844,height:390};
const labels=language==='ja'?['計算',/1(?:けた|ケタ)のたし算/,/この条件で開始/,/つづきから/]:
 language==='en'?['Math',/Math G1: Addition and Subtraction/,/Start with These Settings/,/Continue/]:
 ['けいさん',/1(?:けた|ケタ)の *たし(?:算|ざん)/,/この\s*じょうけんで\s*(?:はじめる|かいし)/,/つづきから/];
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-lodge-lobby-test',configureServer(s){s.middlewares.use('/island-test',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const context=await browser.newContext({hasTouch:touch,viewport,timezoneId:'Asia/Tokyo',locale:language==='en'?'en-US':'ja-JP'});
 await disableCivicWebgl(context);
 page=await context.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message);});
 await routeCivicHero(page,hero);
 const cdp=touch?await context.newCDPSession(page):null;
 const act=loc=>touch?loc.tap():loc.click();
 page.setDefaultTimeout(45000);
 const now=new Date('2026-11-23T04:00:00Z').valueOf();
 await page.clock.setFixedTime(now);
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/island-test?lang='+language;
 await page.goto(url,{waitUntil:'domcontentloaded'});
 const seed=await page.evaluate(async({key,now,hero,flat})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const p=await import('/src/mini-games/gakuro-island/islandLodgePlacement.ts');
  const c=await import('/src/mini-games/gakuro-island/islandLodgeConstruction.ts');
  const state=e.createIsland({mode:'real',seed:'ribbon-river',name:'潮風島',playerName:'旅人',avatar:hero},now);
  const place=p.planIslandLodgePlacement(state);
  if(place.code!=='placeable')throw Error(place.code);
  const {origin,front}=place.plan;
  const built=c.prepareIslandLodgeConstruction({...state,lodgeBookmark:origin},{owner:state,expectedOrigin:origin});
  if(built.code!=='ready')throw Error(built.code);
  const old={...built.state,position:front,coins:80,energy:14};
  localStorage.setItem(key,e.writeIslandSave(old));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2',flat?'low':'normal');
  return old;
 },{key,now,hero,flat});
 const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
 const initial=await saved();
 const enter=async()=>{
  await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const picker=page.locator('[data-island-problem-entry]');
  await picker.waitFor({timeout:13000});
  await act(picker.getByRole('button',{name:labels[0],exact:true}));
  await act(picker.getByRole('button',{name:labels[1]}).first());
  await act(picker.getByRole('button',{name:labels[2]}));
  await act(page.getByRole('button',{name:labels[3]}));
 };
 const outer=page.locator('[data-island-lodge-entrance]');
 const desk=page.locator('[data-island-lodge=reception]');
 const lobby=desk.locator('[data-island-walking-foyer=lodge]');
 const stage=lobby.locator('[data-island-lodge-scene=reception]');
 const field=page.locator('[data-island-phase=field]');
 const coords=()=>lobby.getAttribute('data-foyer-pose').then(s=>s.split(',').map(Number));
 const waitZ=(limit,cmp)=>page.waitForFunction(({limit,cmp})=>{
  const z=+(document.querySelector('[data-island-walking-foyer=lodge]')?.dataset.foyerPose.split(',')[1]??'NaN');
  return cmp==='below'?z<limit:z>limit;
 },{limit,cmp});
 const moveTouch=async dy=>{
  const stick=lobby.locator('[data-island-stick]');
  const box=await stick.boundingBox();assert(box);
  const x=box.x+box.width*.47,y=box.y+box.height*.50;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:17}]});
  assert.equal(await stick.getAttribute('data-active'),'true','The lower-left floating pad is hit');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+dy,id:17}]});
 };
 const release=async()=>{if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
 await enter();await act(outer);
 await stage.waitFor();
 if(flat)await stage.locator('[data-lodge-floor-plan]').waitFor();
 else{
  await lobby.locator('[data-island-lodge-model=ready][data-lodge-hero-style=model]').waitFor();
  await stage.locator('canvas').waitFor();
  await lobby.locator('[data-island-lodge-guestbook-model=ready][data-island-lodge-postcard-model=ready]').waitFor();
 }
 assert.deepEqual(await coords(),[3,5]);
 // Observe every committed pose from the actual held input, not a guessed
 // time window in which SwiftShader may have delivered only one or two frames.
 await lobby.evaluate(el=>{
  const poses=[el.dataset.foyerPose];
  const observer=new MutationObserver(records=>{
   for(const record of records)if(record.oldValue!==null)poses.push(record.oldValue);
   poses.push(el.dataset.foyerPose);
  });
  observer.observe(el,{attributes:true,attributeFilter:['data-foyer-pose'],attributeOldValue:true});
  window.__lodgeCounterTrial={poses,observer,previous:null,same:0};
 });
 if(touch)await moveTouch(-28);else await page.keyboard.down('KeyW');
 await waitZ(1.83,'below');
 // Twelve physical browser animation frames with the input still held. A
 // delayed final approach frame resets the run; it is not clipping.
 await page.waitForFunction(()=>{
  const q=window.__lodgeCounterTrial;
  const value=document.querySelector('[data-island-walking-foyer=lodge]')?.dataset.foyerPose;
  if(!q||!value)return false;
  q.same=q.previous===value?q.same+1:0;q.previous=value;
  return q.same>=12;
 },null,{polling:'raf'});
 if(touch)await release();else await page.keyboard.up('KeyW');
 const afterWalk=await coords();assert.equal(afterWalk[0],3);
 const trace=await lobby.evaluate(el=>{
  const q=window.__lodgeCounterTrial;q.observer.disconnect();
  delete window.__lodgeCounterTrial;
  return [...q.poses,el.dataset.foyerPose].map(p=>p.split(',').map(Number));
 });
 assert(trace.some(([,z])=>z>3&&z<4.9)&&trace.every(([x,z])=>x===3&&z>=1.709&&z<=5),
  'Each committed position traverses the aisle without entering the counter radius');
 assert(afterWalk[1]>=1.709&&afterWalk[1]<1.83,'Held movement stops at the solid counter');
 if(!flat){
  await page.waitForFunction(z=>{
   const pose=document.querySelector('[data-lodge-hero-pose]')?.dataset.lodgeHeroPose.split(',').map(Number);
   return pose&&Math.abs(pose[1]-(z-1)*.72)<.004;
  },afterWalk[1]);
  const glPose=(await stage.getAttribute('data-lodge-hero-pose')).split(',').map(Number);
  assert(Math.abs(glPose[0])<.002&&Math.abs(glPose[1]-(afterWalk[1]-1)*.72)<.004,'The selected 3D model follows the same walkable coordinate');
 }
 const current=await saved();assert.deepEqual(current.position,seed.position);
 for(const k of ['coins','energy','inventory','lodgeConstruction','lodgeStay','lodgeSouvenir'])assert.deepEqual(current[k],initial[k]);
 if(process.env.LODGE_SEASON_PROOF==='1'){
  const seasonal=desk.locator('[data-lodge-season=autumn]'),present=flat?stage.locator('[data-lodge-staff-map]'):stage.and(page.locator('[data-lodge-staff-visual=present]'));
  await present.waitFor();await act(seasonal.locator('summary'));
  const decorated=id=>flat?stage.locator('[data-lodge-decor-map=autumn-'+id+']'):stage.and(page.locator('[data-lodge-decor-visual=autumn-'+id+']'));
  await act(seasonal.locator('[data-lodge-scene-option="0"]'));await decorated(0).waitFor();
  await act(seasonal.locator('[data-lodge-scene-option="2"]'));await decorated(2).waitFor();
  const after=await saved();
  for(const field of ['position','coins','energy','inventory','lodgeStay','lodgeSouvenir','lodgeConstruction','lodgeStayHistory'])assert.deepEqual(after[field],current[field],field);
  await civicScreenshot(context,page,output,'seasonal-lodge-'+language);
  const audio=seasonal.locator('[data-lodge-season-music]');
  await act(audio);assert.equal(await audio.getAttribute('aria-pressed'),'true');
  await act(audio);assert.equal(await audio.getAttribute('aria-pressed'),'false');
  await page.clock.setFixedTime(now+8*3_600_000);
  await seasonal.waitFor({state:'detached'});await present.waitFor({state:'detached'});
  await desk.locator('[data-lodge-concierge=away]').waitFor();
  assert(await desk.locator('[data-island-lodge-room]').isEnabled());
  await page.clock.setFixedTime(now);
  await present.waitFor();await seasonal.waitFor();
  assert.equal(await seasonal.locator('[data-lodge-display-result]').count(),0);
  console.log('PASS lobby staff, seasonal wall display, music controls and night room access',language);
 }
 await civicScreenshot(context,page,output,'walkable-lodge-'+language);
 await act(page.locator('[data-island-interior=lodge] [data-island-facility-note-open]'));
 const notes=page.locator('[data-island-facility-notebook][open]');
 await notes.locator('.island-notebook-entries p').waitFor();
 await page.keyboard.down('KeyS');await page.waitForTimeout(205);await page.keyboard.up('KeyS');
 assert.deepEqual(await coords(),afterWalk,'Opening the facility notebook pauses the same lobby');
 await act(notes.locator('.island-notebook-heading button'));
 await notes.waitFor({state:'hidden'});
 await act(desk.locator('[data-island-lodge-bell]'));await desk.locator('[data-island-lodge-guest=greeted]').waitFor();
 await act(desk.locator('[data-island-lodge-room]'));
 const room=page.locator('[data-island-lodge=room]');await room.waitFor();
 assert.equal(await lobby.count(),0,'Do not render two live lobbies while previewing a room');
 await act(room.locator('[data-island-lodge-back]'));
 await lobby.waitFor();assert.deepEqual(await coords(),afterWalk,'Preview return keeps the real lobby position');
 await act(desk.locator('[data-island-lodge-stay-choice=woodland]'));
 await act(desk.locator('[data-island-lodge-stay-request]'));
 await act(desk.locator('[data-island-lodge-stay-confirm]'));
 await desk.locator('[data-island-lodge-stayed=woodland]').waitFor();
 const visit=await saved();assert.equal(visit.lodgeStay.theme,'woodland');
 await act(desk.locator('[data-island-lodge-souvenir-claim]'));
 await desk.locator('[data-island-lodge-souvenir=owned]').waitFor();
 // Ensure the fixed touch area is actually visible after accessing the lower controls.
 await desk.locator('[data-island-lodge-room]').scrollIntoViewIfNeeded();
 if(touch)await moveTouch(28);else await page.keyboard.down('KeyS');
 await outer.waitFor();
 if(touch)await release();else await page.keyboard.up('KeyS');
 assert.equal(await field.getAttribute('data-island-position'),seed.position.x+','+seed.position.z);
 assert.deepEqual((await saved()).position,seed.position,'Indoor position never overwrites the island tile');
 await page.reload({waitUntil:'domcontentloaded'});await enter();await act(outer);
 await desk.locator('[data-island-lodge-stayed=woodland]').waitFor();
 await desk.locator('[data-island-lodge-souvenir=owned]').waitFor();
 assert.deepEqual(await coords(),[3,5],'Reentering by the door begins at the real entrance');
 await act(desk.locator('[data-island-lodge-guestbook] summary'));
 await desk.locator('[data-island-lodge-guestbook-row="1"]').waitFor();
 assert.deepEqual(errors,[]);
 await context.close();
 console.log('PASS',language,viewport.width,viewport.height,flat?'2D':'selected 3D GLB','real entrance, walk/collision, notebook freeze, room preview position, stay, souvenir, threshold exit, same old save and guestbook after restart');
}catch(e){
 if(page){
  console.error('Lodge failure',language,await page.locator('body').innerText({timeout:2500}).then(s=>s.slice(0,1000),()=> 'page not responding'));
  await page.screenshot({path:join(output,'diagnostic-'+language+'.png'),timeout:3500}).catch(()=>{});
 }
 throw e;
}finally{await browser?.close();await server?.close();}
