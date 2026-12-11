import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const execute=promisify(execFile);
const method=process.env.ISLAND_MAIL_NAV_METHOD??'protocol';
const headed=method==='shortcut';
const navEvents=[];let navAttempt=0;

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
const captureShots=Boolean(process.env.QA_OUTPUT)&&process.env.ISLAND_MAIL_SCREENSHOTS!=='0';
let vite,browser;
const errors=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Cache-Control','no-store');
   const serverEvent={stage:navAttempt,type:'server-GET',method:req.method,href:req.originalUrl??req.url};
   navEvents.push(serverEvent);res.once('finish',()=>navEvents.push({...serverEvent,type:'server-sent',status:res.statusCode}));
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><title>Island Navigation QA</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:!headed,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const low=process.env.ISLAND_LOW_QUALITY==='1';
 let page=await browser.newPage({viewport:low||!process.env.QA_OUTPUT||process.env.ISLAND_MAIL_COMPACT==='1'?{width:420,height:860}:{width:1280,height:810},hasTouch:true,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 await page.addInitScript(low=>localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal'),low);
 const observeNavigation=browserPage=>{
  browserPage.on('pageerror',e=>{errors.push(e.message);console.log('MAIL_PAGEERROR '+e.message);});
  browserPage.on('request',r=>{if(r.isNavigationRequest()&&r.url().includes('/island-test'))navEvents.push({stage:navAttempt,type:'browser-request',href:r.url()});});
  browserPage.on('response',r=>{if(r.request().isNavigationRequest()&&r.url().includes('/island-test'))navEvents.push({stage:navAttempt,type:'browser-response',href:r.url(),status:r.status()});});
  browserPage.on('framenavigated',f=>{if(f===browserPage.mainFrame()&&f.url().includes('/island-test'))navEvents.push({stage:navAttempt,type:'browser-commit',href:f.url()});});
 };
 observeNavigation(page);
 page.on('console',m=>{if(/^(MAIL_REPLAY |MAIL_WEBGL_|MAIL_SCENE_)|WebGLRenderer|context (lost|restored)|too many active WebGL/i.test(m.text())||m.type()==='error')console.log(m.type(),m.text());});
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
 await page.addInitScript(()=>{
  let frames=0,firstOutcome=false,lastTarget=null;
  const stats={draws:0,frames:0};
  const ids=new WeakMap(),tracked=new WeakSet();let cursor=0;
  const id=c=>c?(ids.has(c)?ids.get(c):(ids.set(c,++cursor),cursor)):null;
  const context=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(name,...args){
   if((name==='webgl'||name==='webgl2'||name==='experimental-webgl')&&!tracked.has(this)){
    tracked.add(this);const canvas=this;
    for(const type of ['webglcontextlost','webglcontextrestored','webglcontextcreationerror'])
     canvas.addEventListener(type,e=>console.log('MAIL_WEBGL_'+type+' '+JSON.stringify({canvas:id(canvas),attached:canvas.isConnected,status:e.statusMessage,live:window.islandMailSamples?.()})));
   }
   return context.call(this,name,...args);
  };
  const ctxs=[window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype].filter(Boolean);
  for(const gl of ctxs)for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
   if(!Object.hasOwn(gl,name)||typeof gl[name]!=='function')continue;
   const original=gl[name];
   gl[name]=function(...args){
    if(this.canvas?.classList?.contains('gi-scene-canvas'))stats.draws++;
    return original.apply(this,args);
   };
  }
  window.islandMailSamples=()=>({...stats,time:Math.round(performance.timeOrigin+performance.now()),
    mode:document.querySelector('[data-island-frame-mode]')?.dataset.islandFrameMode??null,
    canvasId:id(document.querySelector('canvas.gi-scene-canvas')),
    reportedRenderer:document.querySelector('[data-island-scene]')?.dataset.islandRenderer??null,
    backing:document.querySelector('canvas.gi-scene-canvas')?[document.querySelector('canvas.gi-scene-canvas').width,document.querySelector('canvas.gi-scene-canvas').height]:null,
    dpr:devicePixelRatio,hero:document.querySelector('[data-island-hero-ready]')?.dataset.islandHeroReady??null,
    dialog:document.querySelector('[role=dialog][aria-label="郵便ポスト"]')!==null});
  let prior='';
  new MutationObserver(()=>{
   const state=window.islandMailSamples();
   const key=JSON.stringify([state.canvasId,state.reportedRenderer,state.mode,state.hero,state.dialog]);
   if(key!==prior){prior=key;console.log('MAIL_SCENE_CHANGE '+JSON.stringify(state));}
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-island-renderer','data-island-frame-mode','data-island-hero-ready']});
  const trace=label=>console.log('MAIL_REPLAY '+label+' '+JSON.stringify(window.islandMailSamples()));
  const frame=()=>{frames++;stats.frames=frames;requestAnimationFrame(frame);};requestAnimationFrame(frame);
  setInterval(()=>trace('heartbeat visibility='+document.visibilityState),5000);
  for(const event of ['pointerdown','pointerup','click'])document.addEventListener(event,e=>{
   const target=e.target.closest?.('[data-mail-open],[data-mail-send],[data-island-mailbox-entry],[aria-label="島のタイトルへ"],[aria-label="閉じる"]');
   if(!target)return;
   lastTarget=target.matches('[data-mail-open]')?'letter':target.matches('[aria-label="島のタイトルへ"]')?'title':
    target.matches('[data-mail-send]')?'send':target.matches('[data-island-mailbox-entry]')?'postbox':'close';
   if(event==='pointerdown')firstOutcome=false;
   trace(lastTarget+' '+event+' trusted='+e.isTrusted);
   if(event==='click')requestAnimationFrame(()=>trace(lastTarget+' first next-rAF'));
  },true);
  new MutationObserver(()=>{
   if(lastTarget==='letter'&&!firstOutcome&&document.querySelector('[data-mail-status=read] [data-mail-reply]')){
    firstOutcome=true;trace('letter read and content committed');
   }
   if(lastTarget==='title'&&!firstOutcome&&Array.from(document.querySelectorAll('button')).some(b=>/つづきから/.test(b.textContent||''))){
    firstOutcome=true;trace('title resume UI committed');
   }
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-mail-status']});
  const seen=new WeakSet();
  for(const proto of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype].filter(Boolean)){
   if(!Object.hasOwn(proto,'getExtension'))continue;
   const original=proto.getExtension;
   proto.getExtension=function(name){
    const result=original.call(this,name);
    if(name==='WEBGL_lose_context'&&result&&!seen.has(result)){
     seen.add(result);const lose=result.loseContext;
     result.loseContext=function(...a){trace('loseContext:start');try{return lose.apply(this,a);}finally{trace('loseContext:end');}};
    }
    return result;
   };
  }
  addEventListener('pagehide',event=>trace('pagehide persisted='+event.persisted));
 });
 await page.goto(url);
 const reopen=async offset=>{
  navAttempt++;
  try{
   if(method==='tab'){
    const earlier=page, p=await earlier.context().newPage();observeNavigation(p);p.setDefaultTimeout(40000);
    await p.clock.setFixedTime(firstMonday+offset*86400000);
    await p.goto(url,{waitUntil:'commit'});page=p;
    // Keep the old title document open; this is a diagnostic, not a claimed same-tab reload.
   }else if(method==='shortcut'){
    const wins=await execute('xdotool',['search','--onlyvisible','--name','Island Navigation QA'],{timeout:8000});
    const id=wins.stdout.trim().split('\n').at(-1);assert(id);
    await execute('xdotool',['windowfocus','--sync',id],{timeout:8000});
    const nav=page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame()&&f.url().includes('/island-test'),timeout:40000});
    await Promise.all([nav,execute('xdotool',['key','--clearmodifiers','ctrl+r'],{timeout:8000})]);
   }else await page.reload({waitUntil:'commit'});
  }finally{console.log('NAV_DIAGNOSTIC '+JSON.stringify({method,stage:navAttempt,events:navEvents.filter(e=>e.stage===navAttempt)}));}
 };

 const mark=async stage=>{
  const data=await page.evaluate(()=>window.islandMailSamples());
  console.log('MAIL_SAMPLE '+JSON.stringify({stage,variant:process.env.ISLAND_MAIL_TEST_VARIANT,...data}));
  return data;
 };
 const timed=async(label,action)=>{
  const t=Date.now();
  console.log('MAIL_CLOCK '+JSON.stringify({stage:label,event:'request',epochMs:t}));
  try{await action();}finally{console.log('MAIL_CLOCK '+JSON.stringify({stage:label,event:'finished',wallMs:Date.now()-t}));}
 };
 const samples=[];
 const measureOpen=async phase=>{
  const a=await mark(phase+' mail warm');
  await page.waitForTimeout(1800);
  const b=await mark(phase+' mail stable');
  assert(a.dialog&&b.dialog);
  samples.push({phase,drawDelta:b.draws-a.draws,frames:b.frames-a.frames,mode:b.mode,hero:b.hero,
   renderer:b.reportedRenderer,canvasId:b.canvasId});
  console.log('MAIL_DRAW_WINDOW '+JSON.stringify(samples.at(-1)));
 };
 const expectAvatar=()=>page.locator('[data-island-renderer=webgl] [data-island-hero-ready=magic-minato]').waitFor({state:'attached'});
 const card=()=>page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 
 const chooseIsland=async()=>{
   await card().click();
   await page.locator('[data-island-problem-entry]').getByRole('heading',{name:'モード選択'}).waitFor();
   const entry=page.locator('[data-island-problem-entry]');
   await snap('island-problem-choice.png');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card().waitFor();await chooseIsland();
 await button('はじめから').click();
 await page.getByLabel('島の名前').fill('ゆうびん島');await page.getByLabel('主人公を選ぶ').selectOption('magic-minato');await button('島へ出発').click();
 const field=()=>page.locator('[data-island-phase=field]'),entry=()=>page.locator('[data-island-mailbox-entry]');
 await field().waitFor();await expectAvatar();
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
 assert.equal(await field().getAttribute('data-island-played-days'),'1');
 await date(10);
 await wayfarer.waitFor({state:'detached'});
 await page.waitForTimeout(1250);
 assert.equal(await field().getAttribute('data-island-played-days'),'1');
 assert.deepEqual(await names(),[...starters].sort());
 await visit(2);
 await page.locator('[data-island-resident-arrival]').getByText(/こかげ.*あずき/).waitFor();
 await page.waitForFunction(()=>document.querySelectorAll('[data-island-renderer=webgl] [data-island-resident-actor]').length===8);
 assert.deepEqual(await names(),[...starters,'kokage','azuki'].sort());
 await snap('02-neighbours-arrived.png');
 await date(5);
 if(low)await page.touchscreen.tap(94,442);else await page.keyboard.press('ArrowLeft');
 assert.equal(await field().getAttribute('data-island-played-days'),'2');
 for(let day=3;day<=37;day++){await date(day+8);await page.keyboard.press('KeyR');await played(day);}
 const lastOffset=45;
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem("gakuro-island-save-v1")||"null")?.state?.residentProgression?.playedDays===37);
 const residentKinds={akane:'cat',rakka:'elephant',kirari:'penguin',kohaku:'goat',tsubame:'parrot',sumire:'mole'};
 if(process.env.QA_OUTPUT){
  await mark('day 37 before mailbox route');
  await snap('actual-island-field.png');
 }
 const energy=()=>field().getAttribute('data-island-energy').then(Number);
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
 await mark('first field before opening mailbox');
 await timed('first mailbox entry',()=>entry().tap());
 const mailbox=()=>page.getByRole('dialog',{name:'郵便ポスト'});
 await mailbox().waitFor();
 await measureOpen('first');
 const previousResidentIds=['komugi','yuzuha','mameta','shion','shizuku','natsume','kokage','azuki'];
 const expectedRecipients=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
  if(!state)throw new Error('Mailbox test has no valid Island save');
  return e.getResidents(state).map(resident=>resident.id).sort();
 });
 assert(previousResidentIds.every(id=>expectedRecipients.includes(id)),'All original residents stay in the island roster');
 for(const id of Object.keys(residentKinds))assert(expectedRecipients.includes(id));
 const recipients=await mailbox().locator('[data-mail-resident]').evaluateAll(elements=>elements.map(el=>el.dataset.mailResident).sort());
 assert.deepEqual(recipients,expectedRecipients,'Every island resident appears exactly once in the mailbox');
 assert.equal(await mailbox().locator('[data-mail-template]').count(),3);
 await snap('actual-island-postbox.png');
 const exitIsland=async()=>{
  await timed('mail Close',()=>button('閉じる').tap());
  await mark('close completed');
  await mailbox().waitFor({state:'detached'});
  assert.equal(page.context().pages().length,1,'This exact replay permits no other game tab');
  console.log('MAIL_REPLAY title action requested');await timed('title action',()=>button('島のタイトルへ').tap());
  console.log('MAIL_REPLAY title action returned');
  await page.getByRole('button',{name:/つづきから/}).waitFor();
 };
 const recipient=low?'akane':'komugi';
 const selectRecipient=()=>mailbox().locator('[data-mail-resident='+recipient+']').tap();
 await selectRecipient();await mailbox().locator('[data-mail-template=islandNews]').tap();
 const sent=await energy();
 await timed('send letter',()=>mailbox().locator('[data-mail-send]').tap());
 await mailbox().locator('[data-mail-status=pending]').waitFor();
 assert.equal(await energy(),sent-1);
 assert.equal(await mailbox().locator('[data-mail-send]').isDisabled(),true);
 assert.equal(await mailbox().locator('[data-mail-open]').count(),0);
 await exitIsland();console.log('PASS actual title before first navigation');
 await date(lastOffset+1);
 await timed('native Ctrl+R',()=>reopen(lastOffset+1));await chooseIsland();
 await timed('continue',()=>page.getByRole('button',{name:/つづきから/}).click());
 await field().waitFor();await expectAvatar();
 const resumeSample=await mark('resumed field while active');
 await timed('post-reload mailbox entry',()=>entry().tap());
 const afterEntry=await mark('post-reload mailbox entry returned');
 console.log('MAIL_RESUME_ACTIVE '+JSON.stringify({windowMs:afterEntry.time-resumeSample.time,drawDelta:afterEntry.draws-resumeSample.draws,frameDelta:afterEntry.frames-resumeSample.frames,modeAtStart:resumeSample.mode,modeAtEnd:afterEntry.mode}));
 await selectRecipient();
 await mailbox().locator('[data-mail-status=unread]').waitFor();
 assert.equal(await mailbox().locator('[data-mail-send]').isEnabled(),true);
 await measureOpen('reloaded');
 console.log('MAIL_REPLAY open action requested');
 await timed('open unread letter',()=>mailbox().locator('[data-mail-open]').tap());
 console.log('MAIL_REPLAY open action returned');
 await mailbox().locator('[data-mail-status=read] [data-mail-reply]').waitFor();
 assert.equal(await energy(),sent-1);
 assert.equal(page.context().pages().length,1);
 assert.equal(await mailbox().locator('[data-mail-status=unread]').count(),0);
 assert.deepEqual(errors,[]);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state.avatar),'magic-minato');
 const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state.residentMail.komugi);
 assert.equal(persisted.length,1);
 assert.equal(await page.evaluate(()=>location.hostname),'127.0.0.1');
 assert.deepEqual(samples.map(x=>x.mode),Array(2).fill(process.env.ISLAND_MAIL_TEST_VARIANT==='mail'?'backdrop':'active'));
 assert.deepEqual(samples.map(x=>[x.renderer,x.hero]),Array.from({length:2},()=>['webgl','magic-minato']));
 console.log('PASS single-tab 1a2c real title, OS Ctrl+R, saved unread letter opened and read');
 console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
