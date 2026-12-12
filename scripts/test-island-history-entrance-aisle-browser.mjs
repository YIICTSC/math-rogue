import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-history-aisle-'));
await mkdir(output,{recursive:true});
const avatar='high-school-warrior', at=new Date(2026,11,12,11).valueOf();
let vite,browser;
const errors=[];
try {
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-history-aisle-qa',configureServer(s){
   s.middlewares.use('/island-history-qa',async(_q,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml('/island-history-qa','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-history-qa';
 browser=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const roomSelector='[data-island-history-gallery]';
 const record=page=>page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const s=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
  return s && {avatar:s.avatar,position:s.position,coins:s.coins,items:s.inventory,energy:s.energy,history:s.islandHistory??null};
 });
 async function enterIsland(page){
  await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
  const p=page.locator('[data-island-problem-entry]');
  await p.getByRole('button',{name:'計算',exact:true}).click();
  await p.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
  await p.getByRole('button',{name:'この条件で開始',exact:true}).click();
  await page.getByRole('button',{name:/つづきから/}).click();
  await page.locator('[data-island-phase=field]').waitFor();
 }
 async function start(low){
  const context=await browser.newContext({viewport:low?{width:390,height:844}:{width:1280,height:820},hasTouch:low,locale:'ja-JP'});
  if(low)await context.addInitScript(()=>{
   const g=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(kind,...a){return /webgl/i.test(String(kind))?null:g.call(this,kind,...a);};
  });
  const page=await context.newPage();page.setDefaultTimeout(35000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(at);await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(async({at,avatar,low})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'試験島',playerName:'確認用',avatar},at);
   const door=e.islandFacilityDoor(e.getIslandForState(s),'facility-museum');
   if(!door)throw Error('Museum entry not found in the synthetic save.');
   s.position={x:door.x,z:door.z};
   localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(s));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'high');
  },{at,avatar,low});
  await enterIsland(page);
  return {context,page,baseline:await record(page)};
 }
 async function enterHistory(page){
  await page.locator('[data-island-facility-entry=facility-museum]').click();
  const museum=page.getByRole('dialog',{name:'島の博物館'});
  await museum.locator('[data-museum-history-open]').click();
  const room=page.locator(roomSelector);await room.waitFor();
  return {room,museum};
 }
 async function walk(page,key,axis,comparison,target){
  await page.keyboard.down(key);
  try{await page.waitForFunction(({axis,comparison,target})=>{
   const raw=document.querySelector('[data-island-history-gallery]')?.getAttribute('data-history-pose');
   if(!raw)return false;
   const v=raw.split(',').map(Number)[axis];
   return comparison==='ge'?v>=target:v<=target;
  },{axis,comparison,target},{timeout:10000});}
  finally{await page.keyboard.up(key);}
 }
 const inspect=(room,id)=>room.locator('[data-history-inspect="'+id+'"]').click();
 async function returnToField(page,room,museum,insideDoor){
  if(insideDoor){
   await page.keyboard.down('ArrowDown');
   try{await room.waitFor({state:'hidden',timeout:7000});}finally{await page.keyboard.up('ArrowDown');}
  }else await room.locator('[data-history-back]').click();
  await museum.getByRole('button',{name:'島へ出る',exact:true}).click();
  await museum.waitFor({state:'hidden'});await page.locator('[data-island-phase=field]').waitFor();
 }

 const standard=await start(false),p=standard.page;
 let {room,museum}=await enterHistory(p);
 await room.locator('[data-store-room="history"][data-store-renderer="webgl"] canvas').waitFor();
 await room.locator('[data-room-hero="'+avatar+'"][data-room-hero-render="model"]').waitFor();
 assert.equal(await room.getAttribute('data-history-position'),'3,5');
 assert.equal(await room.locator('[data-history-table]').count(),0,'Timeline must not be displayed on entry.');
 await walk(p,'ArrowUp',1,'le',2.25); // Old layout stopped at z=4.71 without a detour.
 await p.screenshot({path:join(output,'history-01-3d-entrance-aisle.png')});
 await inspect(room,'bridge');
 await walk(p,'ArrowLeft',0,'le',1.2);
 await inspect(room,'ferry');
 await walk(p,'ArrowRight',0,'ge',4.82);
 await inspect(room,'market');
 await room.locator('[data-history-read="3"]').waitFor();
 await walk(p,'ArrowDown',1,'ge',3.2);
 await room.locator('[data-history-table="draft"]').waitFor();
 await room.locator('[data-history-up="ferry"]').click();
 await room.locator('[data-history-up="bridge"]').click();
 await room.locator('[data-history-submit]').click();
 await room.locator('[data-history-table="saved"]').waitFor();
 await p.screenshot({path:join(output,'history-02-3d-timeline-right.png')});
 await walk(p,'ArrowLeft',0,'le',3.14);
 await returnToField(p,room,museum,true);
 let saved=await record(p),baseline=standard.baseline;
 assert.equal(saved.history?.timeline,true);
 assert.deepEqual([...saved.history.read].sort(),['bridge','ferry','market']);
 assert.deepEqual({...saved,history:null},{...baseline,history:null},'No changes to normal items, energy, coins, selected hero or outside position.');
 console.log('PASS normal WebGL: same selected GLB, direct keyboard aisle, three evidence cases, right-side timeline, door exit and intact ordinary save.');
 await p.reload({waitUntil:'domcontentloaded'});await enterIsland(p);
 assert.deepEqual(await record(p),saved);
 ({room,museum}=await enterHistory(p));
 await room.locator('[data-history-read="3"]').waitFor();
 await standard.context.close();

 const light=await start(true),m=light.page;
 ({room,museum}=await enterHistory(m));
 await room.locator('[data-store-room="history"][data-store-renderer="map"]').waitFor();
 assert.equal(await room.locator('[data-history-timeline-marker]').getAttribute('transform'),'translate(200 160)');
 assert.equal(await room.getAttribute('data-history-position'),'3,5');
 await walk(m,'ArrowUp',1,'le',2.3);
 await room.locator('[data-history-inspect="bridge"]').waitFor();
 await walk(m,'ArrowRight',0,'ge',4.85);
 await walk(m,'ArrowDown',1,'ge',3.17);
 await room.locator('[data-history-table="draft"]').waitFor();
 await m.screenshot({path:join(output,'history-03-2d-portrait.png')});
 await returnToField(m,room,museum,false);
 assert.deepEqual(await record(m),light.baseline);
 assert.deepEqual(errors,[]);
 console.log('PASS 390px portrait fallback shows the same table tile (5,4) and central route; browsing and the back control do not change the save.');
 await light.context.close();
} finally {
 await browser?.close();await vite?.close();
}
