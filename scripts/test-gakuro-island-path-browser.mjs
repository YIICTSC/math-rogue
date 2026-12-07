import {resumeAfterPathLesson} from './fixtures/island-path-lesson-state.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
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
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:420,height:860},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 
 const chooseIsland=async()=>{
   await card.click();
   await page.locator('[data-island-problem-entry]').getByRole('heading',{name:'モード選択'}).waitFor();
   const entry=page.locator('[data-island-problem-entry]');
   await page.screenshot({path:join(output,'island-problem-choice.png')});
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card.waitFor();await chooseIsland();
 await button('設定').tap();await page.getByRole('checkbox',{name:'軽い画質にする'}).uncheck();await button('閉じる').tap();
 await button('はじめから').click();await page.getByRole('group',{name:'島候補'}).getByRole('button').nth(1).click();
 await page.getByLabel('島の名前').fill('こみち島');await button('島へ出発').click();
 const field=page.locator('[data-island-phase=field]');await field.waitFor();
 await resumeAfterPathLesson(page, chooseIsland);
 const energy=()=>field.getAttribute('data-island-energy').then(Number);
 const position=()=>field.getAttribute('data-island-position');
 const read=()=>page.evaluate(async()=>{const e=await import('/src/mini-games/gakuro-island/engine.ts');return e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));});
 const walk=async mode=>{
  const answer=await page.evaluate(async mode=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),paths=await import('/src/mini-games/gakuro-island/islandPaths.ts');
   const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY)),world=e.getIsland(state.seed);
   const [x,z]=document.querySelector('[data-island-position]').dataset.islandPosition.split(',').map(Number);
   const steps=[[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']];
   const queue=[[{x,z},[]]],seen=new Set([x+','+z]);
   for(const [p,keys] of queue){
    const trial={...state,position:p};
    if(mode==='stone'&&e.interact(trial).state.inventory.stone>state.inventory.stone)return {keys};
    if(mode==='batch'){
     const targets=[[0,0],...steps].map(([dx,dz])=>({x:p.x+dx,z:p.z+dz})).filter(q=>paths.previewIslandPath(trial,q,'dirt').code==='placeable');
     if(targets.length>=2)return {keys,target:targets.slice(0,2).map(t=>t.x+','+t.z)};
    }
    if(mode==='path'||mode==='dirt'){
     const target=[[0,0],...steps].map(([dx,dz])=>({x:p.x+dx,z:p.z+dz})).find(q=>paths.previewIslandPath(trial,q,mode==='dirt'?'dirt':'stone').code==='placeable');
     if(target)return {keys,target:target.x+','+target.z};
    }
    for(const [dx,dz,key] of steps){
     const q={x:p.x+dx,z:p.z+dz},id=q.x+','+q.z;
     if(!seen.has(id)&&e.canWalk(world,q)){seen.add(id);queue.push([q,[...keys,key]]);}
    }
   }
  },mode);assert(answer);for(const key of answer.keys)await page.keyboard.press(key);
  return answer.target;
 };
 await walk('stone');await button('しらべる').tap();const tile=await walk('path'),before=await energy();
 const open=async()=>{await button('島の地図').tap();await page.locator('[data-open-island-paths]').tap();};
 const editor=page.getByRole('dialog',{name:'道づくり'}),setTarget=()=>editor.locator('[data-path-target="'+tile+'"]').tap();
 await open();await setTarget();
 await page.locator('[data-island-path-cursor="'+tile+'"]').waitFor();
 await editor.locator('[data-path-preview=placeable]').waitFor();
 assert.equal(await energy(),before);assert.equal(Object.keys((await read()).customPaths).length,0);
 await page.screenshot({path:join(output,'path-preview-phone.png')});
 await button('閉じる').tap();assert.equal(await energy(),before);
 await open();await setTarget();await editor.locator('[data-path-confirm]').tap();
 await page.locator('[data-island-laid-paths="1"]').waitFor();
 assert.equal(await energy(),before-1);assert.equal((await read()).inventory.stone,0);
 assert.equal((await read()).customPaths[tile],'stone');
 const undo=editor.locator('[data-path-undo]'),redo=editor.locator('[data-path-redo]');
 await undo.tap();await page.locator('[data-island-laid-paths="0"]').waitFor();
 assert.equal(await energy(),before);assert.equal((await read()).inventory.stone,1);
 await redo.tap();await page.locator('[data-island-laid-paths="1"]').waitFor();
 assert.equal(await energy(),before-1);assert.equal((await read()).inventory.stone,0);
 await page.screenshot({path:join(output,'path-redo-phone.png')});
 await button('閉じる').tap();await page.screenshot({path:join(output,'path-stone-laid-phone.png')});
 const outside=await position();
 await button('島のタイトルへ').tap();await page.reload();await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();
 assert.equal(await position(),outside);await page.locator('[data-island-laid-paths="1"]').waitFor();
 await open();assert.equal(await undo.isDisabled(),true);assert.equal(await redo.isDisabled(),true);
 await editor.locator('[data-path-tool=remove]').tap();await setTarget();await editor.locator('[data-path-confirm]').tap();
 await page.locator('[data-island-laid-paths="0"]').waitFor();assert.equal(await energy(),before-2);
 assert.equal(Object.keys((await read()).customPaths).length,0);
 await button('閉じる').tap();
 await walk('stone');await button('しらべる').tap();
 const brickTile=await walk('path');await open();await editor.locator('[data-path-tool=brick]').tap();
 await editor.locator('[data-path-target="'+brickTile+'"]').tap();
 const brickStart=await read();
 await editor.locator('[data-path-confirm]').tap();
 await page.locator('[data-island-path-draw-batches="1"][data-island-laid-paths="1"]').waitFor();
 assert.equal((await read()).inventory.stone,brickStart.inventory.stone-1);
 assert.equal((await read()).customPaths[brickTile],'brick');
 await undo.tap();assert.equal((await read()).inventory.stone,brickStart.inventory.stone);
 await redo.tap();assert.equal((await read()).inventory.stone,brickStart.inventory.stone-1);
 await button('閉じる').tap();
 const dirtTile=await walk('dirt');await open();await editor.locator('[data-path-tool=dirt]').tap();
 await editor.locator('[data-path-target="'+dirtTile+'"]').tap();
 const dirtStart=await read();
 await editor.getByText(/材料なし/).waitFor();
 await editor.locator('[data-path-confirm]').tap();
 await page.locator('[data-island-path-draw-batches="2"][data-island-laid-paths="2"]').waitFor();
 assert.equal((await read()).customPaths[dirtTile],'dirt');
 assert.deepEqual((await read()).inventory,dirtStart.inventory);
 assert.equal(await energy(),dirtStart.energy-1);
 await undo.tap();assert.deepEqual((await read()).inventory,dirtStart.inventory);assert.equal(await energy(),dirtStart.energy);
 await redo.tap();assert.deepEqual((await read()).inventory,dirtStart.inventory);assert.equal(await energy(),dirtStart.energy-1);
 await page.screenshot({path:join(output,'brick-dirt-editor.png')});
 await button('閉じる').tap();
 await page.setViewportSize({width:1000,height:700});
 await page.screenshot({path:join(output,'brick-dirt-field.png')});
 const newPosition=await position();
 await button('島のタイトルへ').tap();await page.reload();await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();
 await page.locator('[data-island-path-draw-batches="2"][data-island-laid-paths="2"]').waitFor();
 assert.equal(await position(),newPosition);assert.deepEqual((await read()).customPaths,{[brickTile]:'brick',[dirtTile]:'dirt'});
 await button('アイランドノート').tap();await button('設定').tap();
 await page.getByRole('checkbox',{name:'軽い画質にする'}).check();await button('閉じる').tap();
 await page.locator('[data-island-path-draw-batches="2"][data-island-laid-paths="2"]').waitFor();
 await page.screenshot({path:join(output,'brick-dirt-low-field.png')});
 await button('島のタイトルへ').tap();
 // Reopen the same persisted island with no WebGL context available.
 await page.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(kind,...options){return /webgl/i.test(kind)?null:get.call(this,kind,...options);};
 });
 await page.reload();await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();
 const flat=page.locator('[data-island-renderer="2d"] canvas');await flat.waitFor();
 const pigments=await flat.evaluate(el=>{
   const {data}=el.getContext('2d').getImageData(0,0,el.width,el.height);
   let brick=0,dirt=0;
   for(let i=0;i<data.length;i+=4){
     if(data[i]===169&&data[i+1]===109&&data[i+2]===86)brick++;
     if(data[i]===211&&data[i+1]===163&&data[i+2]===115)dirt++;
   }
   return {brick,dirt};
 });
 assert(pigments.brick>0&&pigments.dirt>0,JSON.stringify(pigments));
 await page.screenshot({path:join(output,'brick-dirt-2d-field.png')});

 const batchTiles=await walk('batch');
 const waitForPaths=count=>page.waitForFunction(n=>Object.keys(JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state.customPaths).length===n,count);
 const initialPaths=(await read()).customPaths;
 const batchEnergy=await energy(),initialInventory=(await read()).inventory;
 await page.setViewportSize({width:390,height:844});
 await open();await editor.locator('[data-path-tool=dirt]').tap();await editor.locator('[data-path-batch]').tap();
 const batchConfirm=editor.locator('[data-path-batch-confirm]');
 assert.equal(await batchConfirm.isDisabled(),true);
 for(const id of batchTiles)await editor.locator('[data-path-target="'+id+'"]').tap();
 assert.equal(await editor.locator('[data-path-target][aria-pressed=true]').count(),2);
 assert.equal(await batchConfirm.isEnabled(),true);
 assert.deepEqual((await read()).customPaths,initialPaths);
 assert.equal(await energy(),batchEnergy);
 await page.screenshot({path:join(output,'phase4-batch-road-selected-phone.png')});
 await page.evaluate(()=>{
   const original=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){
     if(key==='gakuro-island-save-v1'){
       Storage.prototype.setItem=original;
       throw new DOMException('test quota failure','QuotaExceededError');
     }
     return original.call(this,key,value);
   };
 });
 await batchConfirm.tap();
 assert.deepEqual((await read()).customPaths,initialPaths);
 assert.equal(await energy(),batchEnergy);
 assert.equal(await undo.isDisabled(),true);
 assert.equal(await editor.locator('[data-path-target][aria-pressed=true]').count(),2);
 await batchConfirm.tap();
 await waitForPaths(4);
 const expected={...initialPaths,[batchTiles[0]]:'dirt',[batchTiles[1]]:'dirt'};
 assert.deepEqual((await read()).customPaths,expected);
 assert.deepEqual((await read()).inventory,initialInventory);
 assert.equal(await energy(),batchEnergy-2);
 await undo.tap();await waitForPaths(2);assert.equal(await energy(),batchEnergy);
 await redo.tap();await waitForPaths(4);assert.deepEqual((await read()).customPaths,expected);
 await button('閉じる').tap();await button('島のタイトルへ').tap();await page.reload();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();await waitForPaths(4);
 assert.deepEqual((await read()).customPaths,expected);
 await open();assert.equal(await undo.isDisabled(),true);
 console.log('PASS 2D batch UI: preview, save rejection without debit, double-cell commit, single undo/redo, reload');
 assert.deepEqual(errors,[]);
 console.log('PASS actual path UI: gather stone, preview without cost, confirm, display, reload, remove with energy only, per-session undo/redo with exact refunds; red brick and dirt render in two batches, keep exact cost, and reload in normal and light modes');console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
