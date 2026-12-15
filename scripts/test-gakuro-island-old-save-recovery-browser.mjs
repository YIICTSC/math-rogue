import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const SAVE='gakuro-island-save-v1',BACKUP='gakuro-island-backup-v1';
const date=Date.parse('2026-06-03T13:00:00+09:00');
const dayMs=86400000;
const output=process.env.QA_OUTPUT??await mkdtemp(join(tmpdir(),'island-old-save-recovery-'));
await mkdir(output,{recursive:true});
let server,browser;
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-old-save-recovery',configureServer(s){s.middlewares.use('/island-test',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await server.listen();
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/island-test';
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--renderer-process-limit=1']});
 const context=()=>browser.newContext({viewport:{width:1200,height:770},locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const parsed=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,SAVE);
 const stateMeaning=s=>({coins:s.coins,energy:s.energy,inventory:s.inventory,residentProgression:s.residentProgression,
  residentErrands:s.residentErrands,residentErrandDay:s.residentErrandDay,friendships:s.friendships,residentMail:s.residentMail});
 async function prep(ctx,time=date){
  const p=await ctx.newPage();p.setDefaultTimeout(30000);p.on('dialog',dialog=>dialog.dismiss());
  await p.clock.setFixedTime(time);
  await p.goto(url,{waitUntil:'domcontentloaded'});
  return p;
 }
 async function seedOld(p){
  return p.evaluate(async({date,dayMs})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const errands=await import('/src/mini-games/gakuro-island/residentErrands.ts');
   const state=e.createIsland({seed:'ribbon-river',name:'しおかぜ島',playerName:'旅人',mode:'real'},date-dayMs*3);
   state.clockMinutes=date/60000;state.coins=47;state.energy=19;
   // Old saves lacked residentProgression but could contain 16 residents' friendship/mail.
   const envelope=JSON.parse(e.writeIslandSave(state));delete envelope.state.residentProgression;
   envelope.state.friendships.suzuna={points:3,lastTalkDay:1,lastGiftDay:0};
   envelope.state.residentMail.tsumugi=[{sentDay:1,template:'greeting',read:false}];
   const s=e.readIslandSave(JSON.stringify(envelope));if(!s)throw Error('invalid old island fixture');
   if(s.residentProgression?.residentIds.length!==16)throw Error('expected a legacy 16 resident save');
   const world=e.getIslandForState(s);
   let candidate;
   for(const tile of world.tiles){
    if(!e.canWalk(world,tile))continue;
    const np=e.getResidents({...s,position:tile}).map(r=>({r,d:Math.abs(r.x-tile.x)+Math.abs(r.z-tile.z)}))
     .filter(t=>t.d<=1).sort((a,b)=>a.d-b.d)[0]?.r;
    if(np&&errands.residentErrand(s,np.id)){candidate={tile,id:np.id};break;}
   }
   if(!candidate)throw Error('no legacy resident within reach');
   const {tile,id}=candidate,d=e.getConditions(s).day;
   envelope.state.position={x:tile.x,z:tile.z};
   envelope.state.residentErrandDay=d;
   envelope.state.residentErrands[id]={day:d,completed:false};
   const accepted=e.readIslandSave(JSON.stringify(envelope));
   const request=errands.residentErrand(accepted,id);if(request?.status!=='accepted'||request.quantity!==1)throw Error('legacy accepted request not preserved');
   envelope.state.inventory[request.item]=3;
   localStorage.setItem(e.ISLAND_SAVE_KEY,JSON.stringify(envelope));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
   return request;
  },{date,dayMs});
 }
 const bt=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).first();
 const field=p=>p.locator('[data-island-phase=field]');
 async function enter(p){
  await p.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
  const pick=p.locator('[data-island-problem-entry]');
  await bt(pick,'計算').click();await bt(pick,/1(?:けた|ケタ)のたし算/).click();await bt(pick,/この条件で開始/).click();await bt(p,/つづきから/).click();
  await field(p).waitFor();
 }
 async function recordPlay(p,days=1){
  await p.keyboard.press('KeyI');await p.getByRole('dialog',{name:'持ち物',exact:true}).waitFor();await p.keyboard.press('Escape');
  await p.getByRole('dialog',{name:'持ち物',exact:true}).waitFor({state:'hidden'});
  await p.waitForFunction(({key,days})=>{try{return JSON.parse(localStorage.getItem(key)).state.residentProgression?.playedDays>=days;}catch{return false;}},{key:SAVE,days});
 }
 async function delivery(p,req){
  const talk=field(p).locator('[data-island-talk="'+req.residentId+'"]');
  await talk.click();
  const speech=p.getByRole('dialog',{name:'住民と話す',exact:true});await speech.waitFor();
  await speech.locator('.island-resident-details:not([open]) > summary').click();
  await speech.locator('[data-resident-errand-action=deliver]').click();
  await speech.getByRole('status').filter({hasText:/おつかい完了/}).waitFor();
  await speech.locator('[data-resident-errand=completed]').waitFor();
  await p.waitForFunction(({save,id})=>JSON.parse(localStorage.getItem(save)).state.residentErrands[id]?.completed,{save:SAVE,id:req.residentId});
  if(process.env.QA_OUTPUT)await p.screenshot({path:join(output,'old-save-errand-delivered.png')});
 }
 // The dangerous case is same-day: both tabs have the same resident progression,
 // but only one receives the errand reward. The stale tab must not undo that grant.
 {
  const ctx=await context();
  try{
   const a=await prep(ctx);const req=await seedOld(a);await enter(a);await recordPlay(a);
   const before=await parsed(a);
   assert.equal(before.residentProgression.residentIds.length,16);
   const b=await prep(ctx);await enter(b);
   await a.bringToFront();await delivery(a,req);
   const delivered=await parsed(a);
   assert.equal(delivered.coins,before.coins+req.coins);
   assert.equal(delivered.inventory[req.item],before.inventory[req.item]-req.quantity);
   assert.equal(delivered.residentErrands[req.residentId].completed,true);
   assert.deepEqual(delivered.residentProgression,before.residentProgression);
   assert(delivered.residentMail.tsumugi.some(x=>x.template==='greeting'));
   await a.close();await b.bringToFront();
   const bytes=p=>p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[SAVE,BACKUP]);
   const committedBytes=await bytes(b);
   const speech=b.getByRole('dialog',{name:'住民と話す',exact:true});
   await field(b).locator('[data-island-talk="'+req.residentId+'"]').click();
   await speech.locator('.island-resident-details:not([open]) > summary').click();
  await speech.locator('[data-resident-errand-action=deliver]').click();
   await speech.getByRole('status').filter({hasText:/つづきから.*開き直して/}).waitFor();
   assert(await speech.locator('[data-resident-errand=accepted]').isVisible(),'rejected delivery does not pretend to succeed');
   assert.equal(Number(await field(b).getAttribute('data-island-energy')),before.energy,'rejected delivery does not spend energy in the obsolete tab');
   assert.deepEqual(await bytes(b),committedBytes,'old delivery cannot touch primary or backup');
   if(process.env.QA_OUTPUT)await b.screenshot({path:join(output,'old-save-errand-reopen-notice.png')});
   await b.keyboard.press('Escape');
   await bt(b,'島のタイトルへ').click();
   assert(await field(b).isVisible(),'dismissing the save-loss confirmation keeps the island open');
   assert.deepEqual(await bytes(b),committedBytes,'declined stale save cannot touch primary or backup');
   b.removeAllListeners('dialog');
   const confirm=b.waitForEvent('dialog').then(async d=>{
    assert.match(d.message(),/保存できませんでした/);await d.accept();
   });
   await Promise.all([confirm,bt(b,'島のタイトルへ').click()]);
   assert.deepEqual(await bytes(b),committedBytes,'leaving the obsolete tab cannot touch primary or backup');
   await bt(b,/つづきから/).click();await field(b).waitFor();
   await field(b).locator('[data-island-talk="'+req.residentId+'"]').click();
   await speech.locator('.island-resident-details:not([open]) > summary').click();
   await speech.locator('[data-resident-errand=completed]').waitFor();
   assert.equal(await speech.locator('[data-resident-errand-action=deliver]').count(),0,'reward cannot be claimed again');
   const after=await parsed(b);
   console.log('same-day stale tab',JSON.stringify({beforeReward:before.coins,afterDelivery:delivered.coins,afterOldTabSave:after.coins,
    playedDays:after.residentProgression.playedDays,stillCompleted:after.residentErrands[req.residentId]?.completed}));
   assert.deepEqual(stateMeaning(after),stateMeaning(delivered),'stale same-day tab must not roll back paid errand');
  }finally{await ctx.close();}
 }
 // With a truly corrupt primary, open through the ordinary Continue screen,
 // then make a real edit and save/reopen. The backup raw bytes must be retained.
 {
  const ctx=await context();
  try{
   const p=await prep(ctx);const req=await seedOld(p);
   const invalid='{"version":1,"state":';
   const backedRaw=await p.evaluate(({save,backup,invalid})=>{
    const old=localStorage.getItem(save);localStorage.setItem(backup,old);localStorage.setItem(save,invalid);return old;
   },{save:SAVE,backup:BACKUP,invalid});
   await p.reload({waitUntil:'domcontentloaded'});
   await enter(p);await recordPlay(p);
   const repaired=await parsed(p);
   assert.equal(repaired.coins,47);assert.equal(repaired.residentErrands[req.residentId].completed,false);
   assert(repaired.residentMail.tsumugi.some(x=>x.template==='greeting'));
   const backup=await p.evaluate(key=>localStorage.getItem(key),BACKUP);
   assert(backup&&backup!==invalid,'corrupt primary was never backed up');
   const good=JSON.parse(backedRaw).state;
   const retained=JSON.parse(backup).state;
   assert.equal(retained.createdAt,good.createdAt);
   assert.deepEqual(retained.residentMail,good.residentMail,'repair retains a valid same-island backup and its mail');
   await delivery(p,req);
   const proof=stateMeaning(await parsed(p));
   await p.reload({waitUntil:'domcontentloaded'});await enter(p);
   assert.deepEqual(stateMeaning(await parsed(p)),proof,'completed errand and balances survive reload after primary repair');
   console.log('PASS old synthetic backup → real Continue → valid primary, paid errand, reload');
   await p.clock.setFixedTime(date+dayMs);await recordPlay(p,2);
   const advanced=await parsed(p);
   assert.equal(advanced.residentProgression.playedDays,2);
   assert.equal(advanced.residentProgression.residentIds.length,18,'two new residents on the second played day');
   assert.deepEqual(advanced.residentErrands,proof.residentErrands,'yesterday’s completed errand remains saved');
   assert.equal(advanced.coins,proof.coins);
   await bt(p,'島のタイトルへ').click();await p.locator('[data-island-phase=title]').waitFor();
   const settled=await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[SAVE,BACKUP]);
   await bt(p,'練習の島').click();await bt(p,'島へ出発').click();await field(p).waitFor();
   await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.state.mode==='play',SAVE+':play');
   assert.deepEqual(await p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[SAVE,BACKUP]),settled,'new practice slot cannot overwrite real island or backup');
   console.log('PASS next active day (16 → 18 residents), prior errand preserved, separate practice save');
  }finally{await ctx.close();}
 }
}finally{await browser?.close();await server?.close();}
