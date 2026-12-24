import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.ISLAND_HOME_SCREENSHOTS?resolve(process.env.ISLAND_HOME_SCREENSHOTS):await mkdtemp(join(tmpdir(),'island-study-desk-'));
await mkdir(output,{recursive:true});
const fixture='/island-study-desk';
const errors=[];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:4196,hmr:false,watch:null},plugins:[{name:'island-desk',configureServer(s){s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const [mode,width,height,level] of [['normal',1200,760,0],['failure',390,844,0],['low',844,390,1],['late',844,390,0]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:mode!=='normal',locale:'ja-JP'});
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
  const b=(name)=>page.getByRole('button',{name,exact:true});
  let fetches=0,releaseAsset;
  await page.route('**/island-home-study-desk.glb*',async route=>{
   fetches++;
   if(mode==='late')await new Promise(r=>{releaseAsset=r;});
   if(mode==='failure')await route.abort();else await route.continue();
  });
  await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+fixture,{waitUntil:'domcontentloaded'});
  const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');await card.waitFor();
  await page.evaluate(async({mode,level})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
   const state=e.createIsland({mode:'real',name:'こもれび島',playerName:'ひなた',seed:'ribbon-river'});
   const traversal=await import('/src/mini-games/gakuro-island/islandBridgeTopology.ts');
   const world=traversal.getIslandTraversal(state),hall=world.entities.find(x=>x.id==='hall');
   // Front-facing interaction is relative to the actual public doorway, not any tile beside the hall.
   const hallDoor={x:hall.x,z:hall.z+1},hallApproach={x:hallDoor.x,z:hallDoor.z+1};
   if(!e.canWalk(world,hallDoor)||!e.canWalk(world,hallApproach))throw Error('Expected a walkable workshop approach');
   state.position=mode==='normal'?hallApproach:h.homeEntrance(state);
   state.homeLevel=level;state.inventory.wood=3;state.inventory.stone=1;state.inventory.studyDesk=1;
   state.homeFurnishings=[{item:'bench',x:2,z:3,rotation:0},{item:'lantern',x:5,z:2,rotation:1}];
   const versioned=JSON.parse(e.writeIslandSave(state));
   if(mode==='normal')delete versioned.state.inventory.studyDesk;
   localStorage.setItem(e.ISLAND_SAVE_KEY,JSON.stringify(versioned));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',mode==='low'?'low':'normal');
  },{mode,level});
  const choose=async()=>{
   await card.click();const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
   await page.getByRole('button',{name:/つづきから/}).click();
  };
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
  await choose();
  if(mode==='normal'){
   const initial=await read();
   const hallEntry=page.locator('[data-island-door-entry=hall]').filter({hasText:'工作台を開く'});
   await hallEntry.click();
   // The public interaction moves the live player to the real entrance; autosave is asynchronous.
   const atWorkshop={x:initial.position.x,z:initial.position.z-1};
   await page.locator('[data-island-phase=field][data-island-position="'+atWorkshop.x+','+atWorkshop.z+'"]').waitFor({state:'attached'});
   await page.getByRole('dialog',{name:'工作台'}).waitFor();
   await page.locator('[data-island-service=craft]').click();
   const recipe=page.getByRole('dialog',{name:'工作台'}).locator('li').filter({hasText:'学習机'});
   await recipe.getByRole('button',{name:'作る',exact:true}).click();
   const crafted=await read();
   assert.equal(crafted.inventory.studyDesk,1);assert.equal(crafted.inventory.wood,0);assert.equal(crafted.inventory.stone,0);
   assert.equal(crafted.coins,initial.coins);assert.deepEqual(crafted.position,atWorkshop,'craft saves the actual doorway position');
   if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').click();
   await b('閉じる').click();
   const route=await page.evaluate(async()=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
    const traversal=await import('/src/mini-games/gakuro-island/islandBridgeTopology.ts'),doorway=await import('/src/mini-games/gakuro-island/islandDoorway.ts');
    const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY)),world=traversal.getIslandTraversal(state),goal=h.homeEntrance(state);
    const queue=[[state.position,[]]],seen=new Set([state.position.x+','+state.position.z]);
    for(const [p,keys] of queue){
     if(doorway.nearbyIslandDoors([{key:'home',point:goal}],p,q=>e.canWalk(world,q)).length)return keys;
     for(const [dx,dz,key] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
      const q={x:p.x+dx,z:p.z+dz},id=q.x+','+q.z;
      if(!seen.has(id)&&e.canWalk(world,q)){seen.add(id);queue.push([q,[...keys,key]]);}
     }
    }
   });
   assert(route);
   for(const key of route)await page.keyboard.press(key);
  }
  const door=page.locator('[data-island-enter-home]');
  await door.click();
  const home=page.getByRole('dialog',{name:level?'マイハウス':'マイテント'});
  await home.getByRole('button',{name:'ビルド',exact:true}).click();
  assert.equal(await home.locator('[data-home-tile-kind=bench]').count(),2);
  assert.equal(await home.locator('[data-home-tile-kind=lantern]').count(),1);
  assert.equal(fetches,0,'no desk asset request before placing one');
  const deskTile=home.locator('[data-home-tile="1,2"]');await deskTile.click();
  await home.locator('[data-home-place=studyDesk]').click();
  await deskTile.locator('xpath=self::*[@data-home-tile-kind="studyDesk"]').waitFor();
  assert.equal(await home.locator('[data-home-tile-kind=studyDesk]').count(),1);
  assert.equal((await read()).inventory.studyDesk,0);
  if(mode==='late'){
   await page.waitForFunction(()=>!!document.querySelector('[data-island-home-desk-model=fallback]'));
   for(let i=0;i<20&&!releaseAsset;i++)await page.waitForTimeout(50);
   assert(releaseAsset);
   await b('島へ出る').click();releaseAsset();await page.waitForTimeout(450);
   assert.equal(await home.count(),0);
   await page.close();continue;
  }
  const renderer=mode==='normal'?'[data-island-home-desk-model=glb] canvas':mode==='low'?'[data-island-home-renderer=grid]':'[data-island-home-desk-model=fallback] canvas';
  await home.locator(renderer).waitFor({state:mode==='low'?'attached':'visible'});
  assert.equal(fetches,mode==='low'?0:1);
  await home.locator('[data-home-action=rotate]').click();
  assert.equal((await read()).homeFurnishings.find(x=>x.item==='studyDesk').rotation,1);
  assert.equal(fetches,mode==='low'?0:1,'rotate reuses geometry without a second fetch');
  await page.screenshot({path:join(output,'island-study-desk-'+mode+'.png')});
  await b('島へ出る').click();
  if(mode==='normal'){await page.reload();await choose();}
  await door.click();await b('ビルド').click();
  await deskTile.locator('xpath=self::*[@data-home-tile-kind="studyDesk"]').waitFor();
  await deskTile.click();await home.locator('[data-home-action=remove]').click();
  const returned=await read();
  assert.equal(returned.inventory.studyDesk,1);
  assert.deepEqual(returned.homeFurnishings,[{item:'bench',x:2,z:3,rotation:0},{item:'lantern',x:5,z:2,rotation:1}]);
  if(mode==='low')assert.equal(fetches,0);
  await page.close();console.log('PASS',mode,'actual indoor room, desk position, inventory and compatibility');
 }
 assert.deepEqual(errors,[]);
 console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
