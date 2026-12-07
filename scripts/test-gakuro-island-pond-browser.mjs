import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[],fallback=process.env.ISLAND_POND_2D==='1';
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
  const p=await import('/src/mini-games/gakuro-island/islandPondTopology.ts');
  const state=e.createIsland({seed:'bridge-save-6',name:'こもれび島',playerName:'旅人',mode:'real'});
  state.inventory.wood=8;state.inventory.stone=9;state.energy=2;state.coins=21;state.fishLog.suzuki=2;
  const world=e.getIslandForState(state);
  for(const bank of world.tiles){
   if(!e.canWalk(world,bank))continue;
   for(const [direction,[dx,dz]] of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
    const target={x:bank.x+dx,z:bank.z+dz};
    if(p.editIslandPond({...state,position:bank},[],target,'dig').code!=='dug')continue;
    state.position={x:bank.x,z:bank.z};
    const legacy=JSON.parse(e.writeIslandSave(state));delete legacy.state.customPonds;
    localStorage.setItem(e.ISLAND_SAVE_KEY,JSON.stringify(legacy));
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
 const assertSave=async(ponds,cost)=>{
  const s=await save();
  assert.deepEqual({p:s.customPonds??[],e:s.energy,wood:s.inventory.wood,stone:s.inventory.stone,coins:s.coins,fish:s.fishLog.suzuki},
   {p:ponds,e:cost,wood:8,stone:9,coins:21,fish:2});
 };
 const editor=page.getByRole('dialog',{name:'池づくり'});
 const open=async()=>{await button('島の地図').click();await page.locator('[data-open-island-ponds]').click();};
 const close=async()=>{await button('閉じる').click();};
 const target=editor.locator('[data-pond-choice="'+fixture.direction+'"]');
 const confirm=editor.locator('[data-pond-confirm]');
 const pkey=p=>p.x+','+p.z;
 const onward=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][fixture.direction];
 const wasd=['w','d','s','a'][fixture.direction];
 const hit=()=>page.keyboard.press(onward);
 await choose();await field.waitFor();await scene.locator('canvas').waitFor();
 assert.equal(await scene.getAttribute('data-island-renderer'),fallback?'2d':'webgl');
 assert.equal(await position(),pkey(fixture.bank));
 await open();await target.click();assert(await confirm.isEnabled());assert.equal(await energy(),2);await assertSave([],2);
 await page.screenshot({path:join(output,'pond-preview.png')});
 await editor.getByRole('button',{name:'キャンセル',exact:true}).click();assert.equal(await confirm.count(),0);
 await target.click();await close();await open();assert.equal(await confirm.count(),0);await assertSave([],2);
 await target.click();
 await page.evaluate(()=>{
  const original=Storage.prototype.setItem;
  window.qaRestorePondSave=()=>{Storage.prototype.setItem=original;};
  Storage.prototype.setItem=function(key,value){
   if(key==='gakuro-island-save-v1'&&JSON.parse(value).state.customPonds?.length)throw new DOMException('QA quota','QuotaExceededError');
   return original.call(this,key,value);
  };
 });
 await confirm.click();await editor.getByRole('status').filter({hasText:'池は変更していません'}).waitFor();
 assert(await confirm.isEnabled());assert.equal(await energy(),2);await assertSave([],2);
 await page.evaluate(()=>window.qaRestorePondSave());
 await confirm.click();await editor.getByRole('status').filter({hasText:'小さな池を掘りました'}).waitFor();
 assert.equal(await confirm.count(),0);assert.equal(await energy(),1);await assertSave([fixture.target],1);
 const undo=editor.locator('[data-pond-undo]'),redo=editor.locator('[data-pond-redo]');
 assert(await undo.isEnabled());assert(await redo.isDisabled());
 await undo.tap();await editor.getByRole('status').filter({hasText:'池づくりを1つ元に戻しました'}).waitFor();
 await assertSave([],2);assert(await redo.isEnabled());
 await redo.tap();await editor.getByRole('status').filter({hasText:'池づくりを1つやり直しました'}).waitFor();
 await assertSave([fixture.target],1);assert(await undo.isEnabled());
 await page.screenshot({path:join(output,'phase4-pond-history.png')});
 const mapPixel=await editor.getByRole('img').evaluate((canvas,{target:{x,z},width,height})=>Array.from(canvas.getContext('2d').getImageData(
  Math.floor(canvas.width*(x+.5)/width),Math.floor(canvas.height*(z+.5)/height),1,1).data),fixture);
 assert.deepEqual(mapPixel,[19,110,107,255],'retained pond has its own map color');
 await close();await hit();assert.equal(await position(),pkey(fixture.bank),'arrow collision');
 await page.keyboard.down(wasd);await page.waitForTimeout(450);await page.keyboard.up(wasd);
 assert.equal(await position(),pkey(fixture.bank),'continuous collision');
 await page.screenshot({path:join(output,'pond-active.png')});
 await page.reload();await choose();await field.waitFor();
 assert.equal(await position(),pkey(fixture.bank));assert.equal(await energy(),1);await assertSave([fixture.target],1);
 await hit();assert.equal(await position(),pkey(fixture.bank),'reload collision');
 await button('島の地図').click();await page.locator('[data-open-island-paths]').click();
 await page.locator('[data-path-target="'+pkey(fixture.target)+'"]').click();
 assert(await page.locator('[data-path-confirm]').isDisabled());await page.getByText('池には道を敷けません。').waitFor();
 await close();await open();assert(await undo.isDisabled());assert(await redo.isDisabled());await target.click();assert.equal(await target.getAttribute('data-pond-action'),'fill');
 await confirm.click();await editor.getByRole('status').filter({hasText:'池を埋め戻しました'}).waitFor();
 assert.equal(await energy(),0);await assertSave([],0);
 await undo.tap();await editor.getByRole('status').filter({hasText:'池づくりを1つ元に戻しました'}).waitFor();
 await assertSave([fixture.target],1);
 await redo.tap();await editor.getByRole('status').filter({hasText:'池づくりを1つやり直しました'}).waitFor();
 await assertSave([],0);
 await target.click();assert(await confirm.isDisabled(),'zero energy prevents confirm');
 await editor.getByRole('button',{name:'問題でエネルギーを回復'}).waitFor();
 await page.screenshot({path:join(output,'pond-no-energy.png')});
 await close();await hit();assert.equal(await position(),pkey(fixture.target),'filled ground traversable');
 assert.deepEqual(errors,[]);
 console.log('PASS real Island pond editor: legacy v1, cancel and close, save error, energy, arrows/WASD, map color, path clash, reload, fill and no energy; '+output+', renderer '+await scene.getAttribute('data-island-renderer'));
}finally{await browser?.close();await vite?.close();}
