import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.ISLAND_HOME_SCREENSHOTS?resolve(process.env.ISLAND_HOME_SCREENSHOTS):await mkdtemp(join(tmpdir(),'island-home-bed-'));
await mkdir(output,{recursive:true});
let vite,browser;
try{
 const fixture='/island-home-bed';
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-bed',configureServer(s){
   s.middlewares.use(fixture,async(_req,res)=>{
    res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
 const legacy=[{item:'bench',x:2,z:3,rotation:0},{item:'lantern',x:5,z:2,rotation:1},{item:'studyDesk',x:5,z:3,rotation:1}];
 const errors=[];
 for(const [mode,width,height,level] of [['normal',1200,760,0],['missing',390,844,0],['low',844,390,1]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:mode!=='normal',locale:'ja-JP'});
  let page,fetches=0;
  await context.route('**/island-home-round-bed.glb*',async route=>{
   fetches++;
   if(mode==='missing')await route.fulfill({status:404,body:''});else await route.continue();
  });
  const load=async()=>{
   await page?.close();page=await context.newPage();
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
   await page.goto(url,{waitUntil:'commit'});
   await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').waitFor();
  };
  await load();
  await page.evaluate(async({mode,level,legacy})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
   const state=e.createIsland({mode:'real',name:'こもれび島',playerName:'ひなた',seed:'ribbon-river'});
   const traversal=await import('/src/mini-games/gakuro-island/islandBridgeTopology.ts');
   const world=traversal.getIslandTraversal(state),hall=world.entities.find(x=>x.id==='hall');
   // Stand on the public-facing side of the actual workshop doorway.
   const hallDoor={x:hall.x,z:hall.z+1},hallApproach={x:hallDoor.x,z:hallDoor.z+1};
   if(!e.canWalk(world,hallDoor)||!e.canWalk(world,hallApproach))throw Error('Expected a walkable workshop approach');
   state.position=mode==='normal'?hallApproach:h.homeEntrance(state);
   state.homeLevel=level;state.inventory.wood=4;state.inventory.stone=1;state.inventory.bed=1;state.energy=13;
   state.homeFurnishings=legacy;
   const record=JSON.parse(e.writeIslandSave(state));
   if(mode==='normal')delete record.state.inventory.bed;
   localStorage.setItem(e.ISLAND_SAVE_KEY,JSON.stringify(record));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',mode==='low'?'low':'normal');
  },{mode,level,legacy});
  await load();
  const b=name=>page.getByRole('button',{name,exact:true});
  const choose=async()=>{
   await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
   const entry=page.locator('[data-island-problem-entry]');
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
   const atWorkshop={x:initial.position.x,z:initial.position.z-1};
   await page.locator('[data-island-phase=field][data-island-position="'+atWorkshop.x+','+atWorkshop.z+'"]').waitFor({state:'attached'});
   const workbench=page.getByRole('dialog',{name:'工作台'});await workbench.waitFor();
   assert.equal(await workbench.locator('[data-island-recipe=bed]').count(),0,'Craft actions are hidden until their category opens');
   await workbench.getByRole('button',{name:'道具をつくる',exact:true}).click();
   const recipe=workbench.locator('li').filter({hasText:'まるい島のベッド'});
   const craft=recipe.getByRole('button',{name:'作る',exact:true});
   await page.evaluate(()=>{
    const setItem=Storage.prototype.setItem;
    window.undoBedSaveFailure=()=>{Storage.prototype.setItem=setItem;};
    Storage.prototype.setItem=function(key,value){
     if(key==='gakuro-island-save-v1'&&JSON.parse(value).state.inventory.bed===1)throw new DOMException('QA','QuotaExceededError');
     return setItem.call(this,key,value);
    };
   });
   await craft.click();
   await page.getByRole('dialog',{name:'工作台'}).getByText('保存できなかったため変更していません。',{exact:true}).waitFor();
   const failed=await read();
   assert.deepEqual([failed.inventory.bed??0,failed.inventory.wood,failed.inventory.stone,failed.energy],[0,4,1,13]);
   await page.evaluate(()=>window.undoBedSaveFailure());
   await craft.click();
   const crafted=await read();
   assert.deepEqual([crafted.inventory.bed,crafted.inventory.wood,crafted.inventory.stone,crafted.energy,crafted.coins],[1,0,0,13,0]);
   assert.deepEqual(crafted.position,atWorkshop,'craft saves the actual doorway position');
   if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').click();
   await b('閉じる').click();
   const path=await page.evaluate(async()=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
    const traversal=await import('/src/mini-games/gakuro-island/islandBridgeTopology.ts'),doorway=await import('/src/mini-games/gakuro-island/islandDoorway.ts');
    const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY)),world=traversal.getIslandTraversal(state),goal=h.homeEntrance(state);
    const q=[[state.position,[]]],seen=new Set([state.position.x+','+state.position.z]);
    for(const [p,keys] of q){
     if(doorway.nearbyIslandDoors([{key:'home',point:goal}],p,n=>e.canWalk(world,n)).length)return keys;
     for(const [dx,dz,key] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
      const n={x:p.x+dx,z:p.z+dz},id=n.x+','+n.z;
      if(!seen.has(id)&&e.canWalk(world,n)){seen.add(id);q.push([n,[...keys,key]]);}
     }
    }
   });
   assert(path);for(const key of path)await page.keyboard.press(key);
  }
  const enter=async()=>{
   await page.locator('[data-island-enter-home]').click();
   const modal=page.getByRole('dialog',{name:level?'マイハウス':'マイテント'});
   await modal.getByRole('button',{name:'ビルド',exact:true}).click();
   return modal;
  };
  let home=await enter();
  assert.equal(fetches,0,'zero requests without a placed bed');
  assert.equal(await home.locator('[data-home-tile-kind=bench]').count(),2);
  assert.equal(await home.locator('[data-home-tile-kind=studyDesk]').count(),1);
  const at=(x,z)=>home.locator('[data-home-tile="'+x+','+z+'"]');
  await at(3,level?7:5).click();await home.locator('[data-home-place=bed]').click();
  await home.getByText('出入口を空けておこう。',{exact:true}).waitFor();
  assert.equal((await read()).inventory.bed,1);
  assert.equal(fetches,0);
  await at(1,2).click();await home.locator('[data-home-place=bed]').click();
  assert.equal(await at(1,2).getAttribute('data-home-tile-kind'),'bed');
  assert.equal(await at(1,3).getAttribute('data-home-tile-kind'),'bed');
  assert.equal((await read()).inventory.bed,0);
  const renderer=mode==='normal'?'[data-island-home-bed-model=glb] canvas':mode==='low'?'[data-island-home-renderer=grid]':'[data-island-home-bed-model=fallback] canvas';
  await home.locator(renderer).waitFor({state:mode==='low'?'attached':'visible'});
  assert.equal(fetches,mode==='low'?0:1);
  await at(1,3).click();await home.locator('[data-home-action=rotate]').click();
  assert.equal(await at(0,2).getAttribute('data-home-tile-kind'),'bed');
  assert.equal(await at(1,3).getAttribute('data-home-tile-kind'),'empty');
  assert.equal((await read()).homeFurnishings.find(x=>x.item==='bed').rotation,1);
  assert.equal(fetches,mode==='low'?0:1);
  if(process.env.ISLAND_HOME_SCREENSHOTS)await page.screenshot({path:join(output,'island-home-bed-'+mode+'.png'),timeout:15000});
  await b('島へ出る').click();
  if(mode==='normal'){
   home=await enter();await home.locator(renderer).waitFor();
   assert.equal(fetches,1,'returning into the room uses cached model bytes');
   await b('島へ出る').click();await load();await choose();
  }
  home=await enter();
  assert.equal(await at(1,2).getAttribute('data-home-tile-kind'),'bed');
  await at(0,2).click();await home.locator('[data-home-action=remove]').click();
  const returned=await read();
  assert.equal(returned.inventory.bed,1);
  assert.deepEqual(returned.homeFurnishings,legacy);
  assert.deepEqual([returned.energy,returned.coins],[13,0]);
  if(mode==='low')assert.equal(fetches,0);
  await context.close();
  console.log('PASS',mode,width,height,'normal entry, original room furniture, 1x2, rotation, save and return; '+fetches+' requests');
 }
 assert.deepEqual(errors,[]);
}finally{await browser?.close();await vite?.close();}
