import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[],fallback=process.env.ISLAND_OUTDOOR_HISTORY_2D==='1';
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
  const world=e.getIslandForState(state);
  for(const bank of world.tiles){
   if(!e.canWalk(world,bank))continue;
   for(const [direction,[dx,dz]] of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
    const target={x:bank.x+dx,z:bank.z+dz},before={...state,position:bank};
    if(x.applyIslandOutdoorEdit(before,{kind:'place',point:target,fixture:'flower-planter'}).code!=='placed'||
      p.editIslandPond(before,[],target,'dig').code!=='dug')continue;
    state.position={x:bank.x,z:bank.z};
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {bank:state.position,target,direction,width:world.width,height:world.height};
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
 const undo=editor.locator('[data-outdoor-undo]'),redo=editor.locator('[data-outdoor-redo]');
 const assertControls=async(u,r)=>{assert.equal(await undo.isEnabled(),u);assert.equal(await redo.isEnabled(),r);};
 const rotated={...placed,rotation:1};
 const out=path=>page.screenshot({path:join(output,path)});
 await choose();await field.waitFor();await scene.locator('canvas').waitFor();
 assert.equal(await scene.getAttribute('data-island-renderer'),fallback?'2d':'webgl');
 assert.equal(await position(),pkey(fixture.bank));
 await open();await assertControls(false,false);
 await target.click();await select('flower-planter');await assertControls(false,false);
 assert(await confirm.isEnabled());await assertSave([],20,8,9);
 await editor.getByRole('button',{name:'キャンセル',exact:true}).click();await assertControls(false,false);
 await target.click();await select('flower-planter');
 await confirm.click();await status('設備を設置しました');await assertSave([placed],19,6,8);
 await assertControls(true,false);
 await target.click();await confirm.click();await status('90°回しました');await assertSave([rotated],18,6,8);
 await undo.click();await status('元に戻しました');await assertSave([placed],19,6,8);
 assert.equal(await confirm.count(),0,'successful replay clears the candidate preview');
 await assertControls(true,true);
 await redo.click();await status('やり直しました');await assertSave([rotated],18,6,8);
 await target.click();await select('remove');await confirm.click();await status('設備を撤去しました');await assertSave([],17,6,8);
 await close();await hit();assert.equal(await position(),pkey(fixture.target));
 await open();await undo.click();await status('選んだマスの隣に移動');
 await assertSave([],17,6,8);await assertControls(true,false);
 await out('outdoor-restore-current-tile-refused.png');
 await close();await page.keyboard.press(['ArrowDown','ArrowLeft','ArrowUp','ArrowRight'][fixture.direction]);
 assert.equal(await position(),pkey(fixture.bank));
 await open();await page.evaluate(()=>{
  const original=Storage.prototype.setItem;
  window.qaRestoreOutdoorHistorySave=()=>{Storage.prototype.setItem=original;};
  Storage.prototype.setItem=function(key,value){
   if(key==='gakuro-island-save-v1'&&JSON.parse(value).state.outdoorFixtures?.length)throw new DOMException('QA quota','QuotaExceededError');
   return original.call(this,key,value);
  };
 });
 await undo.click();await status('設備は変更していません');await assertSave([],17,6,8);
 assert.equal(await energy(),17);await assertControls(true,false);
 await page.evaluate(()=>window.qaRestoreOutdoorHistorySave());
 await undo.click();await status('元に戻しました');await assertSave([rotated],18,6,8);await assertControls(true,true);
 const after=await editor.getByRole('img').evaluate((canvas,{target:{x,z},width,height})=>Array.from(canvas.getContext('2d').getImageData(
  Math.floor(canvas.width*(x+.5)/width),Math.floor(canvas.height*(z+.5)/height),1,1).data),fixture);
 assert.deepEqual(after,[118,83,62,255],'the saved fixture is drawn on the map after undo');
 await out('outdoor-history-undo-restored-map.png');
 await close();await hit();assert.equal(await position(),pkey(fixture.bank),'restored fixture blocks arrows');
 await page.keyboard.down(wasd);await page.waitForTimeout(450);await page.keyboard.up(wasd);
 assert.equal(await position(),pkey(fixture.bank),'restored fixture blocks continuous walking');
 await out('outdoor-history-restored-world.png');
 await open();await redo.click();await status('やり直しました');await assertSave([],17,6,8);
 await undo.click();await status('元に戻しました');await assertSave([rotated],18,6,8);
 await undo.click();await status('元に戻しました');await assertSave([placed],19,6,8);
 await undo.click();await status('元に戻しました');await assertSave([],20,8,9);await assertControls(false,true);
 await redo.click();await status('やり直しました');await assertSave([placed],19,6,8);
 await page.reload();await choose();await field.waitFor();
 assert.equal(await position(),pkey(fixture.bank));await assertSave([placed],19,6,8);
 await open();await assertControls(false,false);
 await out('outdoor-history-empty-after-reload.png');
 assert.deepEqual(errors,[]);
 console.log('PASS real Island outdoor undo/redo: old v1, placement/rotation/removal, exact refunds, blocked restore, save failure, collision, map refresh, reload reset: '+output+', renderer '+await scene.getAttribute('data-island-renderer'));
}finally{await browser?.close();await vite?.close();}
