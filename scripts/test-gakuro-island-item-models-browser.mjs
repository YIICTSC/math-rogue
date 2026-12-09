import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const nextFish=['islandKoi','islandCatfish','islandEel','islandFlyingFish','islandRedSeaBream','islandSeahorse'];
const fishWave=process.env.ISLAND_FISH_WAVE1==='1';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-item-models-'));
await mkdir(output,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-item-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const key='gakuro-island-save-v1',url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 async function run(mobile,light=false){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:760},hasTouch:mobile,locale:mobile?'en-US':'ja-JP'});
  const errors=[],responses=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>responses.push([new URL(r.url()).pathname,r.status()]));
  const hit=loc=>mobile?loc.tap():loc.click();
  const b=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const ui=mobile?{math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,bag:'Island notebook',bagTitle:'Inventory',fish:'Fish guide',bugs:'Bug guide',sea:'Sea life guide',settings:'Settings',low:'Performance mode',close:'Close'}:
   {math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,bag:'アイランドノート',bagTitle:'持ち物',fish:'魚図鑑',bugs:'虫図鑑',sea:'海の幸図鑑',settings:'設定',low:'軽い画質にする',close:'閉じる'};
  if(fishWave)await page.addInitScript(()=>{
   // Preserve the real notebook renderer while avoiding a second WebGL context for the field in this test.
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    if(typeof type==='string'&&/webgl/.test(type)&&!document.querySelector('[data-island-item-model]'))return null;
    return original.call(this,type,...args);
   };
  });
  await page.goto(url+(mobile?'?lang=en':''),{waitUntil:'domcontentloaded'});
  const time=new Date(2026,11,5,13).valueOf();await page.clock.setFixedTime(time);
  await page.evaluate(async({key,time,light,addFish})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const s=e.createIsland({seed:'ribbon-river',name:'こもれび島',playerName:'QA',mode:'real'},time);
   Object.assign(s.inventory,{wood:2,stone:3,shovel:1,carrotSoup:1,tomatoSeed:1,firmTofu:2,mandarinRingBread:1});
   Object.assign(s.fishLog,{aji:2});Object.assign(s.insectLog,{butterfly:1});Object.assign(s.seaLog,{seaStar:1});
   for(const id of addFish){s.inventory[id]=1;s.fishLog[id]=1;}
   localStorage.setItem(key,e.writeIslandSave(s));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',light?'low':'normal');
  },{key,time,light,addFish:fishWave?nextFish:[]});
  await page.reload();
  await hit(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
  const picker=page.locator('[data-island-problem-entry]');
  await hit(picker.getByRole('button',{name:ui.math,exact:true}));await hit(picker.getByRole('button',{name:ui.unit}).first());
  await hit(picker.getByRole('button',{name:ui.start}));await hit(b(ui.resume));
  await page.locator('[data-island-phase=field]').waitFor();
  await hit(b(ui.bag));await page.getByRole('dialog',{name:ui.bagTitle,exact:true}).waitFor();
  assert.equal(await page.locator('[data-island-item-model] canvas').count(),0);
  if(light){
   assert.equal(await page.locator('[data-island-item-inspect]').count(),0);
   assert(await page.locator('[data-island-meal-select=carrotSoup]').isVisible());
   assert.deepEqual(errors,[]);await page.close();return;
  }

  const model=page.locator('[data-island-item-renderer=ready]');
  async function bytes(){
   const frame=await model.boundingBox();assert(frame&&frame.width>20&&frame.height>20);
   const vp=page.viewportSize();
   const left=Math.max(0,Math.ceil(frame.x)),top=Math.max(0,Math.ceil(frame.y));
   const width=Math.min(vp.width-left,Math.floor(frame.width)),height=Math.min(vp.height-top,Math.floor(frame.height));
   assert(width>20&&height>20);
   return page.screenshot({clip:{x:left,y:top,width,height}});
  }
  const digest=b=>createHash('sha256').update(b).digest('hex');
  const snap=async(id,screenshot,measure=true)=>{
   await hit(page.locator('[data-island-item-inspect="'+id+'"]'));
   await model.and(page.locator('[data-island-item-model="'+id+'"]')).waitFor();
   assert.equal(await model.locator('canvas').count(),1);
   if(screenshot){
    if(fishWave)await model.screenshot({path:join(output,screenshot),timeout:65000});
    else await page.screenshot({path:join(output,screenshot)});
   }
   if(measure)return digest(await bytes());
  };
  if(fishWave){
   for(const id of nextFish)await snap(id,undefined,false);
   await hit(page.locator('[data-island-item-preview-close]'));
   await hit(b(ui.fish));
   assert.equal(await page.locator('li[data-fish-discovered=false] [data-island-item-inspect]').count(),0);
   for(const id of nextFish){
    await snap(id,!mobile&&id==='islandFlyingFish'?'island-fish-wave1-flying-fish.png':mobile&&id==='islandSeahorse'?'island-fish-wave1-seahorse.png':undefined,false);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS 6 different WebGL meshes in inventory and discovered guide ('+(mobile?'EN touch':'JA PC')+')');
   await page.close();return;
  }
  const wood=await snap('wood',mobile?null:'item-model-wood-ja.png');
  const shovel=await snap('shovel',mobile?'item-model-shovel-en.png':null);
  const tofu=await snap('firmTofu',mobile?'item-model-tofu-en.png':null);
  const soup=await snap('carrotSoup',mobile?null:'item-model-carrot-soup-ja.png');
  const seed=await snap('tomatoSeed');
  const bread=await snap('mandarinRingBread');
  assert.equal(new Set([wood,shovel,tofu,soup,seed,bread]).size,6);
  await hit(page.locator('[data-island-item-set-angle="2"]'));await model.and(page.locator('[data-island-item-angle="2"]')).waitFor();
  assert.notEqual(digest(await bytes()),bread);
  assert(responses.some(([path,status])=>path.endsWith('/tool-round-shovel.glb')&&status===200));
  assert(responses.some(([path,status])=>path.endsWith('/dish-carrot-soup.glb')&&status===200));
  await hit(page.locator('[data-island-item-preview-close]'));assert.equal(await page.locator('[data-island-item-model] canvas').count(),0);
  await hit(b(ui.fish));assert.equal(await page.locator('li[data-fish-discovered=false] [data-island-item-inspect]').count(),0);
  await snap('aji',undefined,false);
  await hit(b(ui.bugs));await snap('butterfly',undefined,false);
  await hit(b(ui.sea));await snap('seaStar',mobile?null:'item-model-sea-star-ja.png',false);
  console.log('PASS '+(mobile?'EN touch':'JA desktop')+' models, both GLBs and encyclopedia');
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  assert.equal(saved.inventory.carrotSoup,1);assert.equal(saved.inventory.wood,2);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 await run(false);await run(true);if(!fishWave)await run(true,true);
 console.log('PASS launcher > island > bag, real meshes, item swaps and camera angle, six different item snapshots, fish/bug/sea discoveries, and lightweight mode without a canvas (JA desktop and EN touch).');
}finally{await browser?.close();await vite?.close();}
