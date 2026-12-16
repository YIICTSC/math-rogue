import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-field-wave-eight-'));
await mkdir(output,{recursive:true});
const fixture='/island-field-tools-wave-eight',key='gakuro-island-save-v1',now=new Date('2026-12-05T11:00:00+09:00').valueOf();
const id='fieldLampKey';
let host,browser;
try{
 host=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-field-tools-wave-eight-proof',configureServer(s){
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
 await page.evaluate(async({now,key,id})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const o=await import('/src/mini-games/gakuro-island/islandOutdoorEdit.ts');
  const original=e.createIsland({seed:'ribbon-river',name:'あかりの島',playerName:'旅人',mode:'real'},now);
  const state={...original,energy:25,inventory:{...original.inventory,[id]:1,wood:16,stone:16}};
  const world=e.getIslandForState(state);
  for(const p of world.tiles)for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const standing={...state,position:{x:p.x+x,z:p.z+z}};
   if(!e.canWalk(world,standing.position))continue;
   const built=o.applyIslandOutdoorEdit(standing,{kind:'place',point:{x:p.x,z:p.z},fixture:'outdoor-lantern'});
   if(built.code==='placed'){
    localStorage.setItem(key,e.writeIslandSave(built.state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return;
   }
  }
  throw Error('No legal native lantern fixture');
 },{now,key,id});
 await enter();
 const baseline=await save();
 assert.equal(baseline.inventory[id],1);
 const lampFixture=s=>s.outdoorFixtures.find(x=>x.fixture==='outdoor-lantern');
 assert(lampFixture(baseline)&&!lampFixture(baseline).lit);
 await openNotes();
 let reading=await tool(id),flip=reading.locator('[data-field-lamp-switch]');
 assert.equal(await flip.innerText(),'点ける');
 await click(flip);
 await flip.getByText('消す',{exact:true}).or(flip.filter({hasText:'消す'})).first().waitFor();
 const after=await save();
 assert(lampFixture(after).lit);
 assert.equal(after.energy,baseline.energy);
 assert.deepEqual(after.inventory,baseline.inventory);
 await page.screenshot({path:join(output,'field-wave-eight-lantern-switch.png'),animations:'disabled',timeout:45000});
 await click(page.locator('[data-island-item-inspect='+id+']'));
 const model=page.locator('[data-island-item-model='+id+'][data-island-item-renderer=ready]');
 await model.locator('canvas').waitFor();
 await page.screenshot({path:join(output,'field-wave-eight-lantern-key.png'),animations:'disabled',timeout:45000});
 assert.deepEqual(await save(),after,'3D inspection leaves the save untouched');
 await open();await enter();
 assert(lampFixture(await save()).lit,'actual lamp stays on after restarting');
 await openNotes();reading=await tool(id);flip=reading.locator('[data-field-lamp-switch]');
 await click(flip);
 await flip.filter({hasText:'点ける'}).waitFor();
 assert(!lampFixture(await save()).lit);
 assert.deepEqual(errors,[]);
 console.log('PASS real lantern switch on/off in the notebook, no energy/inventory change, true 3D key and persistent restart');
}finally{await browser?.close();await host?.close();}
