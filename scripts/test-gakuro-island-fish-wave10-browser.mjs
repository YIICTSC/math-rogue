import assert from 'node:assert/strict';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';
import {armCivicStop,civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-fish-wave10-'));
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

   const speciesRoll=await page.evaluate(async({key,time,hero})=>{
    const [e,f]=await Promise.all([import('/src/mini-games/gakuro-island/engine.ts'),import('/src/mini-games/gakuro-island/fishing.ts')]);
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time),w=e.getIslandForState(s);
    const door=e.islandFacilityDoor(w,'facility-museum');if(!door)throw Error('Missing museum');
    // Find the nearest real saltwater bank that can reach the museum using
    // the production movement edges. Seed only the rod and one other specimen.
    const frontier=[door],seen=new Set([door.x+','+door.z]);
    let coast;
    for(const p of frontier){
     if(f.fishingSpot({...s,position:p})?.water==='sea'){coast=p;break;}
     for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const n={x:p.x+dx,z:p.z+dz},nk=n.x+','+n.z;
      if(!seen.has(nk)&&e.canStepIslandSurface(s,n,p)){seen.add(nk);frontier.push(n);}
     }
    }
    if(!coast)throw Error('No reachable sea fishing bank');
    s.position={...coast};s.coins=103;s.energy=17;s.inventory.rod=1;
    const pool=f.fishInWater('sea',e.getConditions(s)),index=pool.indexOf('islandClownfish');
    if(index<0)throw Error('Expected an available clownfish in the real summer cast pool');
    s.inventory.islandElephantnose=1;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return (index+.3)/pool.length;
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

   await enter();
   await page.getByRole('button',{name:'つりをする',exact:true}).evaluate((button,roll)=>{
    button.addEventListener('click',()=>{
     const original=Math.random;let n=0;
     // Supply exactly the two RNG inputs to production castLine on this click.
     const caster=()=>{n++;if(n===2)Math.random=original;return n===1?0:roll;};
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
   },speciesRoll);
   await page.getByRole('button',{name:'つりをする',exact:true}).click();
   await page.getByText(/つれた！.*カクレクマノミ/).first().waitFor();
   const caught=await aft();assert.equal(caught.inventory.islandClownfish,1);assert.equal(caught.fishLog.islandClownfish,1);
   await walkToIslandFacility(page,'facility-museum');await enterDoor.waitFor();await act(enterDoor);
   await choose(1,'fish');await render.waitFor();

   const button=name=>room.getByRole('button',{name,exact:true});
   const taxa=['islandClownfish','islandElephantnose'];
   let expectedEnergy=caught.energy;
   for(const id of taxa){
    assert.equal(await room.locator('[data-museum-exhibit='+id+']').getAttribute('data-placed'),'false');
    await button('寄贈カウンター').press('Enter');
    await room.locator('[data-museum-donate='+id+']').press('Enter');
    await button('展示室に戻る').press('Enter');
    assert.equal(await room.locator('[data-museum-exhibit='+id+']').getAttribute('data-placed'),'true');
    assert.equal((await aft()).energy,--expectedEnergy,'each donation pays the established one-action cost');
   }
   await move(4,3.21,0,-1,'KeyW');
   for(const [id,x,dx,label,angle,slot] of [
    ['islandElephantnose',2.95,-1,'wave10-elephantnose-above','above','1.7,3.21'],
    ['islandClownfish',5.05,1,'wave10-clownfish-side','side','6.3,3.21'],
   ]){
    assert.equal(await room.locator('[data-museum-exhibit='+id+']').getAttribute('data-museum-slot'),slot);
    await move(x,3.21,dx,0,dx<0?'KeyA':'KeyD');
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
   assert.equal(saved.fishLog.islandClownfish,1);
   assert.equal(saved.coins,103);assert.equal(caught.energy,16);assert.equal(saved.energy,expectedEnergy);
   assert.deepEqual(errors,[]);
   console.log('PASS Wave10 aquarium: catch and donate clownfish, donate elephantnose, walk to both added tanks, real WebGL side/top inspection, persistent on reload; '+output);
  }finally{await context.close();}
}finally{await browser?.close();await vite?.close();}
