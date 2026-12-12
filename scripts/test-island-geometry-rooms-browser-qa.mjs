import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const temp=await mkdtemp(join(tmpdir(),'island-geometry-browser-'));
const route='/island-geometry-qa',shots=process.env.QA_OUTPUT;
if(shots)await mkdir(shots,{recursive:true});
const light=process.env.QA_ISLAND_LIGHT==='1',hero='magic-minato';
const ids=['tomatoSalad','wood','shell','islandRice','freshGinger','island-cicada-shell'];
let browser,vite;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(temp,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-geometry-fixture',configureServer(s){
   s.middlewares.use(route,async(_req,res)=>{res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const context=await browser.newContext({viewport:light?{width:390,height:844}:{width:1080,height:730},hasTouch:light,locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],badModels=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',res=>{if(res.status()>=400&&/\/models\/(?:gakuro-island|sports-wardrobe)\//.test(res.url()))badModels.push(new URL(res.url()).pathname);});
 page.setDefaultTimeout(65000);
 await page.clock.setFixedTime(new Date('2026-12-12T10:30:00+09:00'));
 const url='http://127.0.0.1:'+vite.httpServer.address().port+route+'?lang=ja';
 await page.goto(url);
 await page.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor();
 const seed=await page.evaluate(async ({hero,light,ids})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const state=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero});
  const world=e.getIslandForState(state);
  const pos=e.islandFacilityDoor(world,'facility-greenhouse');
  if(!pos)throw Error('expected legacy greenhouse door in synthetic save');
  state.position=pos;state.greenhouse={version:1,day:e.getConditions(state).day,plants:{},watered:{}};
  state.clothesWardrobe={version:1,revision:1,owned:['greenhouseSmock'],wear:'greenhouseSmock'};
  state.salonStyle={version:1,revision:1,look:{shape:'clip',tone:'mint',style:'bob',dye:true}};
  for(const k of ids){if(!Object.hasOwn(e.ISLAND_ITEMS,k))throw Error(k);state.inventory[k]=1;}
  localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2',light?'low':'normal');
  return {key:e.ISLAND_SAVE_KEY,position:pos};
 },{hero,light,ids});
 const press=l=>light?l.tap():l.click();
 const begin=async()=>{
  await press(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const p=page.locator('[data-island-problem-entry]');
  await press(p.getByRole('button',{name:'計算',exact:true}));
  await press(p.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
  await press(p.getByRole('button',{name:'この条件で開始',exact:true}));
  await press(page.getByRole('button',{name:/つづきから/}));
  await page.locator('[data-island-phase=field]').waitFor();
 };
 const read=()=>page.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key)).state;return {avatar:s.avatar,position:s.position,salonStyle:s.salonStyle,wardrobe:s.clothesWardrobe,inventory:s.inventory,coins:s.coins,greenhouse:s.greenhouse};},seed.key);
 await begin();
 const before=await read();assert.deepEqual(before.position,seed.position);assert.equal(before.avatar,hero);
 assert.equal(before.wardrobe.wear,'greenhouseSmock');assert.equal(before.salonStyle.look.style,'bob');assert.equal(before.salonStyle.look.tone,'mint');
 const outside=page.locator('[data-island-hero-ready="'+hero+'"]');
 if(!light){
  await outside.waitFor();
  if(shots)await outside.locator('canvas').first().screenshot({path:join(shots,'island-field-minato-ja.png'),animations:'disabled'});
 }
 const entrance=page.locator('[data-island-facility-entry="facility-greenhouse"]');
 await press(entrance);
 const greenhouse=page.locator('[data-greenhouse-renderer][data-island-room-avatar="'+hero+'"]');
 if(light){
  await greenhouse.and(page.locator('[data-greenhouse-renderer="2d"]')).waitFor();
  const portrait=greenhouse.locator('image[href$="/models/protagonists/'+hero+'.png"]');
  await portrait.waitFor({state:'attached'});
  assert.equal(await greenhouse.locator('canvas').count(),0);
  console.log('PASS real greenhouse entry on phone layout: chosen protagonist PNG in lightweight 2D, not a claim of 3D there.');
 }else{
  const selected=greenhouse.and(page.locator('[data-greenhouse-renderer="webgl"]')).locator('.island-greenhouse-webgl[data-island-room-avatar-style="model"][data-room-garment-render="model"][data-room-look="greenhouseSmock"][data-room-salon-render="model"][data-room-hair="clip-mint"][data-room-hair-style="bob"]');
  await greenhouse.waitFor();
  try{await selected.waitFor({timeout:22000});}
  catch(e){
   const shown=await greenhouse.evaluate(el=>({
    attrs:Object.fromEntries([...el.attributes].map(a=>[a.name,a.value])),
    stage:Object.fromEntries([...(el.querySelector('.island-greenhouse-webgl')?.attributes??[])].map(a=>[a.name,a.value])),
    canvas:[...el.querySelectorAll('canvas')].map(c=>({width:c.width,height:c.height})),
   }));
   console.error('GREENHOUSE DIAGNOSTIC',JSON.stringify({shown,badModels,errors}));
   if(shots)await greenhouse.screenshot({path:join(shots,'island-greenhouse-diagnostic-ja.png'),animations:'disabled'});
   throw e;
  }
  if(shots)await greenhouse.screenshot({path:join(shots,'island-greenhouse-minato-ja.png'),animations:'disabled'});
  console.log('PASS real greenhouse entry: same map protagonist, generated tailored mesh, semantic model hair, exact bob shape and mint tone, active WebGL.');
 }
 await press(page.locator('header[data-facility-header]').getByRole('button',{name:'外へ出る'}));
 await greenhouse.waitFor({state:'detached'});
 if(!light)await outside.waitFor();
 assert.deepEqual(await read(),before,'entering and exiting must not change hero, indoor state, inventory, save selection or outside approach');
 await press(page.getByRole('button',{name:'アイランドノート',exact:true}));
 if(light){
  assert.equal(await page.locator('[data-island-item-inspect]').count(),0);
 }else{
  // Same production inventory view, one actual GLB and meshes generated from every selected category.
  for(const id of ids){
   await press(page.locator('[data-island-item-inspect="'+id+'"]'));
   const selected=page.locator('[data-island-item-model="'+id+'"][data-island-item-renderer="ready"]');
   await selected.waitFor();assert.equal(await selected.locator('canvas').count(),1);
  }
  await page.locator('[data-island-item-set-angle="0"]').waitFor();
  const selected=page.locator('[data-island-item-model][data-island-item-renderer="ready"] canvas');
  const digest=b=>createHash('sha256').update(b).digest('hex');
  const front=digest(await selected.screenshot());
  await press(page.locator('[data-island-item-set-angle="1"]'));
  await page.locator('[data-island-item-angle="1"]').waitFor();
  assert.notEqual(digest(await selected.screenshot()),front,'real pixel shape must change when the model rotates');
  console.log('PASS inventory route and real WebGL for '+ids.join(', ')+': ready canvas and visible angle change.');
 }
 assert.deepEqual(await read(),before,'previewing inventory must not change saveable game contents');
 // Linked exact model requests must succeed rather than silently using a portrait/fallback.
 assert.deepEqual(badModels,[]);
 assert.deepEqual(errors,[]);
}finally{await browser?.close();await vite?.close();await rm(temp,{recursive:true,force:true});}
