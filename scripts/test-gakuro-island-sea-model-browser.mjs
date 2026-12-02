import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.GAKURO_SEA_SCREENSHOTS ? resolve(process.env.GAKURO_SEA_SCREENSHOTS) : await mkdtemp(join(tmpdir(),'gakuro-sea-gallery-'));
await mkdir(output,{recursive:true});
const localCache=await mkdtemp(join(tmpdir(),'gakuro-sea-vite-'));
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:localCache,logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-real-menu',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const mode of ['normal','404','low','cancel']){
  const page=await browser.newPage({viewport:{width:1280,height:800},locale:'ja-JP'});
  page.setDefaultTimeout(40000);
  const errors=[], requests=[], failed=[];
  const specimenRequest=/\/museum\/sea-life\/([a-zA-Z]+)\.glb$/;
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{const id=specimenRequest.exec(req.url())?.[1];if(id)requests.push(id);});
  page.on('requestfailed',req=>{if(specimenRequest.test(req.url()))failed.push(req.failure()?.errorText);});
  let release=()=>{};
  const waitAtNetwork=new Promise(resolve=>{release=resolve;});
  await page.route(specimenRequest,async route=>{
   if(mode==='404'&&route.request().url().endsWith('seaStar.glb')){await route.fulfill({status:404,body:'not found'});return;}
   if(mode==='cancel'){await waitAtNetwork;await route.continue().catch(()=>{});return;}
   await route.continue();
  });
  try {
   const button=(name)=>page.getByRole('button',{name,exact:true});
   await page.goto(url);
   await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').waitFor();
   // Synthetic save only: the browser enters by the real menu, but catching/donating each item is not exercised here.
   const before=await page.evaluate(async ({mode})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.createIsland({seed:'ribbon-river',name:'海の幸実験島',playerName:'しおかぜ',clockMode:'game',heroId:'high-school-warrior'});
    const world=e.getIsland(state.seed);
    const hall=world.entities.find(t=>t.id==='hall');
    const pos=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>e.canWalk(world,p)&&e.interact({...state,position:p}).code==='hall');
    if(!pos)throw Error('No reach point for island hall');
    const seaDonations=mode==='cancel'?{manilaClam:true,abalone:true}:{manilaClam:true,scallop:true,seaStar:true,abalone:true};
    const snapshot={...state,position:pos,seaDonations};
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(snapshot));
    localStorage.setItem('learning-rogue:gakuro-island:quality',mode==='low'?'low':'normal');
    return {seaDonations:snapshot.seaDonations,inventory:snapshot.inventory,energy:snapshot.energy};
   },{mode});
   await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
   await page.getByRole('button',{name:/^つづきから/}).click();
   await page.locator('[data-island-phase=field]').waitFor();
   await button('しらべる').click();
   await button('博物館に入る').click();
   const museum=page.locator('[data-island-museum]');
   const canvas=()=>museum.locator('[data-museum-renderer=webgl]');
   await canvas().locator('canvas').waitFor();
   await page.waitForFunction(()=>document.querySelector('[data-museum-renderer=webgl]')?.dataset.museumFixtures==='glb');
   assert.deepEqual(requests,[],'fossil entry does not request sea specimens');
   await button('海の幸展示室').click();
   await page.locator('[data-museum-room=sea] [data-museum-renderer=webgl][data-museum-fixtures=glb]').waitFor();
   const planned= mode==='cancel'?2:4;
   await canvas().and(page.locator('[data-island-museum-models="'+planned+'"]')).waitFor();
   assert.equal(await museum.locator('[data-museum-exhibit=abalone]').innerText(),'アワビ');
   assert.equal(await museum.locator('[data-museum-exhibit=manilaClam]').innerText(),'アサリ');
   assert.equal(await museum.locator('[data-museum-exhibit=octopus]').getAttribute('data-placed'),'false');
   if(mode==='cancel'){
    if(!requests.length)await page.waitForEvent('request',r=>specimenRequest.test(r.url()));
    assert.deepEqual(requests,['manilaClam'],'lazy single donated item; others stay unfetched');
    await button('魚の水族館').click();
    await museum.and(page.locator('[data-museum-room=fish]')).waitFor();
    await page.waitForFunction(()=>document.querySelector('[data-museum-renderer=webgl]')?.dataset.museumFixtures==='glb');
    release();
    await page.waitForTimeout(120);
    assert.equal(await canvas().getAttribute('data-island-sea-specimen-models'),'0');
    assert.ok(failed.some(e=>/ABORT/i.test(e??'')),'closing room aborts outstanding fetch');
   } else {
    const count=mode==='normal'?3:mode==='404'?2:0;
    await canvas().and(page.locator('[data-island-sea-specimen-models="'+count+'"]')).waitFor();
    assert.deepEqual([...requests].sort(),mode==='low'?[]:['manilaClam','scallop','seaStar']);
    await page.screenshot({path:join(output,'gakuro-sea-gallery-'+mode+'.png')});
    // Inspect works even if model loading was blocked.
    for(const key of ['ArrowLeft','ArrowUp','ArrowUp','ArrowUp'])await page.keyboard.press(key);
    await button('展示を調べる').click();
    await museum.getByRole('heading',{name:'アサリ'}).waitFor();
    await button('ヒトデ').click();
    await museum.getByRole('heading',{name:'ヒトデ'}).waitFor();
    await button('展示室に戻る').click();
   }
   const after=await page.evaluate(async()=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
    return {seaDonations:s.seaDonations,inventory:s.inventory,energy:s.energy};
   });
   assert.deepEqual(after,before,'presentation leaves donation flags, inventory and energy intact');
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({mode,requests,failed,syntheticDonationSave:true,unchanged:['seaDonations','inventory','energy']}));
  } finally {release();await page.close();}
 }
 console.log('real equipment gallery UI screenshots:',output);
} finally {await browser?.close();await vite?.close();}
