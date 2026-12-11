import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[],fallback=process.env.ISLAND_OUTDOOR_2D==='1',waveTwo=process.env.ISLAND_OUTDOOR_WAVE_TWO==='1';
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1',...fallback?['--disable-webgl']:[]]});
 const page=await browser.newPage({viewport:fallback?{width:390,height:844}:{width:1060,height:780},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');

 const fixture=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const x=await import('/src/mini-games/gakuro-island/islandOutdoorEdit.ts');
  const p=await import('/src/mini-games/gakuro-island/islandPondTopology.ts');
  const state=e.createIsland({seed:'bridge-save-6',name:'こもれび島',playerName:'旅人',mode:'real'});
  state.inventory.wood=8;state.inventory.stone=9;state.energy=20;state.coins=21;state.fishLog.suzuki=2;
  const world=e.getIsland(state.seed);
  for(const bank of world.tiles){
   if(!e.canWalk(world,bank))continue;
   for(const [direction,[dx,dz]] of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
    const target={x:bank.x+dx,z:bank.z+dz},before={...state,position:bank};
    if(x.applyIslandOutdoorEdit(before,{kind:'place',point:target,fixture:'flower-planter'}).code!=='placed'||
      p.editIslandPond(before,[],target,'dig').code!=='dug')continue;
    state.position={x:bank.x,z:bank.z};
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {bank:state.position,target,direction};
   }
  }
  return null;
 });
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
 const assertSave=async(fixtures,e,wood,stone)=>{
  const s=await save();
  assert.deepEqual({fixtures:s.outdoorFixtures??[],e:s.energy,wood:s.inventory.wood,stone:s.inventory.stone,coins:s.coins,fish:s.fishLog.suzuki},
   {fixtures,e,wood,stone,coins:21,fish:2});
 };
 const editor=page.getByRole('dialog',{name:'屋外設備'});
 const map=()=>button('島の地図').click();
 const open=async()=>{await map();await page.locator('[data-open-island-outdoor]').click();};
 const close=async()=>{await button('閉じる').click();};
 const target=editor.locator('[data-outdoor-tile="'+fixture.direction+'"]');
 const confirm=editor.locator('[data-outdoor-confirm]');
 const pkey=p=>p.x+','+p.z;
 const onward=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][fixture.direction];
 const wasd=['w','d','s','a'][fixture.direction];
 const hit=()=>page.keyboard.press(onward);
 const select=(tool)=>editor.locator('[data-outdoor-tool="'+tool+'"]').click();
 const status=(label)=>editor.getByRole('status').filter({hasText:label}).waitFor();
 const id=waveTwo?(fallback?'festival-popcorn-cart':'garden-weather-vane'):(fallback?'harvest-cart':'courtyard-gate');
 const placed={...fixture.target,fixture:id,rotation:0};
 await choose();await field.waitFor();await scene.locator('canvas').waitFor();
 assert.equal(await scene.getAttribute('data-island-renderer'),fallback?'2d':'webgl');
 assert.equal(await position(),pkey(fixture.bank));
 await open();
 const gesture=(loc)=>fallback?loc.tap():loc.click();
 await gesture(target);
 const theme=editor.locator('[data-outdoor-theme]');
 assert.equal(await theme.locator('option:not(:disabled)').count(),20);
 await theme.selectOption(id);
 assert(await confirm.isEnabled());
 await assertSave([],20,8,9);
 await gesture(confirm);await status('屋外設備を設置しました');
 const wood=waveTwo?(fallback?3:5):(fallback?3:4),stone=waveTwo?6:8;
 await assertSave([placed],19,wood,stone);
 await gesture(target);
 assert.equal(await editor.locator('[data-outdoor-theme]').count(),0);
 await gesture(confirm);await status('設備を90°回しました');await assertSave([{...placed,rotation:1}],18,wood,stone);
 await close();
 if(!fallback)await scene.locator('[data-island-outdoor-themed='+id+']').waitFor();
 else await scene.locator('canvas[data-island-outdoor-2d="1"]').waitFor();
 const out=join(output,(waveTwo?'wave2-':'')+(fallback?'outdoor-themed-phone.png':'outdoor-themed-pc.png'));
 if(!fallback)await scene.locator('canvas').screenshot({path:out});
 else await page.screenshot({path:out});
 await hit();assert.equal(await position(),pkey(fixture.bank),'new item collision');
 await page.reload();await choose();await field.waitFor();await assertSave([{...placed,rotation:1}],18,wood,stone);
 await open();await gesture(target);await select('remove');
 await gesture(confirm);await status('屋外設備を撤去しました');
 await assertSave([],17,wood,stone);
 assert.deepEqual(errors,[]);
 console.log('PASS twenty themed catalog entries; actual '+id+' place, rotate, reload, remove, resources and collision; '+out);
}finally{await browser?.close();await vite?.close();}
