import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'phase5-festival-proof-'));
await mkdir(output,{recursive:true});
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'phase5-festival-proof',configureServer(s){
  s.middlewares.use('/festival-proof',async(req,res)=>{
   res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/festival-proof',
    '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const key='gakuro-island-save-v1',now=Date.parse('2026-08-05T10:00:00+09:00');
 const caseId=process.env.FESTIVAL_CASE??'ja',touch=caseId!=='ja';
 const dims=caseId==='en'?{width:390,height:844}:caseId==='hi'?{width:844,height:390}:{width:1200,height:760};
 const context=await browser.newContext({viewport:dims,hasTouch:touch,timezoneId:'Asia/Tokyo'});
 await disableCivicWebgl(context);
 const page=await context.newPage();page.setDefaultTimeout(45000);
 const fallback=process.env.CIVIC_FALLBACK==='1';
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(now);
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/festival-proof?lang='+caseId;
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.evaluate(async({now,key})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
  const state=e.createIsland({seed:'ribbon-river',mode:'real',name:'祭の島',playerName:'旅人',avatar:'magic-minato'},now);
  const {RETAIL_FURNITURE}=await import('/src/mini-games/gakuro-island/islandRetailData.ts');
  const {FESTIVAL_FURNITURE_IDS}=await import('/src/mini-games/gakuro-island/islandFestivalFurniture.ts');
  if(FESTIVAL_FURNITURE_IDS.some(id=>Object.hasOwn(RETAIL_FURNITURE,id)))throw Error('Seasonal rewards must not be in the ordinary shop');
  state.position=h.homeEntrance(state);state.coins=17;state.inventory.lantern=1;
  localStorage.setItem(key,e.writeIslandSave(state));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',touchQuality());
  function touchQuality(){return matchMedia('(pointer:coarse)').matches?'low':'normal';}
 },{now,key});
 const act=l=>touch?l.tap():l.click(),btn=(name,root=page)=>root.getByRole('button',{name,exact:typeof name==='string'});
 const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,key);
 const enter=async()=>{
  await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const p=page.locator('[data-island-problem-entry]');
  await act(btn(/^(?:計算|けいさん|Math)$/,p));await act(btn(/1(?:けた|ケタ)のたし算|Math G1: Addition and Subtraction/,p).first());
  await act(btn(/この条件で開始|この\s*じょうけんで\s*(?:はじめる|かいし)|Start with These Settings/,p));await act(btn(/つづきから|Continue/));
 };
 const book=async()=>{
  await act(btn(/^(アイランドノート|Island notebook)$/));
  await act(btn(/^(島の行事カレンダー|Island event calendar|しまの ぎょうじ カレンダー)$/));
 };
 const calendar=page.locator('[data-island-festival]'),select=id=>calendar.locator('[data-festival-event='+id+']');
 const choose=n=>calendar.locator('[data-festival-input="'+n+'"]');
 const view=id=>calendar.locator('[data-festival-view='+id+']');
 const home=page.locator('.island-home'),buildTile=home.locator('[data-home-tile="1,2"]');
 const vaseKind='festivalBlossomVase';
 const verifyRoom=async(placed)=>{
  const marker=home.locator('[data-home-tile-kind='+vaseKind+']');
  if(fallback){
   // The 2D fallback uses the room-map spans in walk mode, and buttons in build mode.
   await marker.waitFor({state:placed?'visible':'detached'});
   return;
  }
  // In live WebGL, the noninteractive accessibility map is intentionally hidden.
  const renderer=home.locator('[data-island-home-renderer=webgl]');
  await renderer.waitFor({state:'visible'});
  const canvas=renderer.locator('canvas');await canvas.waitFor({state:'visible'});
  const bounds=await canvas.boundingBox();assert(bounds&&bounds.width>1&&bounds.height>1);
  await page.waitForFunction(({vaseKind,placed})=>{
   const stage=document.querySelector('[data-island-home-renderer=webgl]');
   return !!stage?.dataset.islandHomeFestivalModels?.split(',').includes(vaseKind)===placed;
  },{vaseKind,placed});
 };
 const savedVase=async()=>((await read()).homeFurnishings.find(f=>f.item===vaseKind));
 await enter();await book();assert.equal(await select('fireworks').count(),1);
 await act(view('year'));await act(calendar.locator('[data-festival-month="4"]'));await act(select('sakura'));
 await calendar.locator('[data-festival-furniture-reward=festivalBlossomVase]').waitFor({state:'visible'});
 const before=await read();
 for(const n of [2,1,0])await act(choose(n));
 await calendar.locator('[data-festival-result=retry]').waitFor();assert.equal((await read()).coins,before.coins);
 await act(calendar.locator('[data-festival-again]'));
 await page.evaluate(key=>{
  const save=Storage.prototype.setItem;
  window.restoreFestivalStore=()=>{Storage.prototype.setItem=save;};
  Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.festivalJournal?.stamps.includes('sakura'))throw new DOMException('Proof','QuotaExceededError');return save.call(this,k,v);};
 },key);
 for(const n of [0,1,2])await act(choose(n));
 await calendar.locator('[data-festival-result=save-failed]').waitFor();
 assert.equal((await read()).inventory.festivalBlossomVase,0);assert.equal((await read()).coins,before.coins);
 await page.evaluate(()=>window.restoreFestivalStore());
 await act(calendar.locator('[data-festival-save-retry]'));await calendar.locator('[data-festival-result=recorded]').waitFor();
 assert.deepEqual((await read()).festivalJournal.stamps,['sakura']);
 assert.equal((await read()).coins,before.coins+3);assert.equal((await read()).inventory.festivalBlossomVase,1);
 await civicScreenshot(context,page,output,'festival-reward-'+caseId);
 await act(calendar.locator('[data-festival-again]'));for(const n of [0,1,2])await act(choose(n));
 await calendar.locator('[data-festival-result=replayed]').waitFor();
 assert.equal((await read()).inventory.festivalBlossomVase,1);assert.equal((await read()).coins,before.coins+3);
 await act(btn(/^(閉じる|Close|とじる)$/,page.getByRole('dialog',{name:/行事カレンダー|event calendar|ぎょうじ カレンダー/})));
 await act(page.locator('[data-island-enter-home]'));await home.and(page.locator('[data-home-mode=walk]')).waitFor();
 await verifyRoom(false);
 await act(btn(/^(ビルド|Build)$/,home));await act(buildTile);
 assert.equal(await buildTile.getAttribute('aria-pressed'),'true','The player selected the build preview tile');
 const place=home.locator('[data-home-place=festivalBlossomVase]');
 await place.waitFor({state:'visible'});assert(await place.isEnabled());
 await civicScreenshot(context,page,output,'festival-build-preview-'+caseId);
 await act(place);
 await buildTile.and(home.locator('[data-home-tile-kind=festivalBlossomVase]')).waitFor({state:'visible'});
 assert.deepEqual(await savedVase(),{item:vaseKind,x:1,z:2,rotation:0});
 assert.equal((await read()).inventory.festivalBlossomVase,0);
 await act(home.locator('[data-home-action=rotate]'));
 assert.deepEqual(await savedVase(),{item:vaseKind,x:1,z:2,rotation:1});
 await act(btn(/^(室内を歩く|Walk|へやを あるく)$/,home));await home.and(page.locator('[data-home-mode=walk]')).waitFor();
 await verifyRoom(true);
 await civicScreenshot(context,page,output,'festival-furnished-home-'+caseId);
 await page.goto(url,{waitUntil:'domcontentloaded'});await enter();
 await act(page.locator('[data-island-enter-home]'));await home.and(page.locator('[data-home-mode=walk]')).waitFor();
 await verifyRoom(true);
 assert.deepEqual(await savedVase(),{item:vaseKind,x:1,z:2,rotation:1});
 assert.equal((await read()).inventory.festivalBlossomVase,0);
 await act(btn(/^(ビルド|Build)$/,home));await act(buildTile);await act(home.locator('[data-home-action=remove]'));
 assert.equal(await savedVase(),undefined);
 assert.equal((await read()).inventory.festivalBlossomVase,1);assert.equal((await read()).clockMinutes,before.clockMinutes);
 await act(btn(/^(室内を歩く|Walk|へやを あるく)$/,home));await verifyRoom(false);
 assert.deepEqual(errors,[]);
 console.log('PASS '+caseId+' real game: seasonal archive, failed save/retry, unique award, indoor placement, rotation, reload and refund');
}finally{await browser?.close();await server.close();}
