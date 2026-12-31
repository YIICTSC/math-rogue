import {activateIslandNearby} from './fixtures/island-current-entry.mjs';
import assert from 'node:assert/strict';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';
import {armCivicStop,civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-fish-wave20-'));
await mkdir(output,{recursive:true});
const time=new Date('2026-07-05T11:00:00+09:00').valueOf(),key='gakuro-island-save-v1';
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
 const context=await browser.newContext({locale:'ja-JP',timezoneId:'Asia/Tokyo',viewport:{width:960,height:640}});
  try{
   const hero='magic-minato';
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.setDefaultTimeout(55000);
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang=ja',{waitUntil:'commit'});
   await page.locator("[data-mini-game-id=GAKURO_ISLAND]").waitFor();

   const id='islandRockpoolBlenny',station='waterline-rockpool';
   const sample=await page.evaluate(async({key,time,hero,id,station})=>{
    const [e,f,c,l]=await Promise.all([import('/src/mini-games/gakuro-island/engine.ts'),import('/src/mini-games/gakuro-island/fishing.ts'),import('/src/mini-games/gakuro-island/fishCatalog.ts'),import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts')]);
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time),w=e.getIslandForState(s);
    const door=e.islandFacilityDoor(w,'facility-museum');if(!door)throw Error('Missing museum door');
    // A genuine rocky shore; only the rod and ordinary game funds are seeded.
    // The target is not in inventory, the fishing log or museum donations.
    s.position={x:6,z:22};s.coins=103;s.energy=17;s.inventory.rod=1;
    const spot=f.waterlineFishingSpot(s);
    if(!spot||spot.habitat!=='waterline-rockpool'||e.getTile(w,spot.x,spot.z)?.terrain!=='sea')throw Error('Ribbon River rocky shore fixture no longer valid');
    const pool=f.fishInWater('sea',e.getConditions(s),'waterline-rockpool'),index=pool.indexOf(id),roll=(index+.3)/pool.length;
    if(index<0||f.castLine(s,1000,.97,roll,'waterline')?.fish!==id||f.castLine(s,1000,.97,roll)?.fish===id)
     throw Error('Only the new opt-in cast at the real coast should catch '+id);
    const guide=l.MUSEUM_ROOM_STATIONS.fish.find(s=>s.id===station);
    if(!guide||!l.museumSideFishBasinReach(guide,{x:4.50,z:2.37})||s.inventory[id]||s.fishLog[id]||s.fishDonations[id])
     throw Error('Guide or clean catch fixture invalid');
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {roll,name:c.FISH_CATALOG[id].names[0],door:door.x+','+door.z};
   },{key,time,hero,id,station});
   const act=loc=>loc.click(),f=page.locator('[data-island-phase=field]');
   const aft=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-museum]'),enterDoor=page.locator('[data-island-facility-entry=facility-museum]');
   const render=room.locator('[data-museum-renderer=webgl]');
   let stage='enter island';
   const firstFrame=()=>render.and(room.locator('[data-museum-motion-state]')).locator('canvas').waitFor();
   const choose=async()=>{
    stage='entry gallery first WebGL frame';
    await room.and(page.locator('[data-museum-room=fossil][data-museum-mode=walk]')).waitFor({state:'visible'});
    await firstFrame();
    const priorCanvas=await render.locator('canvas').elementHandle();
    stage='open aquarium with real pointer';
    const aquarium=room.getByRole('button',{name:'魚の水族館',exact:true});
    await aquarium.click({noWaitAfter:true});
    await room.and(page.locator('[data-museum-room=fish][data-museum-mode=walk]')).waitFor();
    assert.equal(await render.locator('canvas').evaluate((canvas,old)=>canvas===old,priorCanvas),true,'gallery switch must keep the existing WebGL context');
    stage='aquarium first WebGL frame';
    await firstFrame();
    assert.equal(await aquarium.getAttribute('aria-pressed'),'true');
    await priorCanvas.dispose();
   };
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

   async function reachGuide(){
    // The original narrow lane stays exactly x=4 for three discrete
    // game input steps; then approach the blue guide via held-key walking.
    assert.equal(await room.getAttribute('data-museum-position'),'4.000,6.000');
    for(let row=5;row>=3;row--){
     await page.keyboard.press('ArrowUp');
     await page.waitForFunction(expected=>document.querySelector('[data-island-museum]')?.getAttribute('data-museum-position')===expected,'4.000,'+row+'.000');
    }
    await move(4,2.37,0,-1,'KeyW');
    await move(4.50,2.37,1,0,'KeyD');
    const near=room.locator('[data-museum-side-fish='+station+']');
    await near.waitFor();
    const [x,z]=(await room.getAttribute('data-museum-position')).split(',').map(Number);
    assert(Math.abs(x-4.5)<=.28&&Math.abs(z-2.37)<=.54,'real movement reached the documented guide');
    return near;
   }
   async function inspectAtGuide(){
    const inspect=await reachGuide();
    await inspect.click({noWaitAfter:true});
    const preview=room.locator('[data-museum-inspected='+id+'] [data-island-fossil-model='+id+'][data-island-fossil-renderer=ready]');
    await preview.locator('canvas').waitFor();
    return preview;
   }

   try{
   await enter();
   stage='cast and reel on the actual rocky shoreline';
   assert.equal(await f.getAttribute('data-island-position'),'6,22');
   const cast=page.locator('[data-island-waterline-fishing=waterline-rockpool]');
   await activateIslandNearby(page,cast,async action=>{
    if(action!==cast){await action.click();return;}
    await action.evaluate((button,roll)=>{
    button.addEventListener('click',()=>{
     const original=Math.random;let n=0;
     const caster=()=>{n++;if(n===2)Math.random=original;return n===1?.97:roll;};
     Math.random=caster;
     setTimeout(()=>{if(Math.random===caster)Math.random=original;},0);
    },{capture:true,once:true});
    // Reel through the public control immediately on a naturally delivered bite.
    const observer=new MutationObserver(()=>{
     if(!document.querySelector('[data-island-fishing=bite]'))return;
     const reel=[...document.querySelectorAll('button')].find(b=>b.textContent?.trim()==='ひきあげる');
     if(reel){observer.disconnect();reel.click();}
    });
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-island-fishing']});
    setTimeout(()=>observer.disconnect(),12000);
   },sample.roll);
   await action.click();
   });
   await page.getByText('つれた！ '+sample.name,{exact:true}).first().waitFor();
   const caught=await aft();assert.equal(caught.energy,16);assert.equal(caught.inventory[id],1);assert.equal(caught.fishLog[id],1);
   stage='walk the live game route to the museum';
   const steps=await walkToIslandFacility(page,'facility-museum',{avoidHarbor:true});
   assert(steps>=30,'must walk from rocky shore, not a museum-spawn fixture');
   assert.equal(await f.getAttribute('data-island-position'),sample.door);
   await enterDoor.waitFor();await enterDoor.click({noWaitAfter:true});await choose();

   stage='donate the real catch';
   const button=name=>room.getByRole('button',{name,exact:true});
   assert.equal(await room.locator('[data-museum-exhibit]').count(),100);
   const exhibit=room.locator('[data-museum-exhibit='+id+']');
   assert.equal(await exhibit.getAttribute('data-placed'),'false');
   assert.equal(await exhibit.getAttribute('data-museum-slot'),'8.63,2.38');
   await button('寄贈カウンター').press('Enter');
   await room.locator('[data-museum-donate='+id+']').press('Enter');
   await button('展示室に戻る').press('Enter');
   await firstFrame();
   assert.equal(await exhibit.getAttribute('data-placed'),'true');
   const donated=await aft();assert.equal(donated.energy,15);assert.equal(donated.inventory[id],0);assert.equal(donated.fishDonations[id],true);

   stage='follow the gallery aisle and inspect the side basin';
   const preview=await inspectAtGuide();
   await room.locator('[data-museum-angle=side]').press('Enter');
   assert.equal(await preview.getAttribute('data-island-specimen-angle'),'side');
   await civicScreenshot(context,page,output,'wave20-rockpool-blenny-side');
   await button('展示室に戻る').press('Enter');

   stage='reload and repeat aquarium guide from the resumed save';
   await enter(true);
   const saved=await aft();
   assert.equal(saved.inventory[id],0);assert.equal(saved.fishLog[id],1);assert.equal(saved.fishDonations[id],true);
   assert.equal(saved.coins,103);assert.equal(saved.energy,15);
   if(!await enterDoor.isVisible())await walkToIslandFacility(page,'facility-museum',{avoidHarbor:true});
   await enterDoor.waitFor();await enterDoor.click({noWaitAfter:true});await choose();
   await exhibit.and(room.locator('[data-placed=true]')).waitFor({state:'attached'});
   const resumed=await inspectAtGuide();
   await room.locator('[data-museum-angle=above]').press('Enter');
   assert.equal(await resumed.getAttribute('data-island-specimen-angle'),'above');
   await civicScreenshot(context,page,output,'wave20-rockpool-blenny-resumed-above');
   assert.deepEqual(errors,[]);
   console.log('PASS Wave20: genuine rocky shore → cast/reel → '+steps+' walked outdoor tiles → donation → guide via actual indoor walking → WebGL side view → reload and WebGL top view; '+output);
   }catch(error){
    const diagnostic=await Promise.race([page.evaluate(()=>{
     const museum=document.querySelector('[data-island-museum]'),canvas=museum?.querySelector('[data-museum-renderer]');
     return {position:museum?.getAttribute('data-museum-position'),room:museum?.getAttribute('data-museum-room'),mode:museum?.getAttribute('data-museum-mode'),renderer:canvas?.getAttribute('data-museum-renderer'),renderFrame:canvas?.getAttribute('data-museum-motion-state'),field:document.querySelector('[data-island-phase=field]')?.getAttribute('data-island-position'),openPanel:document.querySelector('.island-sheet > header h2')?.textContent,pressed:museum?.querySelector('.island-museum-rooms [aria-pressed=true]')?.textContent};
    }).catch(()=>null),new Promise(resolve=>{const timer=setTimeout(()=>resolve('renderer unresponsive'),3500);timer.unref();})]);
    console.error('Wave20 failed at '+stage+':',diagnostic,errors);
    await page.screenshot({path:join(output,'wave20-failed.png'),timeout:7500}).catch(()=>{});
    throw error;
   }
  }finally{await context.close();}
}finally{await browser?.close();await vite?.close();}
