import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {armCivicStop,checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-hotel-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11,32).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-resort',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(q.lang!==(process.env.HOTEL_CASE||'ja'))continue;
  const context=await browser.newContext({reducedMotion:'reduce',locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   const hero='magic-minato',wear='petal',id='facility-resort';
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(90000);
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(async({key,time,hero,wear,low,id})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const a=await import('/src/mini-games/gakuro-island/islandFacilityConstructionActions.ts');
    const s=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time);
    const w=e.getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
    const p=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(hall.x-p.x)+Math.abs(hall.z-p.z)===1);
    s.position={x:p.x,z:p.z};s.coins=104;s.energy=17;s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.gathered=Object.fromEntries(w.entities.filter(e=>e.item).slice(0,6).map(e=>[e.id,1]));
    const dishes=await import('/src/mini-games/gakuro-island/farmCatalog.ts');
    s.recipeJournal={version:1,made:dishes.DISH_IDS.slice(0,12)};
    const fish=await import('/src/mini-games/gakuro-island/fishCatalog.ts');
    s.fishLog=Object.fromEntries(fish.FISH_IDS.slice(0,6).map(id=>[id,1]));
    const loaded=e.readIslandSave(e.writeIslandSave(s));
    if(!loaded||a.facilityAchievement(loaded).stage!==4)throw Error('Fixture lost the saved milestone: '+JSON.stringify(loaded&&a.facilityAchievement(loaded)));
    const plots=a.listConstructionParcels(loaded,id).filter(p=>a.prepareFacilityConstruction(loaded,a.constructionChoice(loaded,id,p.lot)).code==='built');
    const pick=plots.find(p=>p.lot===12)??plots[0];
    const built=a.prepareFacilityConstruction(s,a.constructionChoice(s,id,pick.lot));
    const park='facility-park';
    const parkFit=a.listConstructionParcels(built.next,park).map(p=>a.prepareFacilityConstruction(built.next,a.constructionChoice(built.next,park,p.lot))).find(p=>p.code==='built');
    if(!parkFit)throw Error('No real park site found');
    const h=await import('/src/mini-games/gakuro-island/islandHotelActions.ts');
    let next={...parkFit.next,position:built.door,inventory:{...built.next.inventory,wood:6,stone:6,shell:2},coins:240};
    next=h.applyIslandHotel(next,h.hotelRound(next).key,{kind:'staff',staff:'porter'}).next;
    next=h.applyIslandHotel(next,h.hotelRound(next).key,{kind:'host',guest:0,room:0}).next;
    localStorage.setItem(key,e.writeIslandSave(next));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    const scenic=await import('/src/mini-games/gakuro-island/islandHotelSightseeing.ts');
    const plan=scenic.planHotelSightseeing(next);
    if(!plan)throw Error('Could not schedule the real park');
    return {door:built.door,coins:next.coins,inventory:next.inventory,bookings:next.hotel,arrival:Math.ceil(690+plan.duration+6)};
   },{key,time,hero,wear,low:q.lang==='en',id});
   const act=l=>q.touch?l.tap():l.click(),field=page.locator('[data-island-phase=field]'),door=page.locator('[data-island-facility-entry='+id+']');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-resort]'),pane=page.locator('[data-island-construction]');
   const hit=s=>act(room.locator(s));
   const shot=n=>civicScreenshot(context,page,output,n+'-'+q.lang);
   async function resume(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await field.waitFor();
   }

   await resume();await walkToIslandFacility(page,id);
   await page.locator('[data-island-visitors]').first().waitFor();
   await shot('scheduled-hotel-walk');
   const moved=await save();
   await page.clock.setFixedTime(new Date(2026,11,5,Math.floor(fixture.arrival/60),fixture.arrival%60).valueOf());
   await resume(true);
   await walkToIslandFacility(page,'facility-park');
   await act(page.locator('[data-island-facility-entry=facility-park]'));
   const park=page.locator('[data-island-pocket-park]');
   await park.locator('[data-hotel-sightseer=visiting]').waitFor();
   await park.locator(process.env.CIVIC_FALLBACK==='1'?'[data-hotel-sightseer-map=hotel-sora]':'[data-room-hotel-guest=hotel-sora]').waitFor();
   assert.equal(await park.locator('[data-hotel-park-visit]').count(),0);
   const talk=park.locator('[data-hotel-sightseer-talk]');
   assert(await talk.isDisabled());
   async function steer(x,z,dx,dz,key){
    const stop=await armCivicStop(page,{attr:'data-park-pose',x,z,dx,dz,key,touch:q.touch,tolerance:.10,axisTolerance:.22});
    if(q.touch){
     const b=await park.locator('.island-stick').boundingBox(),cx=b.x+b.width/2,cy=b.y+b.height/2;
     const c=await context.newCDPSession(page);
     try{
      await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
      await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*29,y:cy+dz*29,id:1}]});
      await stop();
     }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    }else{
     await page.keyboard.down(key);try{await stop();}finally{await page.keyboard.up(key);}
    }
   }
   await steer(4,3.7,0,-1,'KeyW');await steer(5,3.7,1,0,'KeyD');
   await act(talk);await park.locator('[data-hotel-sightseer-line]').waitFor();
   await shot('scheduled-park-conversation');
   const after=await save();
   assert.equal(after.coins,moved.coins);assert.deepEqual(after.inventory,moved.inventory);assert.deepEqual(after.hotel,moved.hotel);
   assert.deepEqual(errors,[]);
   console.log('PASS '+q.lang+': the same booked visitor walked out without invitation, appeared in the real park after time and reload, and spoke without mutating hotel records or economy');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
