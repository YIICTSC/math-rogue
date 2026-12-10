import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.ISLAND_HOME_SCREENSHOTS?resolve(process.env.ISLAND_HOME_SCREENSHOTS):await mkdtemp(join(tmpdir(),'gakuro-island-tent-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 for(const [mode,width,height,level] of [['desktop',1024,760,0],['fallback',390,844,1]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'ja-JP'});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(55000);
  const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
  await page.goto(url);
  const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
  await card.waitFor();
  const before=await page.evaluate(async ({level,mode})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
   const state=e.createIsland({mode:'real',name:'こもれび島',playerName:'ひなた',seed:'ribbon-river'});
   state.position=h.homeEntrance(state);state.homeLevel=level;
   state.homeFurnishings=[{item:'bench',x:2,z:3,rotation:0}];
   state.inventory.lantern=2;
   localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',mode==='fallback'?'low':'normal');
   return {energy:state.energy,position:state.position.x+','+state.position.z};
  },{level,mode});
  const choose=async()=>{
   await card.click();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
   await page.getByRole('button',{name:/つづきから/}).click();
  };
  await choose();
  const button=(name)=>page.getByRole('button',{name,exact:true});
  const door=page.locator('[data-island-enter-home]');
  await door.click();
  const home=page.getByRole('dialog',{name:level?'マイハウス':'マイテント'});
  const room=home.locator('.island-home');
  const tap=locator=>mode==='fallback'?locator.tap():locator.click();
  const build=home.getByRole('button',{name:'ビルド',exact:true});
  await home.waitFor();
  const original=await page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state.inventory);
  const check=async()=>{
   if(mode==='fallback'){
    await home.locator('[data-home-wall-design]').waitFor();
    assert(await home.locator('[data-home-floor-design]').count()>0);
   }else{
    await home.locator('[data-island-home-renderer=webgl][data-home-design-surfaces*="floor"][data-home-design-surfaces*="wall"] canvas').waitFor();
   }
  };
  await tap(build);
  const catalog=home.locator('[data-home-finish-catalog]');
  await tap(catalog.locator('summary'));
  assert.equal(await catalog.locator('select option').count(),36);
  const wall=mode==='fallback'?'tramway-route-wall':'plum-byobu';
  await catalog.locator('select').selectOption(wall);
  await tap(catalog.locator('[data-home-finish-apply='+wall+']'));
  await tap(catalog.locator('[data-home-finish-target=floor]'));
  assert.equal(await catalog.locator('select option').count(),36);
  const pattern=mode==='fallback'?'station-platform':'bamboo-strip-mat';
  await catalog.locator('select').selectOption(pattern);
  await tap(catalog.locator('[data-home-finish-apply='+pattern+']'));
  await home.locator('[data-home-design-status=preset-applied]').waitFor();
  await check();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state.inventory),original);
  await catalog.locator('summary').click();
  await tap(home.getByRole('button',{name:'室内を歩く',exact:true}));
  const screenshot=join(output,'home-finish-'+mode+'.png');
  if(mode==='fallback')await page.screenshot({path:screenshot});
  else await home.locator('[data-island-home-renderer=webgl]').screenshot({path:screenshot});
  await tap(page.locator('[data-island-interior=home] > header > button').last());
  await door.click();await check();
  await tap(build);await tap(catalog.locator('summary'));
  await catalog.locator('select').selectOption(wall);
  assert.equal(await catalog.locator('[data-home-finish-apply='+wall+']').isDisabled(),true,'applied wallpaper survives reentry');
  await tap(catalog.locator('[data-home-finish-target=floor]'));
  await catalog.locator('select').selectOption(pattern);
  assert.equal(await catalog.locator('[data-home-finish-apply='+pattern+']').isDisabled(),true,'applied floor survives reentry');
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS desktop 3D and portrait low-quality touch: actual home, 72 catalog options, apply two, exit/reopen, inventory unchanged '+output);
}finally{await browser?.close();await vite?.close();}
