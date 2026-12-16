import {armCivicStop} from './fixtures/island-civic-room-proof.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[],fallback=process.env.ISLAND_BAMBOO_2D==='1';
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage',...fallback?['--disable-webgl']:[]]});
 const page=await browser.newPage({viewport:{width:fallback?844:390,height:fallback?390:844},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');

 const fixture=await page.evaluate(async({fallback})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const state=e.createIsland({seed:'sunrise-mile',name:'たけ島',playerName:'旅人',mode:'real'});
  const dock=e.getIsland(state.seed).entities.find(el=>el.id==='dock');
  if(!dock||!e.canWalk(e.getIsland(state.seed),dock))return null;
  state.position={x:dock.x,z:dock.z};state.inventory.wood=8;
  localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2',fallback?'low':'normal');
  return state.position;
 },{fallback});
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
 const save=()=>page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  return e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
 });
 const press=async route=>{for(const key of route)await page.keyboard.press(key);};
 const trip=page.locator('[data-island-bamboo-trip]');
 const depart=page.locator('[data-island-bamboo-depart]');
 const boat=button('船で本島へ帰る');
 const pier=page.locator('[data-island-harbor]');
 const board=async(ready)=>{
  await page.locator('[data-island-harbor-entry]').click();await pier.waitFor();
  const step=async(x,z,dx,dz,key)=>{
   const stop=await armCivicStop(page,{attr:'data-harbor-pose',x,z,dx,dz,key,tolerance:.20,touch:false,axisTolerance:.38});
   await page.keyboard.down(key);try{await stop();}finally{await page.keyboard.up(key);}
  };
  await step(3,2,0,-1,'KeyW');await step(5,2,1,0,'KeyD');
  await pier.and(page.locator('[data-harbor-station="2"]')).waitFor();
  await pier.locator('[data-island-service-interact]').click();
  const boardingMenu=pier.locator('[data-island-service-dialog][open]');
  await boardingMenu.locator('[data-harbor-boarding='+(ready?'ready':'already-sailed')+']').waitFor();
  if(ready){await pier.locator('[data-harbor-review]').click();await depart.click();}
 };
 const position=()=>trip.getAttribute('data-trip-position');
 await choose();await board(true);await trip.waitFor();
 assert.equal(await position(),'7,9');
 assert.equal((await save()).inventory.wood,8);
 await page.keyboard.press('ArrowLeft');
 assert.equal(await position(),'7,9','cannot walk on the sea');
 const routes=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const b=await import('/src/mini-games/gakuro-island/islandBambooExpedition.ts');
  const current=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY)).bambooExpedition.active;
  const map=b.bambooMap(current.key);
  const keys=[[0,-1,'ArrowUp'],[-1,0,'ArrowLeft'],[1,0,'ArrowRight'],[0,1,'ArrowDown']];
  const bfs=(start,end)=>{
   const seen=new Set(),q=[[start,[]]];
   for(const [point,history] of q){
    const k=point.x+','+point.z;if(seen.has(k))continue;seen.add(k);
    if(point.x===end.x&&point.z===end.z)return history;
    for(const [dx,dz,key] of keys){
     const step={x:point.x+dx,z:point.z+dz};
     if(b.canWalkBamboo(map,step))q.push([step,[...history,key]]);
    }
   }
   return null;
  };
  const goal=map.harvests[0].approach;
  return {out:bfs(map.dock,goal),back:bfs(goal,map.dock),goal:goal.x+','+goal.z};
 });
 await press(routes.out);assert.equal(await position(),routes.goal);
 assert.equal(await boat.isDisabled(),true,'return only from the dock');
 await button('竹を採る').click();
 assert.equal(await trip.getAttribute('data-trip-picked'),'1');
 assert.equal((await save()).inventory.wood,8,'cargo isolated until return');
 await button('荷物を残して帰る').click();await button('やめる').click();
 assert.equal(await trip.getAttribute('data-trip-picked'),'1','cancelled abandonment did not lose cargo');
 await trip.locator(`[data-bamboo-renderer="${fallback?'2d':'webgl'}"]`).waitFor();
 await page.screenshot({path:join(output,'bamboo-gathered.png')});
 await button('保存してタイトルへ').click();
 await page.getByRole('button',{ name:/つづきから/ }).click();
 await trip.waitFor();assert.equal(await position(),routes.goal);
 await page.reload();await choose();await trip.waitFor();
 assert.equal(await position(),routes.goal);assert.equal(await trip.getAttribute('data-trip-picked'),'1');
 await press(routes.back);assert.equal(await position(),'7,9');
 await page.evaluate(()=>{
  window.fakeSave=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(k==='gakuro-island-save-v1')throw new Error('test save unavailable');
   return window.fakeSave.call(this,k,v);
  };
 });
 await boat.click();
 assert.equal(await trip.getAttribute('data-trip-picked'),'1','failed return retains cargo');
 assert.equal((await save()).inventory.wood,8,'failed return does not credit wood');
 await page.evaluate(()=>{Storage.prototype.setItem=window.fakeSave;});
 await boat.click();await trip.waitFor({state:'hidden'});
 assert.equal((await save()).inventory.wood,9);
 await board(false);
 assert.equal(await depart.count(),0);
 assert.equal(await trip.count(),0,'cannot sail twice in a day');
 assert.equal((await save()).inventory.wood,9);
 assert.deepEqual(errors,[]);console.log('PASS browser Bamboo Islet: dock, walk, gather, resume, cancelled abandon, failed save, return exactly once: '+output);
}finally{await browser?.close();await vite?.close();}
