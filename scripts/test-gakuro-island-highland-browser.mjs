import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[],fallback=process.env.ISLAND_HIGHLAND_2D==='1';
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1',...fallback?['--disable-webgl']:[]]});
 const page=await browser.newPage({viewport:fallback?{width:844,height:390}:{width:390,height:844},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');

 const fixture=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const x=await import('/src/mini-games/gakuro-island/islandHighlandEdit.ts');
  const seed='bridge-save-6',world=e.getIsland(seed),state=e.createIsland({seed,name:'こもれび島',playerName:'旅人',mode:'real'});
  state.inventory.wood=8;state.inventory.stone=9;state.energy=20;state.coins=21;
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  for(const bank of world.tiles){
    if(!e.canWalk(world,bank))continue;
    const position={x:bank.x,z:bank.z},before={...state,position};
    const candidates=dirs.map(([dx,dz],direction)=>{
      const point={x:bank.x+dx,z:bank.z+dz};
      return {point,direction,code:x.applyIslandHighlandEdit(before,{kind:'raise',point}).code};
    });
    const good=candidates.find(c=>c.code==='raised'),bad=candidates.find(c=>c.code==='invalid-tile'||c.code==='occupied'||c.code==='would-block');
    if(!good||!bad)continue;
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(before));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {bank:position,target:good.point,direction:good.direction,bad:bad.direction};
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
 const read=()=>page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  return e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
 });
 const assertSave=async(points,energy)=>{
  const s=await read();
  assert.deepEqual({points:s.raisedTerrain??[],energy:s.energy,wood:s.inventory.wood,stone:s.inventory.stone,coins:s.coins},
   {points,energy,wood:8,stone:9,coins:21});
 };
 const editor=page.getByRole('dialog',{name:'崖・高台づくり'});
 const open=async()=>{await button('島の地図').click();await page.locator('[data-open-island-highlands]').click();await editor.waitFor();};
 const close=()=>button('閉じる').click();
 const adjacent=i=>editor.locator('[data-highland-choice="'+i+'"]');
 const confirm=editor.locator('[data-highland-confirm]');
 const undo=editor.locator('[data-highland-undo]'),redo=editor.locator('[data-highland-redo]');
 const verifyHistory=async(u,r)=>{assert.equal(await undo.isEnabled(),u);assert.equal(await redo.isEnabled(),r);};
 const status=label=>editor.getByRole('status').filter({hasText:label}).waitFor();
 const key=p=>p.x+','+p.z;
 const out=path=>page.screenshot({path:join(output,path)});
 const onward=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][fixture.direction];
 const continuous=['w','d','s','a'][fixture.direction];
 await choose();await field.waitFor();await scene.locator('canvas').waitFor();
 await page.waitForFunction(mode=>document.querySelector('[data-island-scene]')?.getAttribute('data-island-renderer')===mode,fallback?'2d':'webgl',{timeout:12000});
 assert.equal(await scene.getAttribute('data-island-renderer'),fallback?'2d':'webgl');
 assert.equal(await position(),key(fixture.bank));
 await open();await verifyHistory(false,false);await adjacent(fixture.bad).click();assert.equal(await confirm.isEnabled(),false);await assertSave([],20);
 await adjacent(fixture.direction).click();assert(await confirm.isEnabled());await out('highland-preview.png');
 await editor.getByRole('button',{name:'キャンセル',exact:true}).click();assert.equal(await confirm.count(),0);await assertSave([],20);
 await adjacent(fixture.direction).click();
 await page.evaluate(()=>{
  const orig=Storage.prototype.setItem;
  window.restoreHighlandSave=()=>{Storage.prototype.setItem=orig;};
  Storage.prototype.setItem=function(key,value){
    if(key==='gakuro-island-save-v1'&&JSON.parse(value).state.raisedTerrain?.length)throw new DOMException('QA quota','QuotaExceededError');
    return orig.call(this,key,value);
  };
 });
 await confirm.click();await status('高台は変更していません');await assertSave([],20);
 await page.evaluate(()=>window.restoreHighlandSave());
 await confirm.click();await status('土地を一段高くしました');await assertSave([fixture.target],19);
 await verifyHistory(true,false);
 await undo.click();await status('高台づくりを1つ元に戻しました');await assertSave([],20);await verifyHistory(false,true);
 await close();await page.keyboard.press(onward);assert.equal(await position(),key(fixture.target));
 await open();await redo.click();await status('対象のマスの隣に立ってください');await assertSave([],20);await verifyHistory(false,true);
 await close();await page.keyboard.press(['ArrowDown','ArrowLeft','ArrowUp','ArrowRight'][fixture.direction]);assert.equal(await position(),key(fixture.bank));
 await open();
 await page.evaluate(()=>{
  const orig=Storage.prototype.setItem;
  window.restoreHighlandReplaySave=()=>{Storage.prototype.setItem=orig;};
  Storage.prototype.setItem=function(k,v){
   if(k==='gakuro-island-save-v1'&&JSON.parse(v).state.raisedTerrain?.length)throw new DOMException('QA quota','QuotaExceededError');
   return orig.call(this,k,v);
  };
 });
 await redo.click();await status('高台は変更していません');await assertSave([],20);await verifyHistory(false,true);
 await page.evaluate(()=>window.restoreHighlandReplaySave());
 await redo.click();await status('高台づくりを1つやり直しました');await assertSave([fixture.target],19);await verifyHistory(true,false);
 await out('highland-history-redone.png');
 assert.equal(await editor.locator('[data-island-highland-count]').innerText(),'1');
 await close();
 await page.keyboard.press(onward);assert.equal(await position(),key(fixture.bank));
 await page.keyboard.down(continuous);await page.waitForTimeout(530);await page.keyboard.up(continuous);
 assert.equal(await position(),key(fixture.bank));
 assert.equal(fallback?await scene.locator('canvas').getAttribute('data-island-highland-2d'):await scene.locator('.gi-scene-host').getAttribute('data-island-highland-tiles'),'1');
 await out('highland-world.png');
 await page.reload();await choose();await field.waitFor();await assertSave([fixture.target],19);
 await open();await verifyHistory(false,false);await adjacent(fixture.direction).click();assert.equal(await confirm.innerText(),'平らに戻す');await confirm.click();
 await status('元の草地に戻しました');await assertSave([],18);await close();await page.keyboard.press(onward);
 assert.equal(await position(),key(fixture.target));
 assert.equal(fallback?await scene.locator('canvas').getAttribute('data-island-highland-2d'):await scene.locator('.gi-scene-host').getAttribute('data-island-highland-tiles'),null);
 assert.deepEqual(errors,[]);
 console.log('PASS real Island highlands: occupied rejection, preview/cancel, failed save, raise with one energy, undo/refund/redo, foot safety, replay save refusal, saved reload with empty history, discrete + continuous collisions, lower + walk; renderer '+await scene.getAttribute('data-island-renderer')+'; evidence '+output);
}finally{await browser?.close();await vite?.close();}
