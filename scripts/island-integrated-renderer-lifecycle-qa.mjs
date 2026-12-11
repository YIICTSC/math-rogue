import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
const captureShots=Boolean(process.env.QA_OUTPUT)&&process.env.ISLAND_MAIL_SCREENSHOTS!=='0';
let vite,browser;
const errors=[],contextWarnings=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const low=process.env.ISLAND_LOW_QUALITY==='1';
 const page=await browser.newPage({viewport:low||!process.env.QA_OUTPUT||process.env.ISLAND_MAIL_COMPACT==='1'?{width:420,height:860}:{width:1280,height:810},hasTouch:true,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 await page.addInitScript(()=>{
  const refs=[],seen=new WeakMap(),nativeRecords=new Map();let losses=0;
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind,...args){
   const value=original.call(this,kind,...args);
   if(value&&typeof kind==='string'&&/^webgl/.test(kind)&&!seen.has(this)){
    refs.push(new WeakRef(this));const id=refs.length;seen.set(this,{id,value});
    this.addEventListener('webglcontextlost',()=>{losses++;});
    const counts={};nativeRecords.set(id,counts);
    for(const kind of ['Texture','Buffer','Framebuffer','Renderbuffer','Program','VertexArray']){
     const create=value['create'+kind]?.bind(value),remove=value['delete'+kind]?.bind(value);
     if(!create||!remove)continue;
     const known=new WeakSet(),counter=counts[kind]={created:0,deleted:0,live:0};
     value['create'+kind]=(...a)=>{const obj=create(...a);if(obj){known.add(obj);counter.created++;counter.live++;}return obj;};
     value['delete'+kind]=obj=>{const out=remove(obj);if(obj&&known.delete(obj)){counter.deleted++;counter.live--;}return out;};
    }
   }
   return value;
  };
  window.__islandNativeResources=id=>nativeRecords.get(id);
  window.__islandLoseParked=id=>{const c=refs[id-1]?.deref();if(!c||c.isConnected)throw Error('Expected a parked canvas');c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));};
  window.__islandCleanupFrame=canvas=>{
   const row=seen.get(canvas),gl=row?.value;
   return row?{id:row.id,w:canvas.width,h:canvas.height,clientW:canvas.clientWidth,clientH:canvas.clientHeight,
    viewport:Array.from(gl.getParameter(gl.VIEWPORT)),anti:gl.getContextAttributes()?.antialias,draws:Number(canvas.parentElement.dataset.islandDrawCalls)}:null;
  };
  window.__islandCleanupStats=()=>{
   const alive=refs.flatMap(ref=>{const c=ref.deref();return c?[c]:[];});
   return {allocated:refs.length,alive:alive.length,attached:alive.filter(c=>c.isConnected).length,losses};
  };
 });
 page.on('console',m=>{if(/too many active WebGL contexts|oldest context will be lost/i.test(m.text()))contextWarnings.push(m.text());});
 await page.addInitScript(low=>localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal'),low);
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 const snap=async name=>{
  if(!captureShots)return;
  // A software-WebGL readback can stall without breaking the game interaction.
  try{await page.screenshot({path:join(output,name),timeout:9000});}
  catch(error){console.warn('Optional screenshot '+name+': '+error.message.split('\n')[0]);}
 };
 // Monday morning in Japan. A real Friday visitor is exercised on day +4.
 const firstMonday=Date.parse('2026-12-07T11:00:00+09:00');
 await page.clock.setFixedTime(firstMonday);
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 
 const chooseIsland=async()=>{
   await card.click();
   await page.locator('[data-island-problem-entry]').getByRole('heading',{name:'モード選択'}).waitFor();
   const entry=page.locator('[data-island-problem-entry]');
   await snap('island-problem-choice.png');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card.waitFor();await chooseIsland();
 await button('はじめから').click();
 await page.getByLabel('島の名前').fill('ゆうびん島');
 await page.getByLabel('主人公を選ぶ').selectOption('magic-minato');
 await button('島へ出発').click();
 const field=page.locator('[data-island-phase=field]'),entry=page.locator('[data-island-mailbox-entry]');
 await field.waitFor();
 const actors=page.locator('[data-island-renderer=webgl] [data-island-resident-actor]');
 const names=()=>actors.evaluateAll(list=>list.map(element=>element.dataset.islandResidentActor).sort());
 const starters=['komugi','yuzuha','mameta','shion','shizuku','natsume'];
 const played=day=>page.locator('[data-island-phase=field][data-island-played-days="'+day+'"]').waitFor();
 const date=offset=>page.clock.setFixedTime(firstMonday+offset*86400000);
 await actors.first().waitFor({state:'attached'});
 assert.deepEqual(await names(),[...starters].sort());
 await snap('01-starter-island.png');
 const visit=async day=>{if(low)await page.touchscreen.tap(94,442);else await page.keyboard.press('ArrowLeft');await played(day);};
 // Start with real field input, then skip ten calendar days without playing.
 await visit(1);
 // Friday's wayfarer is present in the scene but never enters the permanent roster.
 await date(4);
 const wayfarer=actors.and(page.locator('[data-island-resident-actor=festival-wayfarer]'));
 await wayfarer.waitFor({state:'attached'});
 assert.deepEqual(await names(),[...starters,'festival-wayfarer'].sort());
 const residentIds=()=>page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
  if(!state)throw Error('Missing valid island save');
  return e.getResidents(state).map(resident=>resident.id).sort();
 });
 assert.deepEqual(await residentIds(),[...starters].sort());
 assert.equal(await field.getAttribute('data-island-played-days'),'1');
 await date(10);
 await wayfarer.waitFor({state:'detached'});
 await page.waitForTimeout(1250);
 assert.equal(await field.getAttribute('data-island-played-days'),'1');
 assert.deepEqual(await names(),[...starters].sort());
 await visit(2);
 await page.locator('[data-island-resident-arrival]').getByText(/こかげ.*あずき/).waitFor();
 await page.waitForFunction(()=>document.querySelectorAll('[data-island-renderer=webgl] [data-island-resident-actor]').length===8);
 assert.deepEqual(await names(),[...starters,'kokage','azuki'].sort());
 await snap('02-neighbours-arrived.png');
 await date(5);
 if(low)await page.touchscreen.tap(94,442);else await page.keyboard.press('ArrowLeft');
 assert.equal(await field.getAttribute('data-island-played-days'),'2');
 for(let day=3;day<=37;day++){await date(day+8);await page.keyboard.press('KeyR');await played(day);}
 const lastOffset=45;
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem("gakuro-island-save-v1")||"null")?.state?.residentProgression?.playedDays===37);
 const residentKinds={akane:'cat',rakka:'elephant',kirari:'penguin',kohaku:'goat',tsubame:'parrot',sumire:'mole'};
 if(process.env.QA_OUTPUT){
  for(const [id,kind] of Object.entries(residentKinds))
   await page.locator('[data-island-renderer=webgl] [data-island-resident-actor="'+id+'"][data-island-resident-kind="'+kind+'"]').waitFor({state:'attached'});
  await snap('actual-island-field.png');
 }
 const energy=()=>field.getAttribute('data-island-energy').then(Number);
 const path=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),m=await import('/src/mini-games/gakuro-island/residentMail.ts');
  const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY)),world=e.getIsland(state.seed);
  const [x,z]=document.querySelector('[data-island-position]').dataset.islandPosition.split(',').map(Number);
  const todo=[[{x,z},[]]],seen=new Set([x+','+z]);
  for(const [p,keys] of todo){
   if(m.mailboxAvailable({...state,position:p}))return keys;
   for(const [dx,dz,k] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
    const q={x:p.x+dx,z:p.z+dz},id=q.x+','+q.z;if(!seen.has(id)&&e.canWalk(world,q)){seen.add(id);todo.push([q,[...keys,k]]);}
   }
  }
 });assert(path);for(const key of path)await page.keyboard.press(key);
 await entry.tap();
 const mailbox=page.getByRole('dialog',{name:'郵便ポスト'});
 const previousResidentIds=['komugi','yuzuha','mameta','shion','shizuku','natsume','kokage','azuki'];
 const expectedRecipients=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
  if(!state)throw new Error('Mailbox test has no valid Island save');
  return e.getResidents(state).map(resident=>resident.id).sort();
 });
 assert(previousResidentIds.every(id=>expectedRecipients.includes(id)),'All original residents stay in the island roster');
 for(const id of Object.keys(residentKinds))assert(expectedRecipients.includes(id));
 const recipients=await mailbox.locator('[data-mail-resident]').evaluateAll(elements=>elements.map(el=>el.dataset.mailResident).sort());
 assert.deepEqual(recipients,expectedRecipients,'Every island resident appears exactly once in the mailbox');
 assert.equal(await mailbox.locator('[data-mail-template]').count(),3);
 await snap('actual-island-postbox.png');
 const exitIsland=async()=>{
  await button('閉じる').tap();
  await mailbox.waitFor({state:'detached'});
  await button('島のタイトルへ').tap();
  await page.getByRole('button',{name:/つづきから/}).waitFor();
 };
 const recipient=low?'akane':'komugi';
 const selectRecipient=()=>mailbox.locator('[data-mail-resident='+recipient+']').tap();
 await selectRecipient();await mailbox.locator('[data-mail-template=islandNews]').tap();
 const sent=await energy();
 await mailbox.locator('[data-mail-send]').tap();
 await mailbox.locator('[data-mail-status=pending]').waitFor();
 assert.equal(await energy(),sent-1);
 assert.equal(await mailbox.locator('[data-mail-send]').isDisabled(),true);
 assert.equal(await mailbox.locator('[data-mail-open]').count(),0);
 await exitIsland();console.log('PASS real title exit after pending mail');
 const nativeOnly=process.env.ISLAND_MAIL_NATIVE_ONLY==='1';
 if(!nativeOnly){
 await date(lastOffset+1);
 await page.reload({waitUntil:'commit'});await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();
 await entry.tap();await selectRecipient();
 await mailbox.locator('[data-mail-status=unread]').waitFor();
 assert.equal(await mailbox.locator('[data-mail-send]').isEnabled(),true);
 await mailbox.locator('[data-mail-open]').tap();
 await mailbox.locator('[data-mail-status=read] [data-mail-reply]').waitFor();
 assert.equal(await energy(),sent-1);
 await snap('postal-reply-phone.png');
 await exitIsland();console.log('PASS real title exit after reading reply');
 await page.reload({waitUntil:'commit'});await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();
 await entry.tap();await selectRecipient();await mailbox.locator('[data-mail-status=read]').waitFor();
 assert.equal(await mailbox.locator('[data-mail-status=unread]').count(),0);
 }
 assert.deepEqual(errors,[]);
 if(process.env.ISLAND_MAIL_REMOUNT_PROOF==='1'){
  // No document reload in this loop: an unbounded context leak cannot be
  // hidden by opening a different process or clearing the browser profile.
  if(!nativeOnly)await exitIsland();
  const stats=()=>page.evaluate(()=>window.__islandCleanupStats());
  const resume=page.getByRole('button',{name:/つづきから/});
  const rendered=page.locator('[data-island-scene][data-island-renderer=webgl]');
  const exit=button('島のタイトルへ');
  const summary=async()=>page.locator('[data-island-scene][data-island-renderer=webgl] canvas').evaluate(el=>window.__islandCleanupFrame(el));
  const enter=async()=>{
   await resume.tap();await rendered.waitFor();await actors.first().waitFor({state:'attached'});
   await rendered.locator('[data-island-draw-calls][data-island-hero-ready=magic-minato]').waitFor({state:'attached'});
   assert.equal((await stats()).attached,1);
   const measured=await summary();assert(measured?.draws>0);
   assert(measured.clientW>100&&measured.clientH>100&&measured.w>100&&measured.h>100);
   assert.deepEqual(measured.viewport,[0,0,measured.w,measured.h]);
   return measured;
  };
  const leave=async()=>{
   await exit.tap();await resume.waitFor();await rendered.waitFor({state:'detached'});
   assert.equal((await stats()).attached,0);
  };
  let normal;const nativeSamples=[];
  for(let i=0;i<18;i++){
   if(i===8)await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
   if(i===9)await page.setViewportSize({width:568,height:320});
   const here=await enter();normal??=here;
   assert.equal(here.id,normal.id,'Same-quality re-entry must use the same context');
   assert.equal(here.anti,true);
   if(i===9)assert.notDeepEqual([here.w,here.h],[normal.w,normal.h],'Reattached canvas resizes for the new orientation');
   assert.equal((await stats()).allocated,1);
   await leave();
   const native=await page.evaluate(id=>window.__islandNativeResources(id),here.id);
   assert(native.Texture?.created>=4,'Actual GL texture calls are instrumented');
   nativeSamples.push(native);
  }
  console.log('NATIVE_GL_IDLE '+JSON.stringify(nativeSamples));
  const warmed=nativeSamples[3],final=nativeSamples.at(-1);
  for(const [resource,{live}] of Object.entries(final)){
   assert(live<=warmed[resource].live+1,`${resource} allocations grew: ${warmed[resource].live} → ${live}`);
  }
  await page.setViewportSize({width:420,height:860});
  const quality=async enabled=>{
   await button('設定').tap();
   const check=page.getByLabel('軽い画質にする',{exact:true});
   await check.setChecked(enabled);
   await button('閉じる').tap();
  };
  console.log('PASS eighteen normal field exits; last stats '+JSON.stringify(await stats()));
  await quality(true);const lowRender=await enter();
  assert.notEqual(lowRender.id,normal.id);assert.equal(lowRender.anti,false);
  assert.equal((await stats()).allocated,2);await leave();
  await quality(false);const again=await enter();
  assert.equal(again.id,normal.id);assert.equal(again.anti,true);
  assert.deepEqual([again.w,again.h],[normal.w,normal.h]);assert.equal((await stats()).allocated,2);
  const beforeLoss=await stats();assert.equal(beforeLoss.losses,0);assert.deepEqual(contextWarnings,[]);
  // Browser test-only event simulation exercises field recovery without invoking
  // Chromium's synchronous native WEBGL_lose_context path in the test itself.
  await rendered.locator('canvas').evaluate(c=>c.dispatchEvent(new Event('webglcontextlost',{cancelable:true})));
  await page.locator('[data-island-scene][data-island-renderer="2d"]').waitFor();
  assert.equal((await stats()).losses,1);await leave();
  const replacement=await enter();
  assert.notEqual(replacement.id,normal.id,'A canvas with a loss event is never returned by the lease');
  assert.equal((await stats()).allocated,3);
  await leave();
  await page.evaluate(id=>window.__islandLoseParked(id),replacement.id);
  const afterIdleLoss=await enter();assert.notEqual(afterIdleLoss.id,replacement.id);assert.equal((await stats()).allocated,4);
  await leave();assert.deepEqual(contextWarnings,[]);
  console.log('PASS 18 normal re-entries, bounded separate quality canvases, frame dimensions and simulated loss recovery '+JSON.stringify({normal,lowRender,again,replacement,beforeLoss,final:await stats()}));
 }
 assert.deepEqual(errors,[]);
 if(!nativeOnly)console.log('PASS real Island progression: six starters, trusted active days, ignored ten idle days and clock rollback, two arrivals, complete permanent roster in mailbox, Friday guest remains temporary, and reply/save/reload');
 console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
