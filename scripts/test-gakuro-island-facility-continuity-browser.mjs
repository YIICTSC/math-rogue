import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {armCivicStop,checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-tailor-district-'));
await mkdir(output,{recursive:true});
const aisleProof=process.env.CINEMA_AISLE_PROOF;
const venueProof=process.env.ENCLOSED_CIVIC_PROOF==='1';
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-tailor-district',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.CINEMA_CASE&&process.env.CINEMA_CASE!==q.lang)continue;
  const viewport=aisleProof&&q.touch?{width:568,height:320}:{width:q.w,height:q.h};
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport,hasTouch:q.touch});
  try{
   const hero=q.lang==='en'?'high-school-warrior':'magic-minato',wear='petal';
   const timeStart=process.env.CINEMA_CLOSED==='1'?new Date(2026,11,5,21).valueOf():time;
   await disableCivicWebgl(context);
   await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
   if(venueProof&&q.lang==='ja')await context.addInitScript(()=>{
    const Base=globalThis.AudioContext;if(!Base)return;
    window.civicVenueAudio=[];window.armCivicVenueAudio=false;
    globalThis.AudioContext=class extends Base{
     constructor(...args){super(...args);this.civicCaptured=window.armCivicVenueAudio;if(this.civicCaptured)window.civicVenueAudio.push(this);}
     createOscillator(){const node=super.createOscillator();if(this.civicCaptured){const stop=node.stop.bind(node);node.stop=when=>stop(when+60);}return node;}
    };
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(aisleProof?90000:26000);
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(timeStart);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time,hero,wear,low,venueProof})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time),w=e.getIslandForState(s);
    const door=e.islandFacilityDoor(w,'facility-cinema');if(!door)throw Error('Missing the cinema');
    const p=w.tiles.find(p=>Math.abs(p.x-door.x)+Math.abs(p.z-door.z)===1&&e.canStepIslandSurface(s,p,door)&&!e.islandFacilityAt(w,p));
    if(!p)throw Error('No sidewalk to cinema');
    s.position={x:p.x,z:p.z};s.inventory.carrot=1;
    const hab=await import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts');
    s.fishDonations=Object.fromEntries(hab.MUSEUM_ROOM_STATIONS.fish.map(x=>[x.ids[0],true]));s.coins=103;s.energy=17;s.wardrobe={version:1,revision:1,owned:[wear],wear};
    if(venueProof){s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};s.salonStyle={version:1,revision:1,look:{shape:'clip',tone:'mint'}};}
    const legacy=JSON.parse(e.writeIslandSave(s));
    delete legacy.state.residentProgression;
    localStorage.setItem('gakuro-island-backup-v1',JSON.stringify(legacy));
    localStorage.setItem(key,'broken{');localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {door,coins:s.coins,energy:s.energy,inventory:s.inventory,avatar:s.avatar,wardrobe:s.wardrobe};
   },{key,time:timeStart,hero,wear,venueProof,low:q.lang==='en'});
   const act=loc=>q.touch?loc.tap():loc.click(),f=page.locator('[data-island-phase=field]');
   const aft=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-cinema]'),enterDoor=page.locator('[data-island-facility-entry=facility-cinema]');
   const hit=sel=>act(room.locator(sel)),result=s=>room.locator('[data-cinema-result='+s+']');
   const shot=name=>q.lang==='ja'&&!process.env.CIVIC_FALLBACK?civicScreenshot(context,page,output,name):Promise.resolve();
   async function enter(reload=false){
    if(reload)await page.reload({waitUntil:'commit'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await f.waitFor();
   }
   async function push(dx,dz,until){
    const key=dx>0?'KeyD':dx<0?'KeyA':dz>0?'KeyS':'KeyW';
    if(!q.touch){await page.keyboard.down(key);try{await until();}finally{await page.keyboard.up(key);}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();
    const b=await stick.boundingBox();assert(b);const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*26,y:cy+dz*26,id:1}]});
    try{await until();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   async function steer(x,z,dx,dz){
    const key=dx>0?'KeyD':dx<0?'KeyA':dz>0?'KeyS':'KeyW';
    const stop=await armCivicStop(page,{attr:'data-cinema-pose',x,z,dx,dz,key,tolerance:.20,touch:q.touch});
    await push(dx,dz,stop);
   }
   const walk=()=>steer(3,3,0,-1);
   async function museumFromSameSave(tag){
    const museum=page.locator('[data-island-museum]'),mdoor=page.locator('[data-island-facility-entry=facility-museum]');
    const before=await aft();
    await walkToIslandFacility(page,'facility-museum',{avoidHarbor:true});
    if(!await museum.isVisible())await act(mdoor);
    await museum.waitFor();
    await act(museum.locator('nav.island-museum-rooms button').nth(1));await museum.and(page.locator('[data-museum-room=fish]')).waitFor();
    await civicScreenshot(context,page,output,'same-save-museum-'+tag);
    await act(page.getByRole('button',{name:/^島へ出る$|^しまへ\s*でる$|^Leave museum$/}));
    await museum.waitFor({state:'detached'});await f.waitFor();
    await mdoor.waitFor();
    const shown=await f.getAttribute('data-island-position');
    await page.waitForFunction(({key,shown})=>{const p=JSON.parse(localStorage.getItem(key)).state.position;return p.x+','+p.z===shown;},{key,shown});
    const after=await aft();
    for(const k of ['coins','energy','inventory','avatar','wardrobe','fishDonations','cinemaLog'])assert.deepEqual(after[k],before[k],k);
    assert.deepEqual(after.residentProgression.residentIds,before.residentProgression.residentIds);
    assert.equal(after.residentProgression.founding,'legacy');
    assert.equal(after.residentProgression.playedDays,1,'first real movement records one and only one play day');
   }
   await enter();
   await page.waitForFunction(k=>{try{return JSON.parse(localStorage.getItem(k))?.state?.mode==='real';}catch{return false;}},key);
   const restored=await aft();for(const k of ['coins','energy','inventory','avatar','wardrobe'])assert.deepEqual(restored[k],baseline[k],k);
   await museumFromSameSave('before-cinema');
   await walkToIslandFacility(page,'facility-cinema',{avoidHarbor:true});
   if(!await room.isVisible())await act(enterDoor);
   await room.waitFor();
   await checkCivicView(room,'cinema',hero,wear);
   if(aisleProof){
    await page.waitForFunction(({key,door})=>{const p=JSON.parse(localStorage.getItem(key)).state.position;return p.x===door.x&&p.z===door.z;},{key,door:baseline.door});
    const start=await aft();
    await steer(4,5,1,0);
    if(aisleProof==='baseline'){
     await push(0,-1,async()=>{
      await page.waitForFunction(()=>Number(document.querySelector('[data-cinema-pose]').dataset.cinemaPose.split(',')[1])<3.80);
      await new Promise(r=>setTimeout(r,650));
      const [x,z]=(await room.getAttribute('data-cinema-pose')).split(',').map(Number);
      assert(x>=3.75&&x<=4.25&&z>=3.70&&z<=3.80,JSON.stringify({x,z}));
      await civicScreenshot(context,page,output,'cinema-aisle-before');
      console.log('REPRO baseline side route blocked',viewport,x,z);
     });
     continue;
    }
    await steer(4,3,0,-1);
    assert.equal(await room.getAttribute('data-cinema-ready'),'false','stamps still require the central screening mark');
    await civicScreenshot(context,page,output,'cinema-aisle-wide');
    await steer(3,3,-1,0);
    await room.and(page.locator('[data-cinema-ready=true]')).waitFor();
    await steer(3,5,0,1);
    await push(0,1,()=>room.waitFor({state:'detached'}));
    await enterDoor.waitFor();
    assert.deepEqual((await aft()).position,start.position);
    assert.deepEqual((await aft()).inventory,start.inventory);
    await act(enterDoor);
    await room.waitFor();
    console.log('PASS widened side approach, unchanged screening mark, real doorway exit and re-entry',viewport);
   }
   if(venueProof){
    const fallback=process.env.CIVIC_FALLBACK==='1';
    const staff=open=>room.locator(fallback?'[data-civic-staff-map=cinema]':'[data-room-keeper='+(open?'present':'away')+']');
    await staff(true).waitFor();
    if(!fallback)await room.locator('[data-room-look=satchel][data-room-hair=clip-mint]').waitFor();
    const logs=await aft(),seasonal=room.locator('[data-civic-season=cinema]');
    await hit('[data-island-service=season]');await act(seasonal.locator('summary'));await act(seasonal.locator('[data-civic-answer="2"]'));await seasonal.locator('[data-civic-answer-result=retry]').waitFor();
    await act(seasonal.locator('[data-civic-answer="0"]'));await seasonal.locator('[data-civic-answer-result=correct]').waitFor();
    await hit('[data-island-service-close]');
    const afterQuiz=await aft();
    for(const key of ['coins','energy','inventory','cinemaLog','weatherLabLog'])assert.deepEqual(afterQuiz[key],logs[key],key);
    if(q.lang==='ja'){
     await page.evaluate(()=>{window.armCivicVenueAudio=true;});
     await hit('[data-cinema-music]');await page.waitForFunction(()=>window.civicVenueAudio.at(-1)?.state==='running');
    }
    await page.clock.setFixedTime(timeStart+10*3_600_000);
    await room.and(page.locator('[data-cinema-open=false]')).waitFor();
    await seasonal.waitFor({state:'detached'});
    if(fallback)await staff(false).waitFor({state:'detached'});else await staff(false).waitFor();
    if(q.lang==='ja')await page.waitForFunction(()=>window.civicVenueAudio.at(-1)?.state==='closed');
    await page.clock.setFixedTime(timeStart);
    await room.and(page.locator('[data-cinema-open=true]')).waitFor();
    await staff(true).waitFor();
    const theme=room.locator('[data-cinema-music]');assert.equal(await theme.getAttribute('aria-pressed'),'false');
    if(q.lang==='ja')await page.evaluate(()=>{window.armCivicVenueAudio=false;});
    console.log('PASS cinema optional practice has no save effect, keeps chosen avatar accessories, keeper and audio follow the opening schedule',q.lang);
   }
   if(process.env.CINEMA_CLOSED==='1'){assert.equal(await room.getAttribute('data-cinema-open'),'false');assert.equal(await room.locator('[data-cinema-run]').count(),0);continue;}
   assert.equal(await room.locator('[data-cinema-run]').count(),0,'Approach required');await walk();
   await room.and(page.locator('[data-cinema-ready=true]')).waitFor();
   await hit('[data-island-service=edit]');await hit('[data-cinema-film=boat]');
   const play=async order=>{for(const i of order)await hit('[data-cinema-frame="'+i+'"]');await hit('[data-cinema-run]');};
   await play([2,0,1]);await result('order').waitFor();assert.equal((await aft()).cinemaLog,undefined);
   await hit('[data-cinema-clear]');
   if(q.lang==='ja'){
    await page.evaluate(key=>{const set=Storage.prototype.setItem;window.restoreCinema=()=>{Storage.prototype.setItem=set;};Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.cinemaLog)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};},key);
    await play([0,1,2]);await result('save-failed').waitFor();assert.equal((await aft()).cinemaLog,undefined);
    await page.evaluate(()=>window.restoreCinema());await room.locator('[data-cinema-run]').press('Enter');
   }else await play([0,1,2]);
   await result('recorded').waitFor();assert.deepEqual((await aft()).cinemaLog.watched,['boat']);
   await room.locator('[data-cinema-projection="0"]').waitFor();
   await hit('[data-cinema-next]');await room.locator('[data-cinema-projection="1"]').waitFor();
   await hit('[data-island-service-close]');
   await room.locator('[data-civic-room=cinema]').scrollIntoViewIfNeeded();await civicScreenshot(context,page,output,'same-save-cinema');
   await act(page.locator('.island-sheet[data-island-interior=cinema] > header button').last());await enterDoor.waitFor();
   await enter(true);await enterDoor.waitFor();await act(enterDoor);
   assert.equal(await room.getAttribute('data-cinema-records'),'1');assert.deepEqual((await aft()).position,baseline.door);
   await act(page.locator('.island-sheet[data-island-interior=cinema] > header button').last());
   await museumFromSameSave('after-reload');
   assert.deepEqual((await aft()).cinemaLog.watched,['boat']);
   console.log('PASS recovered old real save, museum to cinema via outdoor map, side aisle, reload and museum revisit; inventory, progress and film stamp persisted');
   for(const k of ['coins','energy','inventory'])assert.deepEqual((await aft())[k],baseline[k]);
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,process.env.CIVIC_FALLBACK?'2D floor':'real WebGL hero and cinema','real entrance, wrong order, save, and restart');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
