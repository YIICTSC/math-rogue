import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {armCivicStop,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-museum-motion-'));
await mkdir(output,{recursive:true});
const fishOnly=process.env.MUSEUM_MOTION_FISH_ONLY==='1';
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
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
 for(const q of spec){
  if(process.env.MUSEUM_MOTION_CASE&&process.env.MUSEUM_MOTION_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   const hero=q.lang==='en'?'high-school-warrior':'magic-minato';
   const timeStart=time;
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(26000);
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(timeStart);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});

   const baseline=await page.evaluate(async({key,time,hero,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time),w=e.getIslandForState(s);
    const door=e.islandFacilityDoor(w,'facility-museum');if(!door)throw Error('Missing museum');
    const p=w.tiles.find(p=>Math.abs(p.x-door.x)+Math.abs(p.z-door.z)===1&&e.canStepIslandSurface(s,p,door)&&!e.islandFacilityAt(w,p));
    if(!p)throw Error('No sidewalk to museum');
    s.position={x:p.x,z:p.z};s.coins=103;s.energy=17;
    s.fishDonations={funa:true,ayu:true,dojo:true,aji:true,saba:true,suzuki:true,hirame:true};
    s.inventory.medaka=1;
    s.insectDonations={pillbug:true,ladybird:true,butterfly:true,swallowtail:true,beetle:true,cicada:true};
    s.seaDonations={manilaClam:true,seaLettuce:true,seaStar:true,seaUrchin:true,scallop:true,octopus:true};
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {door,coins:s.coins,energy:s.energy,insectDonations:s.insectDonations,seaDonations:s.seaDonations};
   },{key,time:timeStart,hero,low:q.lang==='en'});
   const act=loc=>q.touch?loc.tap():loc.click(),f=page.locator('[data-island-phase=field]'),fallback=process.env.CIVIC_FALLBACK==='1';
   const aft=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-museum]'),enterDoor=page.locator('[data-island-facility-entry=facility-museum]');
   const render=room.locator('[data-museum-renderer="'+(fallback?'2d':'webgl')+'"]');
   const watch=room.locator('[data-museum-watch-open]'),back=room.locator('[data-museum-watch-exit]');
   const shot=async name=>{if(q.lang==='ja'&&!fallback){await render.scrollIntoViewIfNeeded();await civicScreenshot(context,page,output,name);}};
   const choose=async(i,id)=>{await act(room.locator('.island-museum-rooms button').nth(i));await room.and(page.locator('[data-museum-room='+id+']')).waitFor();};
   async function enter(reload=false){
    if(reload)await page.reload({waitUntil:'commit'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await f.waitFor();
   }
   async function move(x,z,dx,dz,key){
    const stop=await armCivicStop(page,{attr:'data-museum-position',x,z,dx,dz,key,tolerance:.13,axisTolerance:.25,touch:q.touch});
    if(!q.touch){await page.keyboard.down(key);try{await stop();}finally{await page.keyboard.up(key);}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();
    const b=await stick.boundingBox();assert(b);const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*26,y:cy+dz*26,id:1}]});
    try{await stop();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   async function see(id,tally,screenshot){
    if(fallback){assert.equal(await watch.count(),0);return;}
    await render.and(page.locator('[data-museum-fixtures=glb]')).waitFor();
    for(const [m,n] of Object.entries(tally))await page.waitForFunction(([m,n])=>JSON.parse(document.querySelector('[data-museum-habitat-motion]')?.dataset.museumHabitatMotion??'{}')[m]===n,[m,n]);
    const p=await room.getAttribute('data-museum-position');await act(watch);await back.waitFor();
    await render.and(page.locator('[data-museum-focus='+id+']')).waitFor();
    await page.keyboard.press('ArrowLeft');assert.equal(await room.getAttribute('data-museum-position'),p);
    if(screenshot){await page.waitForTimeout(460);await shot(screenshot);}
    if(!q.touch&&id==='freshwater')await page.keyboard.press('Escape');else await act(back);await render.and(page.locator('[data-museum-focus=none]')).waitFor();
    await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-museum-watch-open'));
   }
   await enter();await walkToIslandFacility(page,'facility-museum');await enterDoor.waitFor();await act(enterDoor);
   await choose(1,'fish');await render.waitFor();assert.equal(await watch.count(),0);const entered=await aft();
   const words={
    ja:['寄贈カウンター','展示室に戻る','展示を調べる'],en:['Donation desk','Back to gallery','Inspect exhibit'],
    hi:['きぞう カウンター','てんじしつに もどる','てんじを しらべる']
   }[q.lang];const button=i=>room.getByRole('button',{name:words[i],exact:true});
   assert.equal(await room.locator('[data-museum-exhibit=medaka]').getAttribute('data-placed'),'false');
   await act(button(0));await act(room.locator('[data-museum-donate=medaka]'));await act(button(1));
   assert.equal(await room.locator('[data-museum-exhibit=medaka]').getAttribute('data-placed'),'true');
   const donated=await aft();assert.equal(donated.energy,entered.energy-1,'existing donation fee');
   if(!fallback&&process.env.ISLAND_HERO_ASSETS)await render.and(page.locator('[data-island-room-avatar-style=model][data-island-room-avatar='+hero+']')).waitFor();
   // Additional tanks now border the center aisle. Walk north first; the
   // original x=3 northbound shortcut hits a tank added to the collection.
   async function reachFish(side){
    assert.equal(await room.getAttribute('data-museum-position'),'4.000,6.000');
    if(q.touch){
     await move(4,2,0,-1,'KeyW');
     await move(side==='freshwater'?3.27:4.73,2,side==='freshwater'?-1:1,0,side==='freshwater'?'KeyA':'KeyD');
    }else{
     for(let i=0;i<4;i++)await page.keyboard.press('ArrowUp');
     await page.keyboard.press(side==='freshwater'?'ArrowLeft':'ArrowRight');
    }
   }
   await reachFish('freshwater');
   await shot('museum-freshwater-walk-ja');
   await see('freshwater',{swim:6,bottom:2},'museum-fish-detail-ja');
   if(!fallback&&q.lang==='en'){
    await page.emulateMedia({reducedMotion:'reduce'});await render.and(page.locator('[data-museum-motion-state=reduced]')).waitFor();
    await page.emulateMedia({reducedMotion:'no-preference'});await render.and(page.locator('[data-museum-motion-state=active]')).waitFor();
   }
   const medaka=await page.evaluate(async lang=>(await import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts')).EXHIBIT_INFO.medaka.names[lang],{ja:0,en:1,hi:2}[q.lang]);
   async function inspectFish(id,name){
    await act(button(2));
    const choices=room.locator('.island-museum-habitat-choices');
    await act(choices.getByRole('button',{name,exact:true}));
    await room.locator('[data-museum-watch-card=swim]').waitFor();
    const view=room.locator('[data-island-fossil-model='+id+']');
    await view.and(room.locator('[data-island-fossil-renderer='+(fallback?'fallback':'ready')+']')).waitFor();
    if(!fallback)await view.locator('canvas').waitFor();
    const card=room.locator('[data-museum-specimen-card='+id+']');
    await act(card.locator(':scope > summary'));
    const answer=await page.evaluate(async id=>(await import('/src/mini-games/gakuro-island/museumSpecimenCards.ts')).specimenObservation(id).correct,id);
    await act(card.locator('[data-museum-specimen-choice="'+answer+'"]'));
    await card.locator('[data-museum-specimen-result=found]').waitFor();
    await act(button(1));
    await button(2).evaluate(el=>new Promise((resolve,reject)=>requestAnimationFrame(()=>{
     document.activeElement===el?resolve():reject(Error('The inspected tank button did not regain focus'));
    })));
   }
   await inspectFish('medaka',medaka);
   await choose(0,'fossil');await choose(1,'fish');await reachFish('saltwater');
   await see('saltwater',{swim:6,bottom:2},'museum-saltwater-detail-ja');
   const aji=await page.evaluate(async lang=>(await import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts')).EXHIBIT_INFO.aji.names[lang],{ja:0,en:1,hi:2}[q.lang]);
   await inspectFish('aji',aji);
   if(!fishOnly){
    await choose(2,'insect');
    // Use the unobstructed east path around the central shelves.
    for(const direction of ['ArrowUp','ArrowRight','ArrowUp','ArrowRight','ArrowUp','ArrowUp','ArrowUp','ArrowLeft'])await page.keyboard.press(direction);
    await see('flowers',{flutter:2,perch:1},'museum-insect-detail-ja');
    await choose(3,'sea');await move(5,6,1,0,'KeyD');await move(5,3,0,-1,'KeyW');
    await see('sea-floor',{pulse:1,sway:1,still:4},'museum-sea-detail-ja');
   }
   const leave={ja:'島へ出る',en:'Leave museum',hi:'しまへ でる'}[q.lang];
   await act(page.locator('[data-island-interior=museum] > header').getByRole('button',{name:leave,exact:true}));
   await enterDoor.waitFor();
   await enter(true);await enterDoor.waitFor();await act(enterDoor);
   await choose(1,'fish');assert.equal(await room.locator('[data-museum-exhibit=medaka]').getAttribute('data-placed'),'true');
   const saved=await aft();assert.equal(saved.fishDonations.medaka,true);assert.equal(saved.inventory.medaka??0,0);assert.deepEqual(saved.position,baseline.door);
   for(const k of ['coins','energy','insectDonations','seaDonations'])assert.deepEqual(saved[k],donated[k]);
   assert.equal(saved.avatar,hero);
   if(!fallback&&process.env.ISLAND_HERO_ASSETS)await render.and(page.locator('[data-island-room-avatar-style=model][data-island-room-avatar='+hero+']')).waitFor();
   await reachFish('freshwater');await inspectFish('medaka',medaka);
   assert.deepEqual((await aft()).fishDonations,saved.fishDonations);
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'donation, freshwater and saltwater central aisles, 3D or fallback observation cards, focus restore, saved fish/hero after reload');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
