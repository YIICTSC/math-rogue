import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[],fallback=process.env.ISLAND_BRIDGE_2D==='1';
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
  const b=await import('/src/mini-games/gakuro-island/islandBridgePreview.ts');
  const state=e.createIsland({seed:'bridge-preview-4',name:'きのはし島',playerName:'旅人',mode:'real'});
  state.inventory.wood=6;state.inventory.stone=3;state.energy=20;state.coins=17;state.fishLog.suzuki=2;
  const world=e.getIsland(state.seed);
  for(const start of world.tiles){
   const end={x:start.x+4,z:start.z},test=b.previewIslandBridge({...state,position:start},start,end);
   if(test.code!=='preview')continue;
   state.position={x:start.x,z:start.z};
   const legacy=JSON.parse(e.writeIslandSave(state));
   delete legacy.state.customBridges;delete legacy.state.bambooExpedition;
   localStorage.setItem(e.ISLAND_SAVE_KEY,JSON.stringify(legacy));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
   return {start:state.position,end,water:test.water};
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
 const editor=page.getByRole('dialog',{name:'橋づくり'}),open=async()=>{
  await button('島の地図').click();await page.locator('[data-open-island-bridges]').click();
 };
 const pkey=p=>p.x+','+p.z;
 const undo=editor.locator('[data-bridge-undo]'),redo=editor.locator('[data-bridge-redo]');
 const assertSave=async(n,wood,stone)=>{
  const s=await save();
  assert.deepEqual({n:s.customBridges.length,wood:s.inventory.wood,stone:s.inventory.stone,coins:s.coins,fish:s.fishLog.suzuki},
   {n,wood,stone,coins:17,fish:2});
  assert(!('bridgeHistory' in s));
 };
 await choose();await field.waitFor();
 await scene.locator('canvas').waitFor();
 assert.equal(await scene.getAttribute('data-island-renderer'),fallback?'2d':'webgl');
 assert.equal(await position(),pkey(fixture.start));assert.equal(await energy(),20);
 await page.keyboard.press('ArrowRight');assert.equal(await position(),pkey(fixture.start),'river before build');
 await open();assert(await undo.isDisabled()&&await redo.isDisabled());
 await editor.locator('[data-bridge-site]').filter({hasText:'東'}).click();
 assert.equal(await energy(),20);await assertSave(0,6,3);
 await editor.locator('[data-bridge-confirm]').click();
 assert.equal(await energy(),16);await assertSave(1,0,0);
 assert.equal(await editor.locator('[data-bridge-confirm]').count(),0,'preview clears only on success');
 assert(await undo.isEnabled()&&await redo.isDisabled());
 await button('閉じる').click();
 await page.keyboard.press('ArrowRight');assert.equal(await position(),pkey(fixture.water[0]));
 await open();await undo.click();await editor.getByRole('status').filter({hasText:'橋の上では撤去できません'}).waitFor();
 assert.equal(await energy(),16);await assertSave(1,0,0);assert(await undo.isEnabled()&&await redo.isDisabled());
 await page.screenshot({path:join(output,'bridge-on-span-refused.png')});
 await button('閉じる').click();
 for(let i=0;i<3;i++)await page.keyboard.press('ArrowRight');
 assert.equal(await position(),pkey(fixture.end),'opposite bank');
 await open();
 const snapshot=await page.evaluate(()=>localStorage.getItem('gakuro-island-save-v1'));
 await page.evaluate(()=>{
  const original=Storage.prototype.setItem;
  window.qaRestoreBridgeSave=()=>{Storage.prototype.setItem=original;};
  Storage.prototype.setItem=function(key,value){
   if(key==='gakuro-island-save-v1'&&JSON.parse(value).state.customBridges.length===0)throw new DOMException('test quota','QuotaExceededError');
   return original.call(this,key,value);
  };
 });
 await undo.click();await editor.getByRole('status').filter({hasText:'橋と履歴は変更していません'}).waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('gakuro-island-save-v1')),snapshot);
 assert.equal(await energy(),16);assert(await undo.isEnabled()&&await redo.isDisabled());
 await page.evaluate(()=>window.qaRestoreBridgeSave());
 await undo.click();await editor.getByRole('status').filter({hasText:'元に戻しました'}).waitFor();
 assert.equal(await energy(),20);await assertSave(0,6,3);
 assert(await undo.isDisabled()&&await redo.isEnabled());
 await page.screenshot({path:join(output,'bridge-opposite-bank-undone.png')});
 await button('閉じる').click();
 await page.keyboard.press('ArrowLeft');assert.equal(await position(),pkey(fixture.end),'collision returns after undo');
 await open();await redo.click();assert.equal(await energy(),16);await assertSave(1,0,0);
 assert(await undo.isEnabled()&&await redo.isDisabled());
 await editor.locator('[data-bridge-remove]').click();await editor.locator('[data-bridge-remove-confirm]').click();
 assert.equal(await energy(),15);await assertSave(0,0,0);
 await undo.click();assert.equal(await energy(),16);await assertSave(1,0,0);
 await redo.click();assert.equal(await energy(),15);await assertSave(0,0,0);
 await undo.click();assert.equal(await energy(),16);await assertSave(1,0,0);
 await page.reload();await choose();await field.waitFor();
 assert.equal(await position(),pkey(fixture.end));assert.equal(await energy(),16);await assertSave(1,0,0);
 await open();assert(await undo.isDisabled()&&await redo.isDisabled(),'session-only history discarded on re-entry');
 await page.screenshot({path:join(output,'bridge-saved-history-reset.png')});
 assert.deepEqual(errors,[]);console.log('PASS actual Island bridge undo/redo: old save, frozen bridge on span, both banks, affordability, quota rollback, unrelated progress and reentry: '+output+', renderer '+await scene.getAttribute('data-island-renderer'));
}finally{await browser?.close();await vite?.close();}
