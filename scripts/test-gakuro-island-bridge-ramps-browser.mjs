import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[],ramps=[],failed=[],mode=process.env.ISLAND_RAMP_MODE??'normal',fallback=mode==='2d';
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage',...fallback?['--disable-webgl']:[]]});
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 const asset=/island-bridge-shore-threshold[.]glb(?:[?].*)?$/;
 page.on('request',r=>{if(asset.test(r.url()))ramps.push(r.url());});
 page.on('requestfailed',r=>{if(asset.test(r.url()))failed.push(r.failure()?.errorText);});
 let release=()=>{};
 const gate=new Promise(resolve=>{release=resolve;});
 if(mode==='404'||mode==='abort')await page.route(asset,async route=>{
  if(mode==='404')await route.fulfill({status:404,body:'missing'});
  else {await gate;await route.continue().catch(()=>{});}
 });
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');

 await page.evaluate(async()=>{
  const {bridgeRampEndpoints}=await import('/src/mini-games/gakuro-island/islandBridgeRamps3d.ts');
  for(const axis of ['x','z'])for(let n=1;n<=4;n++){
   const k=(v)=>axis==='x'?v+',1':'1,'+v;
   const keys=Object.fromEntries(Array.from({length:n},(_,i)=>[k(i+1),axis]));
   const get=(x,z)=>keys[x+','+z]?'bridge':(axis==='x'?x===0:z===0)?'sand':'grass';
   if(bridgeRampEndpoints({},get).length!==0)throw Error('Natural bridge contributes no ramps');
   const ends=bridgeRampEndpoints(keys,get);
   if(ends.length!==2||ends[0].y!==.055||ends[1].y!==.115)throw Error('Invalid endpoints');
   for(const [i,p] of ends.entries()){
    const rot=axis==='x'?Math.sin(p.yaw):Math.cos(p.yaw);
    if(Math.abs(rot-(i===0?1:-1))>1e-6||Math.abs(.219-(p.y+.104*p.scaleY))>1e-6)throw Error('Ramp points away from river');
   }
  }
 });
 const fixture=await page.evaluate(async(mode)=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const b=await import('/src/mini-games/gakuro-island/islandBridgePreview.ts');
  const state=e.createIsland({seed:'bridge-preview-4',name:'きのはし島',playerName:'旅人',mode:'real'});
  state.inventory.wood=mode==='normal'?12:6;state.inventory.stone=mode==='normal'?6:3;state.energy=20;
  const world=e.getIsland(state.seed);
  for(const start of world.tiles){
   const end={x:start.x+4,z:start.z},test=b.previewIslandBridge({...state,position:start},start,end);
   if(test.code!=='preview')continue;
   state.position={x:start.x,z:start.z};
   localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',mode==='low'?'low':'normal');
   return {start:state.position,end,water:test.water};
  }
  return null;
 },mode);
 assert(fixture);
 await page.reload();
 const choose=async()=>{
  await card.click();
  const entry=page.locator('[data-island-problem-entry]');
  await entry.getByRole('button',{name:'計算',exact:true}).click();
  await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
  await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
  await page.getByRole('button',{name:/つづきから/}).click();
 };
 const field=page.locator('[data-island-phase=field]'),scene=page.locator('[data-island-scene]');
 const position=()=>field.getAttribute('data-island-position');
 const energy=()=>field.getAttribute('data-island-energy').then(Number);
 const save=()=>page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  return e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
 });
 const editor=page.getByRole('dialog',{name:'橋づくり'}),open=async()=>{
  await button('島の地図').click();await page.locator('[data-open-island-bridges]').click();
 };
 const pkey=p=>p.x+','+p.z;
 await choose();await field.waitFor();
 await scene.locator('canvas').waitFor();
 assert.equal(await scene.getAttribute('data-island-renderer'),fallback?'2d':'webgl');
 assert.equal(ramps.length,0,'no asset fetch for only natural bridges');
 assert.equal(await position(),pkey(fixture.start));assert.equal(await energy(),20);
 await page.keyboard.press('ArrowRight');assert.equal(await position(),pkey(fixture.start),'river before build');
 await open();await editor.locator('[data-bridge-site]').filter({hasText:'東'}).click();
 assert.equal(await energy(),20);assert.equal((await save()).customBridges.length,0);
 assert.equal(ramps.length,0,'preview only never fetches');
 await editor.locator('[data-bridge-confirm]').click();
 assert.equal(await energy(),16);
 const first=await save();
 assert.deepEqual({n:first.customBridges.length,wood:first.inventory.wood,stone:first.inventory.stone},{n:1,wood:mode==='normal'?6:0,stone:mode==='normal'?3:0});
 await button('閉じる').click();
 await scene.locator('canvas').waitFor();
 const ends=scene.locator('[data-island-bridge-ramps="2"]');
 if(mode==='normal'){
  await ends.waitFor();assert.equal(ramps.length,1,'both banks share one request');
  await page.screenshot({path:join(output,'island-bridge-ramp-portrait.png')});
 }else if(mode==='404'||mode==='abort'){
  for(let i=0;i<40&&ramps.length<1;i++)await page.waitForTimeout(50);
  assert.equal(ramps.length,1);assert.equal(await ends.count(),0);
 }else {assert.equal(ramps.length,0);assert.equal(await ends.count(),0);}
 await page.keyboard.press('ArrowRight');assert.equal(await position(),pkey(fixture.water[0]));
 await open();assert.equal(await editor.locator('[data-bridge-remove]').count(),0,'cannot remove under player');
 await button('閉じる').click();
 if(mode==='normal'){
  await page.setViewportSize({width:844,height:390});
  await page.screenshot({path:join(output,'island-bridge-ramp-landscape.png')});
 }
 for(let i=0;i<3;i++)await page.keyboard.press('ArrowRight');
 assert.equal(await position(),pkey(fixture.end),'reach opposite bank');
 await open();await editor.locator('[data-bridge-remove]').click();await editor.locator('[data-bridge-remove-confirm]').click();
 assert.equal(await energy(),15);assert.equal((await save()).customBridges.length,0);
 await button('閉じる').click();
 await ends.waitFor({state:'detached'});
 await page.keyboard.press('ArrowLeft');assert.equal(await position(),pkey(fixture.end),'restored river collision');
 if(mode==='abort'){
  for(let i=0;i<40&&failed.length<1;i++)await page.waitForTimeout(50);
  assert.ok(failed.some(e=>/ABORT/i.test(e??'')),'the final bridge removing aborts its unfinished download');
  release();
 }
 if(mode==='normal'){
  await open();await editor.locator('[data-bridge-site]').filter({hasText:'西'}).click();
  await editor.locator('[data-bridge-confirm]').click();await button('閉じる').click();
  await ends.waitFor();
  assert.equal(ramps.length,1,'rebuild from the opposite shore reuses the same GLB bytes');
 }
 await button('島のタイトルへ').click();await scene.waitFor({state:'detached'});
 assert.deepEqual(errors,[]);console.log('PASS ramps '+mode+' Requests: '+ramps.length+' Screenshot directory: '+output);
}finally{await browser?.close();await vite?.close();}
