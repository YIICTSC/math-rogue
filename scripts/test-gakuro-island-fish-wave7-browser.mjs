import assert from 'node:assert/strict';
import {armCivicStop,civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-fish-wave7-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-museum-motion',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const context=await browser.newContext({locale:'ja-JP',viewport:{width:960,height:640}});
  try{
   const hero='magic-minato';
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(55000);
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang=ja',{waitUntil:'commit'});
   await page.locator("[data-mini-game-id=GAKURO_ISLAND]").waitFor();

   await page.evaluate(async({key,time,hero})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time),w=e.getIslandForState(s);
    const door=e.islandFacilityDoor(w,'facility-museum');if(!door)throw Error('Missing museum');
    s.position={x:door.x,z:door.z};s.coins=103;s.energy=17;
    s.inventory.islandBarbel=1;s.inventory.islandStingray=1;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
   },{key,time,hero});
   const act=loc=>loc.click(),f=page.locator('[data-island-phase=field]');
   const aft=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-museum]'),enterDoor=page.locator('[data-island-facility-entry=facility-museum]');
   const render=room.locator('[data-museum-renderer=webgl]');
   const choose=async(i,id)=>{await room.locator('.island-museum-rooms button').nth(i).press('Enter');await room.and(page.locator('[data-museum-room='+id+']')).waitFor();};
   async function enter(reload=false){
    if(reload)await page.reload({waitUntil:'commit'});
    await page.locator('[data-mini-game-id=GAKURO_ISLAND]').press('Enter');
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:'計算',exact:true}));await act(picker.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
    await act(picker.getByRole('button',{name:/この条件で開始/}));await act(page.getByRole('button',{name:/つづきから/}));await f.waitFor();
   }
   async function move(x,z,dx,dz,key){
    const stop=await armCivicStop(page,{attr:'data-museum-position',x,z,dx,dz,key,tolerance:.13,axisTolerance:.25,touch:false});
    await page.keyboard.down(key);try{await stop();}finally{await page.keyboard.up(key);}
   }

   await enter();await enterDoor.waitFor();await act(enterDoor);
   await choose(1,'fish');await render.waitFor();

   const button=name=>room.getByRole('button',{name,exact:true});
   const taxa=['islandBarbel','islandStingray'];
   for(const id of taxa){
    assert.equal(await room.locator('[data-museum-exhibit='+id+']').getAttribute('data-placed'),'false');
    await button('寄贈カウンター').press('Enter');
    await room.locator('[data-museum-donate='+id+']').press('Enter');
    await button('展示室に戻る').press('Enter');
    assert.equal(await room.locator('[data-museum-exhibit='+id+']').getAttribute('data-placed'),'true');
   }
   for(const [id,x,dx,label,angle,slot] of [
    ['islandBarbel',2.38,-1,'new-river-3d-side','side','1,5.89'],
    ['islandStingray',5.62,1,'new-ocean-3d-above','above','7,5.89'],
   ]){
    assert.equal(await room.locator('[data-museum-exhibit='+id+']').getAttribute('data-museum-slot'),slot);
    await move(x,6,dx,0,dx<0?'KeyA':'KeyD');
    await button('展示を調べる').press('Enter');
    const preview=room.locator('[data-museum-inspected='+id+'] [data-island-fossil-model='+id+'][data-island-fossil-renderer=ready]');
    await preview.locator('canvas').waitFor();
    await room.locator('[data-museum-angle='+angle+']').press('Enter');
    assert.equal(await preview.getAttribute('data-island-specimen-angle'),angle);
    await civicScreenshot(context,page,output,label);
    await button('展示室に戻る').press('Enter');
   }
   // Re-enter the game from the launcher through the public resume flow.
   await enter(true);
   const saved=await aft();
   for(const id of taxa){assert.equal(saved.fishDonations[id],true);assert.equal(saved.inventory[id],0);}
   assert.deepEqual(errors,[]);
   console.log('PASS aquarium: donate two new fish, walk to both new tanks, real WebGL side/top inspection, persistent on reload; '+output);
  }finally{await context.close();}
}finally{await browser?.close();await vite?.close();}
