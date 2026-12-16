import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-field-wave-three-'));
await mkdir(output,{recursive:true});
const fixture='/island-field-tools-wave-three',key='gakuro-island-save-v1',now=new Date('2026-12-05T11:00:00+09:00').valueOf();
const kits=['fieldAnglingGuide','fieldFossilBrush','fieldDeliveryBoard','fieldDonationCrate','fieldWorkshopBox','fieldDiveBell'];
let host,browser;
try{
 host=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-field-tools-wave-three-proof',configureServer(s){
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
 async function seeModel(id,shot){
  await click(page.locator('[data-island-item-inspect='+id+']'));
  const model=page.locator('[data-island-item-model='+id+'][data-island-item-renderer=ready]');await model.locator('canvas').waitFor();
  assert.equal(await model.locator('canvas').count(),1);
  if(shot)await page.screenshot({path:join(output,shot)});
  await click(page.locator('[data-island-item-preview-close]'));await model.waitFor({state:'detached'});
 }
 await open();
 const plan=await page.evaluate(async now=>{
  const {seedFieldToolsWaveThreeBrowser}=await import('/scripts/fixtures/gakuro-island-field-tools-wave-three.ts');
  return seedFieldToolsWaveThreeBrowser(now,localStorage);
 },now);
 await enter();
 const pristine=await save();
 assert(kits.every(id=>pristine.inventory[id]===0),'Do not give prebuilt tools to the browser fixture');
 await openWorkbench();
 for(const id of [...kits,'shovel'])await craft(id);
 const crafted=await save();
 assert(kits.every(id=>crafted.inventory[id]===1));assert.equal(crafted.inventory.shovel,1);
 assert.equal(crafted.energy,13);
 assert.deepEqual(['wood','stone','shell'].map(id=>crafted.inventory[id]),[3,4,6]);
 await closeSheet();
 await openNotes();
 const before=await save();
 for(const id of kits)assert((await (await tool(id)).innerText()).trim().length>7,id);
 const box=await tool('fieldWorkshopBox');
 await box.locator('select').selectOption('lantern');
 const beforeReading=await box.locator('p').first().innerText();
 assert.match(beforeReading,/: 3$/);
 assert.deepEqual(await save(),before,'Opening each tool and navigating its controls must not modify state');
 await seeModel('fieldWorkshopBox','field-wave-three-workshop-planner.png');
 await seeModel('fieldFossilBrush','field-wave-three-fossil-brush-3d.png');
 await closeSheet();
 await openWorkbench();await craft('lantern');
 const lantern=await save();assert.equal(lantern.inventory.lantern,before.inventory.lantern+1);
 assert.equal(lantern.inventory.wood,before.inventory.wood-1);
 assert.equal(lantern.inventory.stone,before.inventory.stone-1);
 assert.equal(lantern.energy,before.energy-1);
 await closeSheet();await openNotes();
 const reduced=await tool('fieldWorkshopBox');
 assert.match(await reduced.locator('p').first().innerText(),/: 2$/);
 await closeSheet();
 await walkToIslandFacility(page,'hall',{target:plan.approach});
 await openNotes();
 const brush=await tool('fieldFossilBrush'),hint=plan.bearing+' · 掘っていない穴';
 await brush.getByText(hint,{exact:true}).waitFor();
 const beforeDig=await save();
 await closeSheet();
 await click(b('ここを掘る'));
 await page.waitForFunction(({k,id})=>Number.isInteger(JSON.parse(localStorage.getItem(k)).state.fossilDays[id]),{k:key,id:plan.id});
 const afterDig=await save();
 assert.equal(afterDig.inventory['fossil-unassessed-lump'],beforeDig.inventory['fossil-unassessed-lump']+1);
 assert.equal(afterDig.energy,beforeDig.energy-1);
 await openNotes();const updated=await tool('fieldFossilBrush');
 assert.equal(await updated.getByText(hint,{exact:true}).count(),0);
 await open();await enter();await openNotes();
 assert.equal(await (await tool('fieldFossilBrush')).getByText(hint,{exact:true}).count(),0);
 await seeModel('fieldDonationCrate','field-wave-three-donation-crate-reloaded.png');
 const resumed=await save();
 assert(kits.every(id=>resumed.inventory[id]===1));
 assert.equal(resumed.fossilDays[plan.id],afterDig.fossilDays[plan.id]);
 assert.equal(resumed.inventory['fossil-unassessed-lump'],afterDig.inventory['fossil-unassessed-lump']);
 assert.deepEqual(errors,[]);
 console.log('PASS wave-three tools in actual Island: craft all six, notebook and 3D, real lantern craft changes planner, real dig removes brush hint, and save/reload. '+output);
}finally{await browser?.close();await host?.close();}
