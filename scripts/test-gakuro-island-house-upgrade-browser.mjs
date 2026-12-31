import {activateIslandNearby} from './fixtures/island-current-entry.mjs';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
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
 await card.waitFor();
 // Shape a legitimate previous tent save with earned materials; the actual upgrade is only via the UI.
 const outside=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const state=e.createIsland({mode:'real',name:'こもれび島',playerName:'ひなた',seed:'ribbon-river'});
  const world=e.getIsland(state.seed),hall=world.entities.find(x=>x.id==='hall');
  state.position={x:hall.x,z:hall.z+1};
  if(!e.canWalk(world,state.position))throw Error('Physical workshop door is blocked');
  state.inventory.wood=8;state.inventory.stone=5;state.inventory.lantern=1;state.coins=160;
  state.homeFurnishings=[{item:'lantern',x:1,z:2,rotation:0}];
  localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
  return state.position.x+','+state.position.z;
 });
 const energy=()=>page.locator('[data-island-energy]').getAttribute('data-island-energy').then(Number);
 const fieldPosition=()=>page.locator('[data-island-position]').getAttribute('data-island-position');
 const save=()=>page.evaluate(async()=>{const e=await import('/src/mini-games/gakuro-island/engine.ts');return e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));});
 const start=async()=>{await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();};
 await start();assert.equal(await fieldPosition(),outside);
 await activateIslandNearby(page,'工作台を開く',l=>l.tap());
 const shop=page.getByRole('dialog',{name:'工作台'}),request=shop.locator('[data-house-request]'),yes=shop.locator('[data-house-confirm]');
 await shop.locator('[data-island-service=home]').tap();
 await request.tap();await yes.waitFor();await shop.getByRole('button',{name:'やめる',exact:true}).tap();assert.equal(await yes.count(),0);
 assert.equal((await save()).coins,160);
 const before=await energy();
 await request.tap();await yes.tap();
 await shop.locator('[data-house-stage=cottage]').waitFor();assert.equal(await request.count(),0);
 assert.equal(await energy(),before-1);const upgraded=await save();
 assert.equal(upgraded.coins,0);assert.equal(upgraded.inventory.wood,0);assert.equal(upgraded.inventory.stone,0);
 assert.equal(upgraded.homeLevel,1);assert.equal(upgraded.homeFurnishings[0].x,1);
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 await button('アイランドノート').tap();await button('設定').tap();
 const quality=page.getByLabel('軽い画質にする');if(await quality.isChecked())await quality.uncheck();
 if(await page.locator('[data-island-service-dialog][open]').count())await page.locator('[data-island-service-close]').tap();
   await button('閉じる').tap();
 const walkHome=async()=>{
  const keys=await page.evaluate(async()=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
   const s=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
   const {getIslandTraversal}=await import('/src/mini-games/gakuro-island/islandBridgeTopology.ts');
   const {nearbyIslandDoors}=await import('/src/mini-games/gakuro-island/islandDoorway.ts');
   const map=getIslandTraversal(s),door=h.homeEntrance(s);
   const [x,z]=document.querySelector('[data-island-position]').dataset.islandPosition.split(',').map(Number);
   const todo=[[{x,z},[]]],seen=new Set([x+','+z]);
   for(const [p,keys] of todo){
    if(h.enterHome({...s,position:p})&&nearbyIslandDoors([{key:'home',point:door}],p,q=>e.canWalk(map,q)).length)return {keys,door};
    for(const [dx,dz,k] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
     const q={x:p.x+dx,z:p.z+dz},id=q.x+','+q.z;if(!seen.has(id)&&e.canStepIslandSurface(s,p,q)){seen.add(id);todo.push([q,[...keys,k]]);}
    }
   }
  });
  assert(keys);for(const k of keys.keys){const before=await fieldPosition();await page.keyboard.press(k);assert.notEqual(await fieldPosition(),before,'Physical walk to the cottage');}return keys.door.x+','+keys.door.z;
 };
 const homeOutside=await walkHome();
 await activateIslandNearby(page,'マイハウスに入る',l=>l.tap());
 const house=page.getByRole('dialog',{name:'マイハウス'});
 await house.locator('[data-island-home-renderer=webgl] canvas').waitFor();
 assert.equal(await fieldPosition(),homeOutside,'Manual entry anchors to the physical front door');
 await house.getByRole('button',{name:'ビルド',exact:true}).tap();
 assert.equal(await house.locator('[data-home-tile]').count(),81);
 await house.locator('[data-island-home-position="3,8"]').waitFor();
 await house.locator('[data-home-tile="1,2"][data-home-tile-kind=lantern]').waitFor();
 await house.locator('[data-home-tile="8,8"]').tap();await house.locator('[data-home-place=lantern]').tap();
 await house.locator('[data-island-home-placed="2"]').waitFor();
 await page.screenshot({path:join(output,'cottage-furnished-phone.png')});
 await house.getByRole('button',{name:'島へ出る',exact:true}).tap();
 assert.equal(await fieldPosition(),homeOutside);
 await button('島のタイトルへ').click();await page.reload();await start();
 assert.equal(await fieldPosition(),homeOutside);await activateIslandNearby(page,'マイハウスに入る',l=>l.tap());
 await house.getByRole('button',{name:'ビルド',exact:true}).tap();
 await house.locator('[data-home-tile="1,2"][data-home-tile-kind=lantern]').waitFor();
 await house.locator('[data-home-tile="8,8"][data-home-tile-kind=lantern]').waitFor();
 assert.equal(await house.locator('[data-home-tile]').count(),81);
 assert.deepEqual(errors,[]);
 console.log('PASS actual cottage upgrade, cancel is free, atomic costs, preserved furniture, 9×9 3D extension, furniture in new tiles, exit and reload');console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
