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
 const cases=[
  {lang:'ja',w:1024,h:760,level:0,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,continue:/つづきから/,home:'マイテント',build:'ビルド',walk:'室内を歩く',wall:'glass-wind-chimes',floor:'shogi-resting-trays',wallName:/軒先の風鈴壁/,floorName:/将棋の駒台模様床/},
  {lang:'en',w:390,h:844,level:1,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,continue:/Continue/,home:'My cottage',build:'Build',walk:'Walk',wall:'accordion-bellows-wall',floor:'drum-pedal-board',wallName:/Accordion bellows wallpaper/,floorName:/Drum pedal board floor/},
  {lang:'hi',w:844,h:390,level:1,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,continue:/つづきから/,home:'マイハウス',build:'ビルド',walk:'へやを あるく',wall:'lighthouse-beam-print',floor:'tidal-slipway-battens',wallName:/うみぎりの とうだいこうかべ/,floorName:/ふなあげばの まるたタイルゆか/},
 ];
 for(const q of cases){
  if(process.env.ISLAND_HOME_FINISH_LANG&&process.env.ISLAND_HOME_FINISH_LANG!==q.lang)continue;
  const {w:width,h:height,level}=q,mode=q.lang==='ja'?'desktop':'fallback';
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:q.lang==='en'?'en-US':'ja-JP'});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(55000);
  const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
  await page.goto(url+'?lang='+q.lang);
  const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
  await card.waitFor();
  await page.evaluate(async ({level,mode})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
   const d=await import('/src/mini-games/gakuro-island/islandHomeDesignData.ts'),f=await import('/src/mini-games/gakuro-island/islandHomeFinishCatalog.ts'),p=await import('/src/mini-games/gakuro-island/islandDesignCanvasData.ts');
   const state=e.createIsland({mode:'real',name:'こもれび島',playerName:'ひなた',seed:'ribbon-river'});
   state.position=h.homeEntrance(state);state.homeLevel=level;
   state.homeFurnishings=[{item:'bench',x:2,z:3,rotation:0}];
   state.inventory.lantern=2;
   localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
   const oldV1={version:1,designs:{wall:f.homeFinish('paper-lattice').pixels(),floor:f.homeFinish('tatami-weave').pixels(),fabric:'2'+p.EMPTY_DESIGN.slice(1)}};
   localStorage.setItem(d.homeDesignKey(state),JSON.stringify(oldV1));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',mode==='fallback'?'low':'normal');
  },{level,mode});
  const choose=async()=>{
   await card.click();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:q.math,exact:true}).click();
   await entry.getByRole('button',{name:q.unit}).first().click();
   await entry.getByRole('button',{name:q.start}).click();
   await page.getByRole('button',{name:q.continue}).click();
  };
  await choose();
  const door=page.locator('[data-island-enter-home]');
  await door.click();
  const home=page.getByRole('dialog',{name:q.home});
  const tap=locator=>mode==='fallback'?locator.tap():locator.click();
  const build=home.getByRole('button',{name:q.build,exact:true});
  await home.waitFor();
  const economy=()=>page.evaluate(()=>{const {coins,inventory}=JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state;return {coins,inventory};});
  const original=await economy();
  const ledger=()=>page.evaluate(async()=>{
   const d=await import('/src/mini-games/gakuro-island/islandHomeDesignData.ts');
   const s=JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state;
   return JSON.parse(localStorage.getItem(d.homeDesignKey(s))).designs;
  });
  const expected=await page.evaluate(async ({wall,floor})=>{
   const f=await import('/src/mini-games/gakuro-island/islandHomeFinishCatalog.ts');
   return {wall:f.homeFinish(wall).pixels(),floor:f.homeFinish(floor).pixels()};
  },q);
  const previous=await ledger();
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
  assert.equal(await catalog.locator('select option').count(),86);
  assert(await catalog.locator('[data-home-finish-apply=paper-lattice]').isDisabled(),'the old v1 wall appears selected and applied');
  const wall=q.wall;
  assert.match(await catalog.locator('option[value='+wall+']').textContent(),q.wallName);
  await catalog.locator('select').selectOption(wall);
  assert.deepEqual(await ledger(),previous,'previews do not overwrite a saved wall before Apply');
  await tap(catalog.locator('[data-home-finish-apply='+wall+']'));
  await tap(catalog.locator('[data-home-finish-target=floor]'));
  assert.equal(await catalog.locator('select option').count(),86);
  const pattern=q.floor;
  assert.match(await catalog.locator('option[value='+pattern+']').textContent(),q.floorName);
  await catalog.locator('select').selectOption(pattern);
  assert.deepEqual(await ledger(),{...previous,wall:expected.wall},'the new wall saved and previewing floor is non-writing');
  await tap(catalog.locator('[data-home-finish-apply='+pattern+']'));
  await home.locator('[data-home-design-status=preset-applied]').waitFor();
  await check();
  assert.deepEqual(await ledger(),{...previous,...expected});
  assert.deepEqual(await economy(),original,'catalog apply is free and does not consume materials');
  await catalog.locator('summary').click();
  await tap(home.getByRole('button',{name:q.walk,exact:true}));
  const screenshot=join(output,'home-finish-'+q.lang+'.png');
  if(mode==='fallback')await page.screenshot({path:screenshot});
  else await home.locator('[data-island-home-renderer=webgl]').screenshot({path:screenshot});
  await tap(page.locator('[data-island-interior=home] > header > button').last());
  await page.reload({waitUntil:'domcontentloaded'});await choose();
  await tap(door);await check();
  assert.deepEqual(await ledger(),{...previous,...expected},'exact wall and floor data plus original fabric survive restart');
  await tap(build);await tap(catalog.locator('summary'));
  await catalog.locator('select').selectOption(wall);
  assert.equal(await catalog.locator('[data-home-finish-apply='+wall+']').isDisabled(),true,'applied wallpaper survives reentry');
  await tap(catalog.locator('[data-home-finish-target=floor]'));
  await catalog.locator('select').selectOption(pattern);
  assert.equal(await catalog.locator('[data-home-finish-apply='+pattern+']').isDisabled(),true,'applied floor survives reentry');
  console.log('PASS',q.lang,mode,'home catalog selection, model, and persistence');
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS JA desktop 3D, EN portrait and HI landscape low-quality touch: actual home, 86 options per surface, apply two, full reload/reopen, inventory unchanged '+output);
}finally{await browser?.close();await vite?.close();}
