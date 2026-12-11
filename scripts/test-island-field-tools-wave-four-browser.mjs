import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {createHash} from 'node:crypto';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-field-wave-four-'));
await mkdir(output,{recursive:true});
const fixture='/island-field-tools-wave-four',key='gakuro-island-save-v1',now=new Date('2026-12-05T11:00:00+09:00').valueOf();
const kits=['fieldBloomLens','fieldBagGauge'];
let host,browser;
try{
 host=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-field-tools-wave-four-proof',configureServer(s){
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
 const expectedFlower=(v,remaining)=>new RegExp(`持っている数: ${v}/999 · あと持てる数: ${remaining}`);
 async function assertGuides({pots,flowers,bloom}){
  const watch=await tool('fieldBloomLens');
  assert.match(await watch.locator('p').first().innerText(),new RegExp(`空き鉢: ${pots}/9`));
  assert.equal(await watch.locator('li').filter({hasText:/8\. コスモス · 開花中/}).count(),bloom?1:0);
  const counter=await tool('fieldBagGauge');
  await counter.getByLabel('素材・果物').selectOption('flower');
  assert.match(await counter.locator('p').first().innerText(),expectedFlower(flowers,999-flowers));
 }
 const digest=buf=>createHash('sha256').update(buf).digest('hex');
 async function seeModel(id){
  await click(page.locator('[data-island-item-inspect='+id+']'));
  const model=page.locator('[data-island-item-model='+id+'][data-island-item-renderer=ready]'),canvas=model.locator('canvas');
  await canvas.waitFor();
  assert.equal(await canvas.count(),1);
  const first=digest(await canvas.screenshot({timeout:18000}));
  await click(page.locator('[data-island-item-set-angle="2"]'));
  await model.and(page.locator('[data-island-item-angle="2"]')).waitFor();
  let rendered=first;
  for(let i=0;i<6&&rendered===first;i++){
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   rendered=digest(await canvas.screenshot({timeout:18000}));
  }
  assert.notEqual(rendered,first,'changing the angle must visibly change the WebGL canvas');
  await page.screenshot({path:join(output,'field-wave-four-bloom-clock-3d.png')});
  await click(page.locator('[data-island-item-preview-close]'));
  await model.waitFor({state:'detached'});
 }
 await open();
 await page.evaluate(async now=>{
  const {seedFieldToolsWaveFourBrowser}=await import('/scripts/fixtures/gakuro-island-field-tools-wave-four.ts');
  seedFieldToolsWaveFourBrowser(now,localStorage);
 },now);
 await enter();
 const pristine=await save();
 assert(kits.every(id=>pristine.inventory[id]===0),'The fixture must not grant the tools');
 assert.equal(pristine.flowerGarden.plants['7'].species,'cosmos');
 await openWorkbench();
 for(const id of kits)await craft(id);
 const crafted=await save();
 assert(kits.every(id=>crafted.inventory[id]===1));
 assert.deepEqual(['wood','stone','shell'].map(id=>crafted.inventory[id]),[9,8,6]);
 await closeSheet();
 await openNotes();
 const before=await save();
 await assertGuides({pots:8,flowers:0,bloom:true});
 await seeModel('fieldBloomLens');
 assert.deepEqual(await save(),before,'Reading and inspecting tools must not mutate the save');
 await closeSheet();

 // The same real garden harvest changes BOTH independent readings, without another time jump.
 await click(b('工作台を開く'));
 const life=page.locator('[data-island-service=life]').filter({visible:true}),entrance=page.locator('[data-island-open-flower]');
 await life.or(entrance).first().waitFor();
 if(await life.count())await click(life);
 await click(entrance);
 const garden=page.locator('[data-flower-garden]');
 await garden.waitFor();
 await garden.locator('[data-flower-pot="7"]').filter({hasText:'開花'}).waitFor();
 await click(garden.locator('[data-flower-harvest]'));
 await garden.locator('[data-flower-pot="7"]').filter({hasText:'空き'}).waitFor();
 const picked=await save();
 assert.equal(picked.inventory.flower,before.inventory.flower+1);
 assert.equal(picked.flowerGarden.plants['7'],undefined);
 assert.equal(picked.energy,before.energy);
 assert.equal(picked.coins,before.coins);
 await click(garden.locator('[data-flower-leave]'));
 await garden.waitFor({state:'detached'});
 await closeSheet();
 await openNotes();
 await assertGuides({pots:9,flowers:1,bloom:false});
 await open();
 await enter();
 const resumed=await save();
 assert(kits.every(id=>resumed.inventory[id]===1));
 assert.equal(resumed.inventory.flower,1);
 assert.equal(resumed.flowerGarden.plants['7'],undefined);
 await openNotes();
 await assertGuides({pots:9,flowers:1,bloom:false});
 assert.deepEqual(errors,[]);
 console.log('PASS two actual Wave 4 tools: craft, guide values, WebGL angle, real flower harvest changes both values, durable reload. '+output);
}finally{await browser?.close();await host?.close();}
