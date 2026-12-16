import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-highland-batch-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-highland-batch',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.HILLS_CASE&&process.env.HILLS_CASE!==q.lang)continue;
  const view=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   if(process.env.HILLS_WEBGL!=='1')await view.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a);};});
   const page=await view.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(25000);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const setup=await page.evaluate(async({key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/islandHighlandHistory.ts');
    const fresh=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた'},time);
    const world=e.getIslandForState(fresh),ds=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
    for(const {x,z} of world.tiles){
     if(!e.canWalk(world,{x,z}))continue;
     const state={...fresh,position:{x,z},energy:22},trial=ds.map(([dx,dz])=>({x:x+dx,z:z+dz}));
     for(const card of trial.filter(p=>p.x===x||p.z===z))for(const diag of trial.filter(p=>p.x!==x&&p.z!==z)){
      const points=[card,diag];if(h.editIslandHighlands(state,h.createIslandHighlandHistory(),points,'raise').code!=='raised')continue;
      localStorage.setItem(key,e.writeIslandSave(state));return {points,position:state.position,energy:state.energy,inventory:state.inventory};
     }
    }
    throw Error('fixture requires two independently accessible highland tiles');
   },{key,time});
   const act=loc=>q.touch?loc.tap():loc.click(),field=page.locator('[data-island-phase=field]');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   async function enter(reload=false){
    if(reload){
     await act(field.locator('.island-hud > button').first());
     await page.locator('[data-island-phase=title]').waitFor();
     await page.reload({waitUntil:'commit'});
    }
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await field.waitFor();
   }
   const pane=page.locator('.island-sheet').filter({has:page.locator('[data-highland-panel]')});
   const tile=({x,z})=>pane.locator(`[data-highland-batch-cell="${x},${z}"]`);
   const status=code=>pane.locator(`[data-highland-batch-status="${code}"]`);
   async function open(){
    await act(page.getByRole('button',{name:q.lang==='en'?'Island map':q.lang==='hi'?'しまの ちず':'島の地図',exact:true}));
    await act(page.locator('[data-open-island-highlands]'));await pane.waitFor();
   }
   async function close(){await act(pane.locator(':scope > header > button'));}
   const order=rows=>rows.map(({x,z})=>x+','+z).sort();
   const check=async (points,energy)=>{const s=await save();assert.deepEqual(order(s.raisedTerrain??[]),order(points));assert.equal(s.energy,energy);assert.deepEqual(s.inventory,setup.inventory);assert.deepEqual(s.position,setup.position);};
   await enter();await open();await act(pane.locator('[data-highland-batch]'));
   assert(await tile(setup.position).isDisabled());
   for(const point of setup.points)await act(tile(point));
   await status('raised').waitFor();await pane.locator('[data-island-highland-batch-preview="2"]').waitFor();
   await check([],setup.energy);
   const confirm=pane.locator('[data-highland-batch-confirm]'),undo=pane.locator('[data-highland-undo]'),redo=pane.locator('[data-highland-redo]');
   if(process.env.HILLS_CAPTURE==='1'){
    await pane.locator('[data-highland-batch-panel]').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'island-highland-range-preview.png'),animations:'disabled',timeout:9000});
    continue;
   }
   if(q.lang==='ja'){
    await page.evaluate(k=>{const set=Storage.prototype.setItem;window.restoreHillSave=()=>Storage.prototype.setItem=set;Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.raisedTerrain?.length)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};},key);
    await act(confirm);await pane.getByText(/保存できず、高台は変更していません/).waitFor();await check([],setup.energy);
    assert(await undo.isDisabled());await page.evaluate(()=>window.restoreHillSave());
   }
   await act(confirm);await check(setup.points,setup.energy-2);await act(undo);await check([],setup.energy);
   await act(redo);await check(setup.points,setup.energy-2);
   await act(pane.locator('[data-highland-batch-tool=lower]'));for(const point of setup.points)await act(tile(point));
   await status('lowered').waitFor();await act(confirm);await check([],setup.energy-4);
   await act(undo);await check(setup.points,setup.energy-2);
   await close();await enter(true);await check(setup.points,setup.energy-2);
   await open();assert(await undo.isDisabled());assert(await redo.isDisabled());
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'launcher, diagonal selection, two-cell map preview, no cost before confirm, grouped raise/lower/undo/redo, save/reload');
  }finally{await view.close();}
 }
}finally{await browser?.close();await vite?.close();}
