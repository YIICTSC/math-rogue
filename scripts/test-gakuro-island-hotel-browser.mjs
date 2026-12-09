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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-resort',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.HOTEL_CASE&&!process.env.HOTEL_CASE.split(',').includes(q.lang))continue;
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
    return {door:built.door,coins:next.coins};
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
   async function steer(x,z,dx,dz,key){
    const stick=room.locator('.island-stick');
    if(q.touch)await stick.scrollIntoViewIfNeeded();
    const stop=await armCivicStop(page,{attr:'data-resort-pose',x,z,dx,dz,key,tolerance:.20,touch:q.touch,axisTolerance:.38});
    if(q.touch){
     const b=await stick.boundingBox(),c=await context.newCDPSession(page),cx=b.x+b.width/2+9,cy=b.y+b.height/2-8;
     try{
      await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
      await page.waitForFunction(({cx,cy})=>{
       const p=document.querySelector('[data-island-resort] [data-island-stick][data-active="true"]')?.getBoundingClientRect();
       return p&&Math.abs(p.x+p.width/2-cx)<3&&Math.abs(p.y+p.height/2-cy)<3;
      },{cx,cy},{timeout:5500});
      await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*27,y:cy+dz*27,id:1}]});
      await stop();
     }catch(e){
      const info=await page.evaluate(({cx,cy})=>({target:document.elementFromPoint(cx,cy)?.outerHTML.slice(0,260),pose:document.querySelector('[data-resort-pose]')?.getAttribute('data-resort-pose')}),{cx,cy});
      console.error('RESORT_TOUCH',x,z,info);await civicScreenshot(context,page,output,'resort-touch-diagnostic');
      throw e;
     }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    }else{await page.keyboard.down(key);try{await stop();}finally{await page.keyboard.up(key);}}
   }

   await resume();await walkToIslandFacility(page,id);
   await page.locator('[data-island-visitors]').first().waitFor();
   await shot('tourist-outside');
   let pads=[];const talk=page.locator('[data-island-visitor-id=hotel-sora]');
   if (q.lang==='ja'){
    pads=await page.evaluate(async key=>{
     const e=await import('/src/mini-games/gakuro-island/engine.ts');
     const a=await import('/src/mini-games/gakuro-island/islandHotelTourists.ts');
     const b=await import('/src/mini-games/gakuro-island/freeMovement.ts');
     const s=e.readIslandSave(localStorage.getItem(key));
     const candidates=a.planHotelTourists(s).flatMap(r=>{
      const p=r.points[0];
      return [[1,0],[-1,0],[0,1],[0,-1]].flatMap(([dx,dz])=>{
       const cell={x:p.x+dx,z:p.z+dz};
       return e.interact({...s,position:cell}).code==='too-far'&&e.canStepIslandSurface(s,cell,p)?[cell]:[];
      });
     });
     return candidates;
    },key);
    for(const target of pads){
     try{await walkToIslandFacility(page,id,{target});}catch{continue;}
     await page.waitForTimeout(250);
     if(await talk.isVisible())break;
    }
    await talk.waitFor({timeout:6000});await act(talk);
    const conversation=page.locator('[data-island-lodge-visitor-dialogue=hotel-sora]');
    await conversation.waitFor();await act(conversation.locator('[data-hotel-welcome]'));await shot('tourist-invited');
    assert.equal((await save()).hotel.care.guests[0].state,'welcomed');
    await act(conversation.locator('[data-island-lodge-visitor-close]'));
    await walkToIslandFacility(page,id);
   }
   await act(door);await checkCivicView(room,'resort',hero,wear);
   const hotel=room.locator('[data-island-hotel]');
   const tap=s=>act(hotel.locator(s));
   await tap('summary');await tap('[data-hotel-room-enter="0"]');
   const guestroom=hotel.locator('[data-hotel-guestroom=sea]');
   await guestroom.and(hotel.locator('[data-hotel-renderer='+(process.env.CIVIC_FALLBACK==='1'?'map':'webgl')+']')).waitFor();
   if(process.env.CIVIC_FALLBACK!=='1')await guestroom.and(hotel.locator('[data-hotel-hero=model]')).waitFor();
   const roomStop=await armCivicStop(page,{attr:'data-hotel-point',x:3.12,z:3,dx:1,dz:0,key:'KeyD',tolerance:.1,touch:q.touch,axisTolerance:.22});
   if(q.touch){
    const b=await guestroom.locator('.island-stick').boundingBox(),cx=b.x+b.width/2,cy=b.y+b.height/2;
    const c=await context.newCDPSession(page);
    try{
     await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
     await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+29,y:cy,id:1}]});
     await roomStop();
    }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }else{
    await page.keyboard.down('KeyD');try{await roomStop();}finally{await page.keyboard.up('KeyD');}
   }
   await tap('[data-hotel-inspect]');await guestroom.locator('[data-hotel-inspection]').waitFor();
   await shot('hotel-room');
   await tap('[data-hotel-room-back]');
   if(q.lang==='ja'){
    await tap('[data-hotel-tab="1"]');await tap('[data-hotel-service="0"]');
    assert.equal((await save()).hotel.care.guests[0].state,'prepared');
    await steer(3,2,0,-1,'KeyW');await room.and(page.locator('[data-resort-station="1"]')).waitFor();
    await hit('[data-island-service-interact]');
    assert.equal(await room.locator('[data-hotel-tour-complete]').count(),0);
    await hit('[data-island-service-close]');
    await steer(1,2,-1,0,'KeyA');await room.and(page.locator('[data-resort-station="0"]')).waitFor();
    await hit('[data-island-service-interact]');
    await hit('[data-hotel-tour-complete="0"]');await room.locator('[data-hotel-tour-result=done]').waitFor();
    const after=await save();
    assert.equal(after.hotel.care.guests[0].state,'completed');
    assert.equal(after.hotel.care.bonus,1);assert.equal(after.hotel.stays[0].stars,4);
    assert.equal(after.coins,fixture.coins);
    await shot('tour-complete');
    await hit('[data-island-service-close]');
    await act(page.locator('.island-sheet[data-island-interior=resort] > header > button').last());
    await room.waitFor({state:'hidden'});
    for(const target of pads){
     try{await walkToIslandFacility(page,id,{target});}catch{continue;}
     await page.waitForTimeout(250);
     if(await talk.isVisible())break;
    }
    await talk.waitFor({timeout:6000});await act(talk);
    await act(page.locator('[data-hotel-park-invite]'));
    const escort=page.locator('[data-hotel-park-escort]');
    await escort.waitFor();
    for(let i=0;i<160&&(await escort.getAttribute('data-hotel-escort-stage'))==='walk';i++){
     const tile=await escort.getAttribute('data-hotel-escort-next'),[x,z]=tile.split(',').map(Number);
     await walkToIslandFacility(page,'facility-park',{target:{x,z}});
     await page.waitForFunction(old=>document.querySelector('[data-hotel-park-escort]')?.getAttribute('data-hotel-escort-next')!==old||
      document.querySelector('[data-hotel-park-escort]')?.getAttribute('data-hotel-escort-stage')==='meet',tile,{timeout:4200});
    }
    assert.equal(await escort.getAttribute('data-hotel-escort-stage'),'meet');
    await shot('park-escort');
    const parkDoor=page.locator('[data-island-facility-entry=facility-park]');
    const park=page.locator('[data-island-pocket-park]');
    for(let i=0;i<20&&!await park.isVisible();i++){await act(parkDoor);await page.waitForTimeout(450);}
    await park.waitFor();
    await park.locator('[data-room-hotel-guest=hotel-sora]').waitFor();
    const finish=park.locator('[data-hotel-park-complete]');
    assert(await finish.isDisabled());
    const n=await armCivicStop(page,{attr:'data-park-pose',x:4,z:3.7,dx:0,dz:-1,key:'KeyW',touch:false,tolerance:.1,axisTolerance:.28});
    await page.keyboard.down('KeyW');try{await n();}finally{await page.keyboard.up('KeyW');}
    const e=await armCivicStop(page,{attr:'data-park-pose',x:5,z:3.7,dx:1,dz:0,key:'KeyD',touch:false,tolerance:.12,axisTolerance:.28});
    await page.keyboard.down('KeyD');try{await e();}finally{await page.keyboard.up('KeyD');}
    await act(finish);await park.locator('[data-hotel-park-result=done]').waitFor();
    assert.equal((await save()).hotel.park.visits,1);
    assert.equal((await save()).coins,fixture.coins);
    await shot('park-visit-complete');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS '+q.lang+': outside tourists, themed guest room'+(q.lang==='ja'?', real conversation, staff prep, actual terrace approach, saved bonus and no second payment':''));
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
