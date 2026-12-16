import assert from 'node:assert/strict';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';
import {armCivicStop,civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const newest=process.env.ISLAND_FISH_WAVE==='13',survey=process.env.ISLAND_FISH_WAVE==='14',platform=process.env.ISLAND_FISH_WAVE==='15';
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

   const sample=await page.evaluate(async({key,time,hero,newest,survey,platform})=>{
    const [e,f,c]=await Promise.all([import('/src/mini-games/gakuro-island/engine.ts'),import('/src/mini-games/gakuro-island/fishing.ts'),import('/src/mini-games/gakuro-island/fishCatalog.ts')]);
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time),w=e.getIslandForState(s);
    const door=e.islandFacilityDoor(w,'facility-museum');if(!door)throw Error('Missing museum');
    // Ribbon River's natural connected bank; untouched version-1 save.
    s.position=platform?{x:29,z:19}:survey?{x:15,z:3}:newest?{x:34,z:10}:{x:17,z:14};s.coins=103;s.energy=17;s.inventory.rod=1;
    const spot=f.fishingSpot(s);
    const target=platform?'islandReefTriggerfish':survey?'islandArcherfish':newest?'islandFourEyedFish':'islandJapaneseDace';
    const water=(newest||survey||platform)?'sea':'river';
    const habitat=platform?'platform-pier':survey?'survey-estuary':newest?'sheltered':'connected';
    if(!spot||spot.water!==water||(platform?f.platformFishingSpot(s)?.habitat!=='platform-pier':survey?(spot.x!==15||spot.z!==2||f.surveyFishingSpot(s)?.habitat!=='survey-estuary'):newest?(spot.x!==34||spot.z!==9||!f.shelteredFishingWater(w,spot)):(spot.x!==17||spot.z!==15||!f.connectedFishingWater(w,spot))))throw Error('Expected the real '+habitat+' shore');
    const cond=e.getConditions(s),bonus=f.fishInWater(water,cond,habitat),index=bonus.indexOf(target);
    if(index<0)throw Error('Expected '+target+' in the real summer '+habitat+' pool');
    const roll=(index+.3)/bonus.length,ordinary=f.fishInWater(water,cond);
    const old=ordinary[Math.floor(roll*ordinary.length)];
    if((!newest&&!survey&&!platform&&old!=='medaka')||f.castLine(s,1000,.929,roll)?.fish!==old||f.castLine(s,1000,.97,roll,platform?'platform':survey?'survey':'ordinary')?.fish!==target)
     throw Error('The same species roll should preserve an ordinary fish outside the bonus window');
    s.inventory.islandMandarinfish=1;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {roll,ordinaryId:old,ordinaryName:c.FISH_CATALOG[old].names[0],target,targetName:c.FISH_CATALOG[target].names[0],position:s.position.x+','+s.position.z};
   },{key,time,hero,newest,survey,platform});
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
   stage='two actual natural-water catches';
   assert.equal(await f.getAttribute('data-island-position'),sample.position);
   async function catchWith(waitRoll,fish,id,useSurvey=false){
    const cast=useSurvey?(platform?page.locator('[data-island-platform-fishing=platform-pier]'):page.locator('[data-island-survey-fishing=survey-estuary]')):page.getByRole('button',{name:'つりをする',exact:true});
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
   const old=await catchWith(.929,sample.ordinaryName,sample.ordinaryId);assert.equal(old.energy,16);
   const caught=await catchWith(.97,sample.targetName,sample.target,survey||platform);assert.equal(caught.energy,15);
   stage='walk into museum';
   await walkToIslandFacility(page,'facility-museum');await enterDoor.waitFor();await enterDoor.click({noWaitAfter:true});
   await choose();
   stage='aquarium donations and inspections';
   assert.equal(await room.locator('[data-museum-exhibit]').count(),100);

   const button=name=>room.getByRole('button',{name,exact:true});
   const taxa=[sample.target,'islandMandarinfish'];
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
   if(!survey&&!platform)await move(4,5.1,0,-1,'KeyW');
   // The separate Wave13 job inspects the original tanks. This route
   // verifies the new tank and save without recrossing the narrow aisle.
   const inspections=platform?[[sample.target,4,0,'wave15-pier-triggerfish-side','side','4,7.4',6]]:survey?[
    [sample.target,4.9,1,'wave14-survey-archerfish-side','side','4.92,0.2',1.35],
   ]:newest?[
    ['islandMandarinfish',4.77,1,'wave13-legacy-mandarinfish-above','above','4.85,4.3',5.1],
    [sample.target,5.33,1,'wave13-four-eyed-fish-side','side','5.33,6.68',5.84],
   ]:[
    [sample.target,3.23,-1,'wave12-dace-side','side','3.15,4.3',5.1],
    ['islandMandarinfish',4.77,1,'wave12-mandarinfish-above','above','4.85,4.3',5.1],
   ];
   for(const [id,x,dx,label,angle,slot,z] of inspections){
    assert.equal(await room.locator('[data-museum-exhibit='+id+']').getAttribute('data-museum-slot'),slot);
    if(platform){
     assert.equal(await room.getAttribute('data-museum-position'),'4.000,6.000','the new pier tank can be inspected just inside the exit');
    }else if(survey){
     // One-tile keyboard steps keep x precisely 4 through the existing narrow
     // center aisle, independent of repeat speed on slow software WebGL.
     assert.equal(await room.getAttribute('data-museum-position'),'4.000,6.000');
     for(let row=5;row>=1;row--){
      await page.keyboard.press('ArrowUp');
      await page.waitForFunction(expected=>document.querySelector('[data-island-museum]')?.getAttribute('data-museum-position')===expected,'4.000,'+row+'.000');
     }
     await page.keyboard.press('ArrowRight');
     await page.waitForFunction(()=>document.querySelector('[data-island-museum]')?.getAttribute('data-museum-position')==='5.000,1.000');
     await move(5,1.42,0,1,'KeyS');
    }
    else {await move(x,5.1,dx,0,dx<0?'KeyA':'KeyD');if(z>5.1)await move(x,z,0,1,'KeyS');}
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
   assert.equal(saved.fishLog[sample.target],1);assert.equal(saved.fishLog[sample.ordinaryId],1);assert.equal(saved.inventory[sample.ordinaryId],1);
   assert.equal(saved.coins,103);assert.equal(saved.energy,expectedEnergy);
   await enterDoor.waitFor();await enterDoor.click({noWaitAfter:true});await choose();
   stage='verify displayed donations after reload';
   for(const id of taxa)await room.locator('[data-museum-exhibit='+id+'][data-placed=true]').waitFor({state:'attached'});
   assert.deepEqual(errors,[]);
   console.log('PASS aquarium '+(platform?'Wave15 platform':survey?'Wave14 survey':newest?'Wave13':'Wave12')+': unchanged ordinary '+sample.ordinaryId+', actual caught '+sample.target+', inspected 3D and two donations, persistent after reload; '+output);
   }catch(error){
    const diagnostic=await Promise.race([page.evaluate(()=>{
     const museum=document.querySelector('[data-island-museum]'),canvas=museum?.querySelector('[data-museum-renderer]');
     return {position:museum?.getAttribute('data-museum-position'),room:museum?.getAttribute('data-museum-room'),mode:museum?.getAttribute('data-museum-mode'),renderer:canvas?.getAttribute('data-museum-renderer'),renderFrame:canvas?.getAttribute('data-museum-motion-state'),pressed:museum?.querySelector('.island-museum-rooms [aria-pressed=true]')?.textContent};
    }).catch(()=>null),new Promise(resolve=>{const timer=setTimeout(()=>resolve('renderer unresponsive'),3500);timer.unref();})]);
    console.error('Wave12 failed at '+stage+':',diagnostic,errors);
    await page.screenshot({path:join(output,'wave12-failed.png'),timeout:7500}).catch(()=>{});
    throw error;
   }
  }finally{await context.close();}
}finally{await browser?.close();await vite?.close();}
