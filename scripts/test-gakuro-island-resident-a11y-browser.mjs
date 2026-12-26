import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT??await mkdtemp(join(tmpdir(),'island-resident-a11y-'));
await mkdir(output,{recursive:true});
const specs=[
 {lang:'ja',math:'計算',unit:/1(?:けた|ケタ)のたし算/,ready:/この条件で開始/,resume:/つづきから/,
  dialog:'住民と話す',close:'閉じる',replay:'もう一度聞く',gift:/を渡す$/,notice:/贈り物を渡しました|大好物だったみたい/},
 {lang:'en',math:'Math',unit:/Math G1: Addition and Subtraction/,ready:/Start with These Settings/,resume:/Continue/,
  dialog:'Talk to a resident',close:'Close',replay:'Replay voice (Japanese)',gift:/^Give /,notice:/Gift given|A favorite/},
 {lang:'hi',math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,ready:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,
  dialog:'じゅうみんと はなす',close:'とじる',replay:'もういちど きく',gift:/を わたす$/,notice:/おくりものを わたしたよ|だいすきな ものだったよ/},
];
const failed=[];
let server,browser;
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-resident-a11y',configureServer(s){s.middlewares.use('/island-test',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--renderer-process-limit=1']});
 for(const q of specs){
  if(process.env.ISLAND_RESIDENT_A11Y_LANG&&q.lang!==process.env.ISLAND_RESIDENT_A11Y_LANG)continue;
  const page=await browser.newPage({viewport:{width:1200,height:770},locale:q.lang==='en'?'en-US':'ja-JP',timezoneId:'Asia/Tokyo'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  try{
   const t=Date.parse('2026-06-03T13:00:00+09:00');
   await page.clock.setFixedTime(t);
   await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/island-test?lang='+q.lang,{waitUntil:'domcontentloaded'});
   await page.evaluate(async t=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.createIsland({seed:'ribbon-river',name:'こもれび島',playerName:'ひなた',mode:'real'},t);
    const world=e.getIslandForState(state);
    const point=world.tiles.find(tile=>e.canWalk(world,tile)&&e.getResidents({...state,position:tile}).some(r=>Math.abs(r.x-tile.x)+Math.abs(r.z-tile.z)<=1));
    if(!point)throw Error('Could not reach a starting resident');
    state.position={x:point.x,z:point.z};state.inventory.wood=3;
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
   },t);
   const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first();
   await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
   const entry=page.locator('[data-island-problem-entry]');
   await b(q.math,entry).click();await b(q.unit,entry).click();await b(q.ready,entry).click();await b(q.resume).click();
   const field=page.locator('[data-island-phase=field]');await field.waitFor();
   const opener=field.locator('[data-island-talk]');await opener.waitFor();
   // Start from the real reachable Talk button; the remainder uses only the keyboard.
   await opener.focus();await page.keyboard.press('Enter');
   const dialog=page.getByRole('dialog',{name:q.dialog,exact:true});await dialog.waitFor();
   await b(q.close,dialog).waitFor();
   const dialogue=dialog.locator('blockquote');assert((await dialogue.textContent()).trim().length>0,'visible first authored caption available without audio');
   assert.equal(await dialog.locator('[data-resident-page]').getAttribute('data-resident-page'),'1');
   assert(await dialog.locator('[data-island-resident-next]').isEnabled(),'next authored utterance available');
   const pos=await field.getAttribute('data-island-pose');
   const contained=()=>dialog.evaluate(el=>el.contains(document.activeElement));
   const record=(okay,when)=>{if(!okay)failed.push(q.lang+': '+when);};
   record(await contained(),'focus did not enter resident conversation');
   record(await field.locator('.island-hud').evaluate(el=>!!el.closest('[inert]')),'field HUD was not inert while the conversation was open');
   for(const key of ['Tab','Tab','Tab','Tab','Tab','Tab','Tab','Tab','Shift+Tab','Shift+Tab','Shift+Tab','Shift+Tab']){
    await page.keyboard.press(key);record(await contained(),'focus escaped on '+key);
   }
   const replay=b(q.replay,dialog);await replay.waitFor();await replay.focus();await page.keyboard.press('Space');
   assert(await contained(),'keyboard replay keeps focus in dialog');
   for(const topic of ['talk','request','gift']) assert(await dialog.locator('[data-resident-command='+topic+']').isVisible(),'choice visible from greeting');
   await dialog.locator('[data-resident-command=gift]').focus();await page.keyboard.press('Enter');
   const gift=dialog.locator('[data-resident-gift=wood]');
   assert(await b(q.gift,dialog).count(),'gift has localized name');
   assert(await gift.evaluate(btn=>btn.matches('button')&&btn.getAttribute('aria-label').length>4));
   await gift.focus();await page.keyboard.press('Enter');
   const status=dialog.getByRole('status').filter({hasText:q.notice});await status.waitFor();
   assert.equal(await page.getByRole('status').filter({hasText:q.notice}).count(),1,'localized result has just one accessible status');
   assert(await dialog.locator('[data-resident-gifted]').isVisible(),'gift status is visible as text');
   record(await contained(),'focus fell outside the dialog after giving a gift');
   assert.equal(await field.getAttribute('data-island-pose'),pos,'no movement while using conversation controls');
   if(process.env.QA_OUTPUT)await page.screenshot({path:join(output,'resident-a11y-'+q.lang+'.png')});
   await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
   record(await opener.evaluate(el=>document.activeElement===el),'Escape did not restore focus to the Talk button');
   // Reenter and activate the localized Close button as a second keyboard exit.
   await opener.focus();await page.keyboard.press('Enter');await dialog.waitFor();
   await b(q.close,dialog).focus();await page.keyboard.press('Space');await dialog.waitFor({state:'hidden'});
   record(await opener.evaluate(el=>document.activeElement===el),'Close did not restore focus to the Talk button');
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,'caption, keyboard replay/gift, localized status, Escape closes');
  }finally{await page.close();}
 }
 assert.deepEqual([...new Set(failed)],[],'Resident accessibility requirements not met');
}finally{await browser?.close();await server?.close();}
