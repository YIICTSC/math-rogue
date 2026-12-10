import assert from 'node:assert/strict';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';
import {armCivicStop,civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-fish-wave12-'));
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

   const sample=await page.evaluate(async({key,time,hero})=>{
    const [e,f]=await Promise.all([import('/src/mini-games/gakuro-island/engine.ts'),import('/src/mini-games/gakuro-island/fishing.ts')]);
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time),w=e.getIslandForState(s);
    const door=e.islandFacilityDoor(w,'facility-museum');if(!door)throw Error('Missing museum');
    // Ribbon River's natural connected bank; untouched version-1 save.
    s.position={x:17,z:14};s.coins=103;s.energy=17;s.inventory.rod=1;
    const spot=f.fishingSpot(s);
    if(!spot||spot.water!=='river'||spot.x!==17||spot.z!==15||!f.connectedFishingWater(w,spot))throw Error('Expected the real extended river bank');
    const cond=e.getConditions(s),bonus=f.fishInWater('river',cond,'connected'),index=bonus.indexOf('islandJapaneseDace');
    if(index<0)throw Error('Expected Japanese dace in the real summer connected pool');
    const roll=(index+.3)/bonus.length,ordinary=f.fishInWater('river',cond);
    const old=ordinary[Math.floor(roll*ordinary.length)];
    if(old!=='medaka'||f.castLine(s,1000,.929,roll)?.fish!==old||f.castLine(s,1000,.97,roll)?.fish!=='islandJapaneseDace')
     throw Error('The same species roll should preserve medaka outside the bonus window');
    s.inventory.islandMandarinfish=1;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {roll,ordinaryId:old};
   },{key,time,hero});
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

   try{
   await enter();
   stage='two actual river catches';
   assert.equal(await f.getAttribute('data-island-position'),'17,14');
   async function catchWith(waitRoll,fish,id){
    const cast=page.getByRole('button',{name:'つりをする',exact:true});
    await cast.evaluate((button,{wait,roll})=>{
    button.addEventListener('click',()=>{
     const original=Math.random;let n=0;
     // Supply exactly the two RNG inputs to production castLine on this click.
     const caster=()=>{n++;if(n===2)Math.random=original;return n===1?wait:roll;};
     Math.random=caster;
     // Native listener microtasks can run before subsequent listeners.
     setTimeout(()=>{if(Math.random===caster)Math.random=original;},0);
    },{capture:true,once:true});
    // Perform the ordinary reel action as soon as the actual bite UI appears.
    // This catches the short window even on a slow, shared runner.
    const observer=new MutationObserver(()=>{
     if(!document.querySelector('[data-island-fishing=bite]'))return;
     const reel=[...document.querySelectorAll('button')].find(b=>b.textContent?.trim()==='ひきあげる');
     if(!reel)return;
     observer.disconnect();reel.click();
    });
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-island-fishing']});
    setTimeout(()=>observer.disconnect(),12000);
   },{wait:waitRoll,roll:sample.roll});
    await cast.click();
    await page.getByText(new RegExp('つれた！.*'+fish)).first().waitFor();
    const result=await aft();assert.equal(result.inventory[id],1);assert.equal(result.fishLog[id],1);
    return result;
   }
   const old=await catchWith(.929,'メダカ',sample.ordinaryId);assert.equal(old.energy,16);
   const caught=await catchWith(.97,'ウグイ','islandJapaneseDace');assert.equal(caught.energy,15);
   stage='walk into museum';
   await walkToIslandFacility(page,'facility-museum');await enterDoor.waitFor();await enterDoor.click({noWaitAfter:true});
   await choose();
   stage='aquarium donations and inspections';
   assert.equal(await room.locator('[data-museum-exhibit]').count(),70);

   const button=name=>room.getByRole('button',{name,exact:true});
   const taxa=['islandJapaneseDace','islandMandarinfish'];
   const donationCanvas=await render.locator('canvas').elementHandle();
   let expectedEnergy=caught.energy;
   for(const id of taxa){
    assert.equal(await room.locator('[data-museum-exhibit='+id+']').getAttribute('data-placed'),'false');
    await button('寄贈カウンター').press('Enter');
    await room.locator('[data-museum-donate='+id+']').press('Enter');
    await button('展示室に戻る').press('Enter');
    assert.equal(await room.locator('[data-museum-exhibit='+id+']').getAttribute('data-placed'),'true');
    assert.equal((await aft()).energy,--expectedEnergy,'each donation pays the established one-action cost');
    await firstFrame();
    assert.equal(await render.locator('canvas').evaluate((canvas,old)=>canvas===old,donationCanvas),true,'donation must keep the existing WebGL context');
   }
   await donationCanvas.dispose();
   await move(4,5.1,0,-1,'KeyW');
   for(const [id,x,dx,label,angle,slot] of [
    ['islandJapaneseDace',3.23,-1,'wave12-dace-side','side','3.15,4.3'],
    ['islandMandarinfish',4.77,1,'wave12-mandarinfish-above','above','4.85,4.3'],
   ]){
    assert.equal(await room.locator('[data-museum-exhibit='+id+']').getAttribute('data-museum-slot'),slot);
    await move(x,5.1,dx,0,dx<0?'KeyA':'KeyD');
    await button('展示を調べる').press('Enter');
    const preview=room.locator('[data-museum-inspected='+id+'] [data-island-fossil-model='+id+'][data-island-fossil-renderer=ready]');
    await preview.locator('canvas').waitFor();
    await room.locator('[data-museum-angle='+angle+']').press('Enter');
    assert.equal(await preview.getAttribute('data-island-specimen-angle'),angle);
    await civicScreenshot(context,page,output,label);
    await button('展示室に戻る').press('Enter');
   }
   // Re-enter the game from the launcher through the public resume flow.
   stage='reload Island save';await enter(true);
   const saved=await aft();
   for(const id of taxa){assert.equal(saved.fishDonations[id],true);assert.equal(saved.inventory[id],0);}
   assert.equal(saved.fishLog.islandJapaneseDace,1);assert.equal(saved.fishLog.medaka,1);assert.equal(saved.inventory.medaka,1);
   assert.equal(saved.coins,103);assert.equal(saved.energy,expectedEnergy);
   await enterDoor.waitFor();await enterDoor.click({noWaitAfter:true});await choose();
   stage='verify displayed donations after reload';
   for(const id of taxa)await room.locator('[data-museum-exhibit='+id+'][data-placed=true]').waitFor({state:'attached'});
   assert.deepEqual(errors,[]);
   console.log('PASS Wave12 aquarium: unchanged ordinary medaka, connected-water dace with the same species roll, two donations and new tanks, real WebGL side/top, persistent on reload; '+output);
   }catch(error){
    const diagnostic=await Promise.race([page.evaluate(()=>{
     const museum=document.querySelector('[data-island-museum]'),canvas=museum?.querySelector('[data-museum-renderer]');
     return {room:museum?.getAttribute('data-museum-room'),mode:museum?.getAttribute('data-museum-mode'),renderer:canvas?.getAttribute('data-museum-renderer'),renderFrame:canvas?.getAttribute('data-museum-motion-state'),pressed:museum?.querySelector('.island-museum-rooms [aria-pressed=true]')?.textContent};
    }).catch(()=>null),new Promise(resolve=>{const timer=setTimeout(()=>resolve('renderer unresponsive'),3500);timer.unref();})]);
    console.error('Wave12 failed at '+stage+':',diagnostic,errors);
    await page.screenshot({path:join(output,'wave12-failed.png'),timeout:7500}).catch(()=>{});
    throw error;
   }
  }finally{await context.close();}
}finally{await browser?.close();await vite?.close();}
