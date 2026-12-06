import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[],fallback=process.env.ISLAND_OUTDOOR_2D==='1';
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage',...fallback?['--disable-webgl']:[]]});
 const page=await browser.newPage({viewport:fallback?{width:844,height:390}:{width:390,height:844},hasTouch:true,locale:'ja-JP'});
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
 const placed={...fixture.target,fixture:'flower-planter',rotation:0};
 await choose();await field.waitFor();await scene.locator('canvas').waitFor();
 assert.equal(await scene.getAttribute('data-island-renderer'),fallback?'2d':'webgl');
 assert.equal(await position(),pkey(fixture.bank));
 await open();await target.click();await select('flower-planter');
 assert(await confirm.isEnabled());assert.equal(await energy(),20);await assertSave([],20,8,9);
 await page.screenshot({path:join(output,'outdoor-preview.png')});
 await editor.getByRole('button',{name:'キャンセル',exact:true}).click();assert.equal(await confirm.count(),0);
 await target.click();await editor.getByRole('button',{name:'島の地図に戻る'}).click();
 assert.equal(await editor.count(),0);await page.locator('[data-open-island-outdoor]').click();assert.equal(await confirm.count(),0);
 await target.click();await select('flower-planter');
 await page.evaluate(()=>{
  const original=Storage.prototype.setItem;
  window.qaRestoreOutdoorSave=()=>{Storage.prototype.setItem=original;};
  Storage.prototype.setItem=function(key,value){
   if(key==='gakuro-island-save-v1'&&JSON.parse(value).state.outdoorFixtures?.length)throw new DOMException('QA quota','QuotaExceededError');
   return original.call(this,key,value);
  };
 });
 await confirm.click();await status('設備は変更していません');
 assert.equal(await energy(),20);assert(await confirm.isEnabled());await assertSave([],20,8,9);
 await page.evaluate(()=>window.qaRestoreOutdoorSave());
 await confirm.click();await status('屋外設備を設置しました');await assertSave([placed],19,6,8);
 assert.equal(await confirm.count(),0);
 await target.click();assert.equal(await editor.locator('[data-outdoor-tool=flower-planter]').count(),0,'no duplicate placement');
 assert(await editor.getByText('プレビューの向き').count());
 await page.screenshot({path:join(output,'outdoor-placed-map.png')});
 await confirm.click();await status('設備を90°回しました');await assertSave([{...placed,rotation:1}],18,6,8);
 await close();
 if(!fallback)await page.waitForFunction(()=>document.querySelector('[data-island-scene] .gi-scene-host')?.dataset.islandOutdoorReady==='flower-planter');
 else await scene.locator('canvas[data-island-outdoor-2d="1"]').waitFor();
 await page.screenshot({path:join(output,'outdoor-in-world.png')});
 await hit();assert.equal(await position(),pkey(fixture.bank),'arrow collision');
 await page.keyboard.down(wasd);await page.waitForTimeout(450);await page.keyboard.up(wasd);
 assert.equal(await position(),pkey(fixture.bank),'continuous collision');
 await page.reload();await choose();await field.waitFor();
 assert.equal(await position(),pkey(fixture.bank));await assertSave([{...placed,rotation:1}],18,6,8);
 await map();await page.locator('[data-open-island-paths]').click();
 await page.locator('[data-path-target="'+pkey(fixture.target)+'"]').click();
 assert(await page.locator('[data-path-confirm]').isDisabled());await page.getByText('屋外設備には道を敷けません。').waitFor();
 await close();await map();await page.locator('[data-open-island-ponds]').click();
 assert.equal(await page.locator('[data-pond-choice="'+fixture.direction+'"]').count(),0,'existing fixture protects against digging');
 await close();await open();await target.click();await select('remove');
 await confirm.click();await status('屋外設備を撤去しました');await assertSave([],17,6,8);
 await close();
 if(!fallback)await page.waitForFunction(()=>!document.querySelector('[data-island-scene] .gi-scene-host')?.hasAttribute('data-island-outdoor-fixtures'));
 else await scene.locator('canvas[data-island-outdoor-2d]').waitFor({state:'detached'});
 await hit();assert.equal(await position(),pkey(fixture.target),'removed ground traversable');
 await page.keyboard.press(['ArrowDown','ArrowLeft','ArrowUp','ArrowRight'][fixture.direction]);
 assert.equal(await position(),pkey(fixture.bank));
 await map();await page.locator('[data-open-island-ponds]').click();
 await page.locator('[data-pond-choice="'+fixture.direction+'"]').click();await page.locator('[data-pond-confirm]').click();
 await page.getByText('小さな池を掘りました。').waitFor();
 await close();await open();await target.click();assert(await confirm.isDisabled());
 assert.equal(await editor.locator('[data-outdoor-failure=occupied]').count(),1);
 assert.equal((await save()).customPonds.length,1);await assertSave([],16,6,8);
 assert.deepEqual(errors,[]);
 console.log('PASS real Gakuro Island outdoor editor: legacy v1, cancel/back, storage failure, place/rotate/reload/remove, collision, mutual pond and path conflict: '+output+', renderer '+await scene.getAttribute('data-island-renderer'));
}finally{await browser?.close();await vite?.close();}
