import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[],fallback=process.env.ISLAND_CHANNEL_2D==='1',lang=process.env.ISLAND_CHANNEL_LANG??'ja',falls=process.env.ISLAND_CHANNEL_FALLS==='1';
const words={
 ja:{locale:'ja-JP',math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,
  map:'島の地図',close:'閉じる',fail:'水路と履歴は変更していません',dug:'水路を掘りました',undo:'工事を元に戻しました',redo:'工事をやり直しました',fill:'水路を埋め戻しました'},
 en:{locale:'en-US',math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,
  map:'Island map',close:'Close',fail:'The channel and its history did not change',dug:'Channel dug',undo:'Undid the channel edit',redo:'Redid the channel edit',fill:'Channel filled'},
 hi:{locale:'ja-JP',math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,
  map:'しまの ちず',close:'とじる',fail:'すいろと きろくは そのままだよ',dug:'すいろを ほったよ',undo:'すいろの こうじを もどしたよ',redo:'すいろの こうじを やりなおしたよ',fill:'すいろを うめたよ'}
}[lang];
assert(words);
const fallWords={
 ja:['水路の端に石造りの滝を作りました','石造りの滝を撤去しました','埋め戻す前に滝を撤去してください。'],
 en:['Built a stone waterfall','Removed the stone waterfall','Remove the waterfall before filling the channel.'],
 hi:['すいろの はしに いしの たきを つくったよ','いしの たきを とりのぞいたよ','すいろを うめる まえに、たきを とりのぞこう。']
}[lang];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1',...fallback?['--disable-webgl']:[]]});
 const page=await browser.newPage({viewport:fallback?{width:844,height:390}:{width:390,height:844},hasTouch:true,locale:words.locale});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url+'?lang='+lang);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');

 const fixture=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const c=await import('/src/mini-games/gakuro-island/islandChannel.ts');
  const state=e.createIsland({seed:'bridge-save-6',name:'こもれび島',playerName:'旅人',mode:'real'});
  state.energy=12;state.coins=21;state.inventory.wood=8;
  const world=e.getIsland(state.seed),dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  for(const bank of world.tiles){
   if(!e.canWalk(world,bank))continue;
   for(const [direction,[dx,dz]] of dirs.entries()){
    const cells=[{x:bank.x+dx,z:bank.z+dz},{x:bank.x+2*dx,z:bank.z+2*dz},{x:bank.x+3*dx,z:bank.z+3*dz}];
    const from={...state,position:{x:bank.x,z:bank.z}};
    const valid=c.channelPreview(from,cells,'dig');
    if(valid.code!=='dug')continue;
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(from));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {bank:from.position,cells:valid.state.customChannel,direction,first:cells[0]};
   }
  }
  return null;
 });
 assert(fixture);
 await page.reload();
 const activate=l=>fallback?l.tap():l.click();
 const choose=async()=>{
  await activate(card);
  const entry=page.locator('[data-island-problem-entry]');
  await activate(entry.getByRole('button',{name:words.math,exact:true}));
  await activate(entry.getByRole('button',{name:words.unit}).first());
  await activate(entry.getByRole('button',{name:words.start}));
  await activate(page.getByRole('button',{name:words.resume}));
 };
 const field=page.locator('[data-island-phase=field]'),scene=page.locator('[data-island-scene]');
 const pos=()=>field.getAttribute('data-island-position');
 const overlay=()=>scene.locator('canvas').getAttribute(fallback?'data-island-channel-2d':'data-island-channel-webgl');
 const number=()=>field.getAttribute('data-island-energy').then(Number);
 const save=()=>page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const s=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));return {tiles:s.customChannel??[],energy:s.energy,wood:s.inventory.wood,coins:s.coins,fall:s.customWaterfall??null};
 });
 const assertSave=async(tiles,energy,fall=null)=>assert.deepEqual(await save(),{tiles,energy,wood:8,coins:21,fall});
 const open=async()=>{await activate(button(words.map));await activate(page.locator('[data-open-island-channel]'));};
 const close=()=>activate(button(words.close));
 const panel=page.locator('[data-island-channel-panel]');
 const add=panel.locator('[data-channel-direction="'+fixture.direction+'"]'),confirm=panel.locator('[data-channel-confirm]');
 const undo=panel.locator('[data-channel-undo]'),redo=panel.locator('[data-channel-redo]');
 const fill=panel.locator('[data-channel-fill]');
 const fallConfirm=panel.locator('[data-waterfall-confirm]');
 const fallOverlay=fallback?'data-island-waterfall-2d':'data-island-waterfall-webgl';
 const status=txt=>panel.getByRole('status').filter({hasText:txt}).waitFor();
 const key=p=>p.x+','+p.z;
 await choose();await field.waitFor();await scene.locator('canvas').waitFor();
 assert.equal(await scene.getAttribute('data-island-renderer'),fallback?'2d':'webgl');
 assert.equal(await pos(),key(fixture.bank));
 await open();await activate(add);assert.equal(await confirm.isEnabled(),false);
 await activate(add);await activate(add);assert(await confirm.isEnabled());await assertSave([],12);
 await activate(panel.locator('[data-channel-cancel]'));assert.equal(await confirm.count(),0);
 await activate(add);await activate(add);await activate(add);assert(await confirm.isEnabled());
 
 await page.evaluate(()=>{
  const original=Storage.prototype.setItem;
  window.restoreChannelWrite=()=>{Storage.prototype.setItem=original;};
  Storage.prototype.setItem=function(k,v){
   if(k==='gakuro-island-save-v1'&&JSON.parse(v).state.customChannel)throw new DOMException('QA','QuotaExceededError');
   return original.call(this,k,v);
  };
 });
 await activate(confirm);await status(words.fail);await assertSave([],12);assert.equal(await undo.isEnabled(),false);
 await page.evaluate(()=>window.restoreChannelWrite());
 await activate(confirm);await status(words.dug);await assertSave(fixture.cells,9);assert.equal(await number(),9);
 await activate(undo);await status(words.undo);await assertSave([],12);
 await activate(redo);await status(words.redo);await assertSave(fixture.cells,9);
 if(falls){
  const correct=fixture.cells[0].x===fixture.first.x&&fixture.cells[0].z===fixture.first.z?0:1;
  await activate(panel.locator('[data-waterfall-end="'+(1-correct)+'"]'));assert.equal(await fallConfirm.isEnabled(),false);
  await activate(panel.locator('[data-waterfall-end="'+correct+'"]'));assert(await fallConfirm.isEnabled());
  assert.equal(await page.locator('[data-island-waterfall-preview]').getAttribute('data-island-waterfall-preview'),key(fixture.first));
  
  await activate(panel.locator('[data-waterfall-cancel]'));assert.equal(await fallConfirm.count(),0);await assertSave(fixture.cells,9);
  await activate(panel.locator('[data-waterfall-end="'+correct+'"]'));
  await page.evaluate(()=>{
   const set=Storage.prototype.setItem;window.restoreWaterfallWrite=()=>{Storage.prototype.setItem=set;};
   Storage.prototype.setItem=function(k,v){if(k==='gakuro-island-save-v1'&&JSON.parse(v).state.customWaterfall)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
  });
  await activate(fallConfirm);await status(words.fail);await assertSave(fixture.cells,9);assert(await fallConfirm.isEnabled());
  await page.evaluate(()=>window.restoreWaterfallWrite());
  await activate(fallConfirm);await status(fallWords[0]);await assertSave(fixture.cells,7,fixture.first);
  await activate(undo);await status(words.undo);await assertSave(fixture.cells,9);
  await activate(redo);await status(words.redo);await assertSave(fixture.cells,7,fixture.first);
 }
 await close();
 await page.waitForFunction(attr=>document.querySelector('[data-island-scene] canvas')?.getAttribute(attr)==='3',
  fallback?'data-island-channel-2d':'data-island-channel-webgl');
 const keyTowards=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][fixture.direction];
 const holdTowards=['w','d','s','a'][fixture.direction];
 await page.keyboard.press(keyTowards);assert.equal(await pos(),key(fixture.bank));
 await page.keyboard.down(holdTowards);await page.waitForTimeout(250);await page.keyboard.up(holdTowards);
 assert.equal(await pos(),key(fixture.bank));assert.equal(await overlay(),'3');
 if(falls)await page.waitForFunction(attr=>!!document.querySelector('[data-island-scene] canvas')?.getAttribute(attr),fallOverlay);
 
 await page.reload({waitUntil:'commit'});await choose();await field.waitFor();await assertSave(fixture.cells,falls?7:9,falls?fixture.first:null);
 await open();assert.equal(await undo.isEnabled(),false);assert.equal(await redo.isEnabled(),false);
 if(falls){
  await page.waitForFunction(attr=>!!document.querySelector('[data-island-scene] canvas')?.getAttribute(attr),fallOverlay);
  await scene.locator('canvas').evaluate(c=>{window.__channelFieldLease=c;});
  await activate(fill);assert.equal(await confirm.isEnabled(),false);await panel.getByText(fallWords[2],{exact:true}).waitFor();
  await activate(panel.locator('[data-channel-cancel]'));
  await activate(panel.locator('[data-waterfall-remove]'));await activate(fallConfirm);await status(fallWords[1]);await assertSave(fixture.cells,5);
 }
 await activate(fill);await activate(confirm);await status(words.fill);await assertSave([],falls?2:6);
 await close();assert.equal(await overlay(),null);
 if(falls&&!fallback){
  const markerState=await scene.locator('canvas').evaluate(c=>({same:c===window.__channelFieldLease,channel:c.dataset.islandChannelWebgl??null,waterfall:c.dataset.islandWaterfallWebgl??null}));
  assert.deepEqual(markerState,{same:true,channel:null,waterfall:null});
  console.log('PASS actual 3D channel/waterfall removed and both canvas markers reset on same leased canvas');
 }
 await page.keyboard.press(keyTowards);assert.equal(await pos(),key(fixture.first));
 assert.deepEqual(errors,[]);
 console.log('PASS '+lang+(falls?' channel and waterfall':' channel')+' browser: native entry, 3-square preview, cancel, failed transaction, undo/redo, committed water and collision, restore, fill, no errors. '+output);
}finally{await browser?.close();await vite?.close();}
