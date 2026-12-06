import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-path-stencil-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-path-stencil',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.STENCIL_CASE&&process.env.STENCIL_CASE!==q.lang)continue;
  const view=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   // Software WebGL is an opt-in run; default keeps the capture and multi-device functional routes deterministic.
   if(process.env.STENCIL_WEBGL!=='1')await view.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a);};});
   const page=await view.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(25000);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const seed=await page.evaluate(async({key,time,touch})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const paths=await import('/src/mini-games/gakuro-island/islandPaths.ts');
    const range=await import('/src/mini-games/gakuro-island/islandPathStencil.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'石だたみ島',playerName:'ひなた'},time);
    s.energy=32;s.inventory.stone=15;s.inventory.wood=12;
    const w=e.getIslandForState(s),grid=p=>range.islandPathRange(p,{x:p.x-1,z:p.z-1},{x:p.x+1,z:p.z+1});
    const space=p=>e.canWalk(w,p)&&grid(p).every(t=>paths.previewIslandPath({...s,position:p},t,'dirt',true).code==='placeable');
    let route;
    for(const p of w.tiles){
     if(!space(p))continue;
     for(const [dx,dz,k] of [[1,0,'ArrowRight'],[0,1,'ArrowDown'],[-1,0,'ArrowLeft'],[0,-1,'ArrowUp']]){
      const steps=Array.from({length:4},(_,i)=>({x:p.x+dx*(i+1),z:p.z+dz*(i+1)}));
      if(steps.every(t=>e.canWalk(w,t))&&space(steps[3])){route={src:p,dst:steps[3],steps,dx,dz,k};break;}
     }
     if(route)break;
    }
    if(!route)throw Error('fixture requires two safe stencil locations connected by four tiles');
    const src=grid(route.src).map(range.pathPointKey),dst=grid(route.dst).map(range.pathPointKey);
    s.position={x:route.src.x,z:route.src.z};
    s.customPaths={[src[0]]:'brick',[src[4]]:'wood',[src[8]]:'dirt'};
    const raw=e.writeIslandSave(s);if(!e.readIslandSave(raw))throw Error('fixture is not a valid save');
    localStorage.setItem(key,raw);localStorage.setItem('learning-rogue:gakuro-island:quality:v2',touch?'low':'normal');
    return {src,dst,steps:route.steps,dx:route.dx,dz:route.dz,k:route.k,energy:s.energy,inventory:s.inventory,paths:s.customPaths};
   },{key,time,touch:q.touch});
   const act=loc=>q.touch?loc.tap():loc.click();
   const field=page.locator('[data-island-phase=field]');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const editor=page.locator('.island-path-sheet');
   const button=sel=>editor.locator(sel);
   async function enter(reload=false){
    if(reload){
     await act(field.locator('.island-hud > button').first());
     await page.locator('[data-island-phase=title]').waitFor();
     await page.reload({waitUntil:'commit'});
    }
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));
    await field.waitFor();
   }
   async function open(){
    await act(page.getByRole('button',{name:q.lang==='en'?'Island map':q.lang==='hi'?'しまの ちず':'島の地図',exact:true}));
    await act(page.locator('[data-open-island-paths]'));await editor.waitFor();
   }
   async function close(){await act(editor.locator(':scope > header > button'));}
   async function walk(){
    const wait=async p=>page.waitForFunction(({x,z})=>document.querySelector('[data-island-phase=field]')?.getAttribute('data-island-position')===x+','+z,p,{timeout:6000});
    if(!q.touch){for(const p of seed.steps){await page.keyboard.press(seed.k);await wait(p);}return;}
    const box=await field.locator('.island-stick').boundingBox();assert(box);
    const c=await view.newCDPSession(page),x=box.x+box.width/2,z=box.y+box.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:z,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+seed.dx*20,y:z+seed.dz*20,id:1}]});
    try{await wait(seed.steps[3]);}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    await wait(seed.steps[3]);
   }
   const check=async (paths,energy,inventory)=>{const s=await save();assert.deepEqual(s.customPaths,paths);assert.equal(s.energy,energy);assert.deepEqual(s.inventory,inventory);};
   await enter();await open();await act(button('[data-path-stencil-toggle]'));
   for(const x of [0,8])await act(button(`[data-path-stencil-cell="${seed.src[x]}"]`));
   assert.equal(await button('[data-path-stencil-selected=true]').count(),9);
   await act(button('[data-path-stencil-copy]'));await check(seed.paths,seed.energy,seed.inventory);
   await act(button('[data-path-stencil-paste-mode]'));assert.equal(await button('[data-path-stencil-paste]').isDisabled(),true);
   await button('[data-path-stencil-status=already-paved]').waitFor();
   await close();await walk();await open();
   const paste=button('[data-path-stencil-paste]');
   await button('[data-path-stencil-status=placed]').waitFor();assert(await paste.isEnabled());
   assert.equal(await button('[data-path-stencil-tile=brick]').count(),1);
   assert.equal(await button('[data-path-stencil-tile=wood]').count(),1);
   await check(seed.paths,seed.energy,seed.inventory);
   if(process.env.STENCIL_CAPTURE==='1'&&q.lang==='ja'){
    await page.screenshot({path:join(output,'island-path-stencil-preview.png'),animations:'disabled',timeout:8000});
    continue;
   }
   if(q.lang==='ja'){
    await page.evaluate(k=>{const set=Storage.prototype.setItem;window.unblockStencil=()=>Storage.prototype.setItem=set;Storage.prototype.setItem=function(key,value){if(key===k&&Object.keys(JSON.parse(value).state.customPaths).length===6)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};},key);
    await act(paste);await editor.getByText(/保存できなかったので/).waitFor();await check(seed.paths,seed.energy,seed.inventory);
    assert(await button('[data-path-undo]').isDisabled());await page.evaluate(()=>window.unblockStencil());
   }
   await act(paste);
   const stamped={...seed.paths,[seed.dst[0]]:'brick',[seed.dst[4]]:'wood',[seed.dst[8]]:'dirt'};
   const spent={...seed.inventory,stone:seed.inventory.stone-1,wood:seed.inventory.wood-1};
   await check(stamped,seed.energy-3,spent);await act(button('[data-path-undo]'));await check(seed.paths,seed.energy,seed.inventory);
   await act(button('[data-path-redo]'));await check(stamped,seed.energy-3,spent);
   await act(button('[data-path-stencil-toggle]'));
   await act(button('[data-path-tool=remove]'));await act(button('[data-path-batch]'));
   assert.equal(await button('[data-path-target]').count(),9);
   for(const x of [0,4,8])await act(button(`[data-path-target="${seed.dst[x]}"]`));
   await act(button('[data-path-batch-confirm]'));await check(seed.paths,seed.energy-6,spent);
   await act(button('[data-path-undo]'));await check(stamped,seed.energy-3,spent);
   await close();await enter(true);await check(stamped,seed.energy-3,spent);
   await open();assert(await button('[data-path-undo]').isDisabled());await act(button('[data-path-stencil-toggle]'));
   assert(await button('[data-path-stencil-paste-mode]').isDisabled());
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'launcher, source range, real movement, destination preview, mixed placement, grouped undo/redo and removal, save and reload',q.touch?'touch/2D':(process.env.STENCIL_WEBGL==='1'?'keyboard/WebGL':'keyboard/2D'));
  }finally{await view.close();}
 }
}finally{await browser?.close();await vite?.close();}
