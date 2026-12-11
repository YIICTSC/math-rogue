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
const errors=[];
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
 const trace=process.env.ISLAND_MAIL_EXIT_TRACE==='1';
 if(trace){
  page.on('dialog',d=>{console.log('EXIT_DIAGNOSTIC native '+d.type()+' '+d.message());void d.dismiss();});
  page.on('console',m=>{if(m.text().startsWith('EXIT_DIAGNOSTIC'))console.log(m.text());});
  await page.addInitScript(()=>{
   const active=()=>window.__traceIslandExit;
   for(const type of ['pointerdown','pointerup','click']){
    document.addEventListener(type,e=>{const b=e.target.closest?.('[aria-label="島のタイトルへ"]');if(b){window.__traceIslandExit=true;console.log('EXIT_DIAGNOSTIC real '+type);}},true);
   }
   const print=name=>{if(active())console.log('EXIT_DIAGNOSTIC '+name);};
   const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
    if(k==='gakuro-island-save-v1'){print('save-start');try{return set.call(this,k,v);}finally{print('save-finished');}}
    return set.call(this,k,v);
   };
   const seen=new WeakSet();
   for(const t of [globalThis.WebGLRenderingContext,globalThis.WebGL2RenderingContext]){
    const orig=t?.prototype?.getExtension;if(!orig)continue;
    t.prototype.getExtension=function(name){
     const ext=orig.call(this,name);
     if(name==='WEBGL_lose_context'&&ext&&!seen.has(ext)){seen.add(ext);const lose=ext.loseContext;ext.loseContext=function(){
      print('force-context-loss-start');
      try{return lose.apply(this,arguments);}finally{print('force-context-loss-finished');}
     };}
     return ext;
    };
   }
  });
 }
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
 await page.getByLabel('島の名前').fill('ゆうびん島');await button('島へ出発').click();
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
  if(process.env.ISLAND_MAIL_VERIFY_BROWSER_RELOAD==='1')return;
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
 await exitIsland();
 await date(lastOffset+1);
 await page.reload();await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();
 await entry.tap();await selectRecipient();
 await mailbox.locator('[data-mail-status=unread]').waitFor();
 assert.equal(await mailbox.locator('[data-mail-send]').isEnabled(),true);
 await mailbox.locator('[data-mail-open]').tap();
 await mailbox.locator('[data-mail-status=read] [data-mail-reply]').waitFor();
 assert.equal(await energy(),sent-1);
 await snap('postal-reply-phone.png');
 await exitIsland();
 await page.reload();await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();
 await entry.tap();await selectRecipient();await mailbox.locator('[data-mail-status=read]').waitFor();
 assert.equal(await mailbox.locator('[data-mail-status=unread]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS real Island progression: six starters, trusted active days, ignored ten idle days and clock rollback, two arrivals, complete permanent roster in mailbox, Friday guest remains temporary, and reply/save/reload');
 console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
