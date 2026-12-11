import assert from 'node:assert/strict';
import {mkdtemp,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {build} from 'esbuild';

const output=process.env.ISLAND_TOOL_ARTIFACTS||await mkdtemp(join(tmpdir(),'island-field-tools-'));
let server,browser;
try{
 const dist=join(output,'build');
 await build({entryPoints:['scripts/fixtures/gakuro-island-field-tools.tsx'],bundle:true,format:'esm',outdir:dist,
  define:{'process.env.NODE_ENV':'"production"','import.meta.env':JSON.stringify({BASE_URL:'/'})},external:['/fonts/*'],
  loader:{'.png':'file','.svg':'file','.webp':'file','.ttf':'file','.woff':'file','.woff2':'file'}});
 server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/island-test'){
   res.setHeader('Content-Type','text/html');
   res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/gakuro-island-field-tools.css"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/gakuro-island-field-tools.js"></script>');return;
  }
  if(!/^[/][\w.-]+$/.test(url.pathname)){res.writeHead(404).end();return;}
  try{
   const content=await readFile(join(dist,url.pathname.slice(1)));
   if(url.pathname.endsWith('.js'))res.setHeader('Content-Type','text/javascript');
   if(url.pathname.endsWith('.css'))res.setHeader('Content-Type','text/css');
   res.end(content);
  }catch{res.writeHead(404).end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const page=await browser.newPage({viewport:{width:1280,height:830},hasTouch:true,locale:'ja-JP'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(25000);
 await page.goto('http://127.0.0.1:'+server.address().port+'/island-test');
 const button=(name)=>page.getByRole('button',{name,exact:true});
 const ids=await page.evaluate(async()=>{
  const {createIsland,getIsland,canWalk,craftItem,readIslandSave,writeIslandSave,ISLAND_SAVE_KEY}=window.islandFieldToolFixture.engine;
  const {FIELD_TOOL_IDS,FIELD_TOOL_WAVE_TWO}=window.islandFieldToolFixture.catalog;
  // This test asserts the original eleven costs. Newer catalog waves have their own coverage.
  const covered=['fieldCompass','fieldTape','fieldBarometer','fieldSounder','fieldSoilMeter',...Object.keys(FIELD_TOOL_WAVE_TWO)];
  const {compassLeg,surveyBetween,minutesToMidnight,probeShore,probeSoil}=window.islandFieldToolFixture.functions;
  const state=createIsland({seed:'ribbon-river',name:'こもれび島',playerName:'ひなた',mode:'real'});
  const world=getIsland(state.seed),hall=world.entities.find(e=>e.id==='hall'),goal=[[0,1],[-1,0],[1,0],[0,-1]].map(([x,z])=>({x:hall.x+x,z:hall.z+z})).find(p=>canWalk(world,p));
  if(!goal)throw Error('No workshop approach');
  state.position=goal;
  const check=(v,m)=>{if(!v)throw Error(m);};
  check(craftItem(state,FIELD_TOOL_IDS[0]).code==='not-enough-materials','new recipe obeys legitimate materials');
  check(compassLeg({x:1,z:1},{x:2,z:-2}).dz===-3,'north in map frame');
  check(surveyBetween({x:1,z:1},{x:3,z:5}).area===15,'inclusive grid');
  check(minutesToMidnight({hour:23,minute:59})===1,'midnight boundary');
  const coast=world.tiles.find(t=>t.terrain==='river');
  check(probeShore(world,coast,[coast]).targets[0].water==='pond','custom pond type');
  check(!probeSoil({...state,position:{x:-9,z:-9}}).length,'no distant field read');
  const legacy=JSON.parse(writeIslandSave(state));
  legacy.state.inventory.wood=10;
  for(const id of FIELD_TOOL_IDS)delete legacy.state.inventory[id];
  const old=readIslandSave(JSON.stringify(legacy));
  check(old?.inventory.wood===10&&FIELD_TOOL_IDS.every(id=>old.inventory[id]===0),'legacy save inventories remain valid');
  Object.assign(state.inventory,{wood:50,stone:40,shell:30});
  state.energy=13; // Eleven normal crafting actions spend one energy each.
  localStorage.setItem(ISLAND_SAVE_KEY,writeIslandSave(state));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
  return covered;
 });
 const load=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});

  const entry=page.locator('[data-island-problem-entry]');
  await entry.getByRole('button',{name:'計算',exact:true}).click();
  await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
  await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
  await page.getByRole('button',{name:/つづきから/}).click();
 };
 await load();
 await button('工作台を開く').click();
 await page.locator('[data-island-service=craft]').click();
 for(const id of ids)await page.locator('[data-island-recipe='+id+']').getByRole('button',{name:'作る'}).click();
 const persisted=await page.evaluate(async()=>{
  const {readIslandSave,ISLAND_SAVE_KEY}=window.islandFieldToolFixture.engine;return readIslandSave(localStorage.getItem(ISLAND_SAVE_KEY)).inventory;
 });
 assert.equal(ids.length,11);
 assert(ids.every(id=>persisted[id]===1));
 assert.deepEqual(['wood','stone','shell'].map(id=>persisted[id]),[29,28,20]);
 await load();
 await button('アイランドノート').click();
 for(const id of ids){
  await page.locator('[data-field-tool='+id+']').click();
  const reading=page.locator('[data-field-reading='+id+']');
  await reading.waitFor();
  assert((await reading.innerText()).trim().length>4);
 }
 const initialSave=await page.evaluate(()=>localStorage.getItem('gakuro-island-save-v1'));
 await page.locator('[data-field-tool=fieldRouteBoard]').click();
 await page.locator('[data-field-reading=fieldRouteBoard] select').selectOption('hall');
 await page.locator('[data-field-route-steps="0"]').waitFor();
 await page.locator('[data-field-reading=fieldRouteBoard] select').selectOption('shop');
 assert(Number(await page.locator('[data-field-route-steps]').getAttribute('data-field-route-steps'))>0);
 await page.locator('[data-field-tool=fieldAbacus]').click();
 await page.locator('[data-field-reading=fieldAbacus] input').fill('10');
 await page.locator('[data-field-needed-answers="3"]').waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('gakuro-island-save-v1')),initialSave,'All readings are read-only');
 await page.locator('[data-field-tool=fieldTape]').click();
 await page.locator('[data-field-mark]').click();
 await page.getByText('1 × 1 = 1', {exact:false}).waitFor();
 for(const id of ids){
  await page.locator('[data-island-item-inspect='+id+']').click();
  await page.locator('[data-island-item-model='+id+'][data-island-item-renderer=ready]').waitFor();
  if(id==='fieldAbacus')await page.screenshot({path:join(output,'island-field-abacus-webgl.png')});
  if(id==='fieldSoilMeter')await page.screenshot({path:join(output,'island-field-soil-meter.png')});
  await page.locator('[data-island-item-preview-close]').click();
 }
 await page.setViewportSize({width:390,height:844});
 await page.locator('[data-field-tool=fieldAbacus]').tap();
 await page.locator('[data-field-reading=fieldAbacus]').scrollIntoViewIfNeeded();
 await page.screenshot({path:join(output,'island-field-abacus-phone.png')});
 await page.locator('[data-field-tool=fieldCompass]').tap();
 await page.locator('[data-field-reading=fieldCompass] select').selectOption('hall');
 await page.locator('[data-field-reading=fieldCompass]').scrollIntoViewIfNeeded();
 await page.screenshot({path:join(output,'island-field-compass-phone.png')});
 assert.deepEqual(errors,[]);
 console.log('PASS: eleven real workshop recipes, costs, saved inventory, eleven readable field actions, eleven WebGL models, phone touch and destination selector.',output);
} finally{await browser?.close();await new Promise(resolve=>server?server.close(resolve):resolve());}
