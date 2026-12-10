import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-field-wave-seven-'));
await mkdir(output,{recursive:true});
const fixture='/island-field-tools-wave-seven',key='gakuro-island-save-v1',now=new Date('2026-12-05T11:00:00+09:00').valueOf();
const id='fieldRoomGrid';
let host,browser;
try{
 host=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-field-tools-wave-seven-proof',configureServer(s){
   s.middlewares.use(fixture,async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await host.listen();
 const origin='http://127.0.0.1:'+host.httpServer.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const ctx=await browser.newContext({locale:'ja-JP',timezoneId:'Asia/Tokyo',viewport:{width:1180,height:800},reducedMotion:'reduce'});
 await ctx.route('**/*',r=>r.request().url().startsWith(origin)&&!/\.(?:ogg|mp3|wav|mp4|webm)(?:\?|$)/.test(r.request().url())?r.continue():r.abort());
 const errors=[];
 let page;
 async function open(){
  await page?.close();page=await ctx.newPage();page.setDefaultTimeout(75000);
  page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(now);
  await page.goto(origin+fixture,{waitUntil:'commit',timeout:95000});
  await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').waitFor();
 }
 const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'});
 const click=loc=>loc.click({noWaitAfter:true});
 const save=()=>page.evaluate(k=>{
  const raw=JSON.parse(localStorage.getItem(k)).state;
  // Time itself is not a gameplay change. On fixed time this normally equals the prior value.
  const {clockMinutes,...s}=raw;return s;
 },key);
 async function enter(){
  await click(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const entry=page.locator('[data-island-problem-entry]');
  await click(b('計算',entry));await click(b(/1(?:けた|ケタ)のたし算/,entry).first());
  await click(b('この条件で開始',entry));await click(b(/つづきから/));
  await page.locator('[data-island-phase=field]').waitFor();
 }
 async function openWorkbench(){
  await click(b('工作台を開く'));await click(page.locator('[data-island-guide-workbench] [data-island-service=craft]'));
 }
 async function closeSheet(){
  const openService=page.locator('dialog[data-island-service-dialog][open]');
  if(await openService.count()){
   await click(openService.last().locator('[data-island-service-close]'));
   await openService.waitFor({state:'detached'});
  }
  await click(page.locator('.island-sheet > header > button[aria-label="閉じる"]').first());
 }
 const openNotes=()=>click(b('アイランドノート'));
 const craft=id=>click(b('作る',page.locator('[data-island-recipe='+id+']')));
 async function tool(id){
  await click(page.locator('[data-field-tool='+id+']'));
  const reading=page.locator('[data-field-reading='+id+']');await reading.waitFor();return reading;
 }

 await open();
 await page.evaluate(async({now,key})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const h=await import('/src/mini-games/gakuro-island/home.ts');
  const state=e.createIsland({seed:'ribbon-river',name:'ものづくり島',playerName:'旅人',avatar:'magic-minato',mode:'real'},now);
  Object.assign(state.inventory,{bench:1,wood:12,stone:12});
  const home={...state,position:h.homeEntrance(state)};
  const room=h.enterHome(home),put=h.placeHomeFurniture(home,room,'bench',1,2,0);
  if(put.code!=='placed')throw Error('Fixture must place a real saved bench');
  const turn=h.rotateHomeFurniture(put.state,room,1,2);
  if(turn.code!=='rotated')throw Error('Fixture must rotate the bench before real inspection');
  const world=e.getIslandForState(turn.state),hall=world.entities.find(x=>x.id==='hall');
  const p=world.tiles.find(t=>e.canWalk(world,t)&&Math.abs(t.x-hall.x)+Math.abs(t.z-hall.z)===1);
  if(!p)throw Error('No walkable guide hall approach');
  localStorage.setItem(key,e.writeIslandSave({...turn.state,position:{x:p.x,z:p.z}}));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
 },{now,key});
 await enter();
 const original=await save();
 assert.equal(original.inventory[id],0);
 await openWorkbench();
 await craft(id);
 await page.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).state.inventory[id]===1,{key,id});
 const made=await save();
 assert.equal(made.inventory.wood,original.inventory.wood-3);
 assert.equal(made.inventory.stone,original.inventory.stone-2);
 await closeSheet();
 async function readRoom(){
  await openNotes();
  const reading=await tool(id);
  assert.match(await reading.innerText(),/7 × 7.*家具のマス: 2.*空きマス: 47/s);
  assert.match(await reading.innerText(),/90°/);
  const diagram=reading.getByRole('img',{name:'家具のあるマスと出入口の見取り図'});
  assert.equal(await diagram.locator('rect').count(),4,'room perimeter, two occupied cells and door');
 }
 await readRoom();
 await page.screenshot({path:join(output,'field-wave-seven-room-layout-reading.png'),animations:'disabled',timeout:45000});
 await click(page.locator('[data-island-item-inspect='+id+']'));
 const model=page.locator('[data-island-item-model='+id+'][data-island-item-renderer=ready]');
 await model.locator('canvas').waitFor();
 await page.screenshot({path:join(output,'field-wave-seven-room-layout-model.png'),animations:'disabled',timeout:45000});
 assert.deepEqual(await save(),made,'The tool and its 3D view must not write the save');
 await open();await enter();
 assert.equal((await save()).inventory[id],1);
 await readRoom();
 assert.deepEqual(errors,[]);
 console.log('PASS real craft/payment, 3D model, accessible room plan reads rotated furniture and door, no mutation, persisted after reload');
}finally{await browser?.close();await host?.close();}
