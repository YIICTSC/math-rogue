import {civicScreenshot} from './fixtures/island-civic-room-proof.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-room-lifecycle-'));
await mkdir(output,{recursive:true});
let vite,browser;

try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test',key='gakuro-island-save-v1';

 const caseName=process.env.ISLAND_ROOM_DETECT_CASE??'touch';
 const touch=caseName==='touch';
 const context=await browser.newContext({locale:'ja-JP',viewport:touch?{width:390,height:844}:{width:1200,height:760},hasTouch:touch});
 try{
  // Hold an explicit test-only reference to each context: this forces the
  // regression to prove that leaving a room releases GPU resources without GC.
  await context.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext;
   window.islandGpu=new WeakMap();
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    const gl=original.call(this,type,...args);
    if(gl&&String(type).startsWith('webgl'))window.islandGpu.set(this,gl);
    return gl;
   };
  });
  const page=await context.newPage(),errors=[],dialogs=[],now=new Date(2026,11,5,11).valueOf();
  page.setDefaultTimeout(40000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',async d=>{dialogs.push(d.message());await d.dismiss();});
  const activate=l=>touch?l.tap():l.click();
  const button=(name)=>page.getByRole('button',{name,exact:true});
  await page.clock.setFixedTime(now);await page.goto(url+'?lang=ja',{waitUntil:'domcontentloaded'});
  const initial=await page.evaluate(async({now,key})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const s=e.createIsland({seed:'ribbon-river',name:'潮風島',playerName:'ミナト',mode:'real'},now);
   const world=e.getIslandForState(s),hall=world.entities.find(e=>e.id==='hall');
   const approach=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
   s.position={x:approach.x,z:approach.z};s.coins=22;s.energy=13;s.inventory.apple=4;
   localStorage.setItem(key,e.writeIslandSave(s));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
   return {position:s.position,coins:s.coins,energy:s.energy,inventory:s.inventory};
  },{now,key});
  async function launch(){
   await activate(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const picker=page.locator('[data-island-problem-entry]');
   await activate(picker.getByRole('button',{name:'計算',exact:true}));
   await activate(picker.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
   await activate(picker.getByRole('button',{name:/この条件で開始/}));
   await activate(page.getByRole('button',{name:/つづきから/}));
   await page.locator('[data-island-phase=field]').waitFor();
  }
  const field=page.locator('[data-island-scene][data-island-renderer=webgl] canvas').first();
  const hold=l=>l.evaluate(el=>{
   const gl=window.islandGpu.get(el);
   if(!gl||gl.isContextLost())throw Error('A live context was not created');
   window.islandHeld??=[];return window.islandHeld.push(gl)-1;
  });
  async function release(i,label){
   await page.waitForFunction(i=>window.islandHeld[i].isContextLost(),i,{timeout:5000})
    .catch(()=>{throw Error('Closing '+label+' did not release its WebGL context')});
  }
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  const hall=page.locator('[data-island-interior=workshop]');
  const stage=hall.locator('[data-civic-room=guideHall][data-store-renderer=webgl] canvas');
  const orchard=page.locator('[data-island-interior=orchard]');
  await launch();const outdoor=await hold(field);
  for(let i=0;i<5;i++){
   await activate(button('工作台を開く'));const guide=await hold(stage);
   if(i===1){
    await activate(hall.locator('[data-island-service=life]').filter({visible:true}));
    await activate(hall.locator('[data-island-open-orchard]'));
    await release(guide,'workshop to orchard');
    const grow=await hold(orchard.locator('[data-civic-room=orchard][data-store-renderer=webgl] canvas'));
    await activate(orchard.locator('[data-orchard-leave]'));await release(grow,'orchard to workshop');
    const next=await hold(stage);
    await activate(hall.locator('[data-island-service-close]'));
    await activate(hall.locator(':scope > header > button'));
    await release(next,'workshop after orchard');
   }else{
    if(i===0)await civicScreenshot(context,page,output,'workshop-webgl-'+caseName);
    await activate(hall.locator(':scope > header > button'));
    await release(guide,'workshop '+i);
   }
   await hall.waitFor({state:'detached'});
   assert(await page.evaluate(i=>!window.islandHeld[i].isContextLost(),outdoor),'Changing rooms must not drop the outdoor canvas');
  }
  // Use the visible title control, not navigation or simulated DOM events, and
  // prove a proper return before relaunching the same saved island.
  await activate(button('島のタイトルへ'));await page.locator('[data-island-phase=title]').waitFor();
  await release(outdoor,'outdoor to title');
  await activate(page.getByRole('button',{name:/つづきから/}));await hold(field);
  const after=await read();
  for(const field of ['position','energy','coins','inventory'])assert.deepEqual(after[field],initial[field]);
  assert.deepEqual(dialogs,[]);assert.deepEqual(errors,[]);
  console.log('PASS',caseName,'five actual guide hall visits incl. orchard; every released canvas retired, outdoor alive until title, saved island resumes unchanged.');
 }finally{await context.close();}
}finally{await browser?.close();await vite?.close();}
