import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {armCivicStop,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-museum-aisles-'));
const fixture=process.env.MUSEUM_LANDSCAPE_CASE??'landscape';
const previous=fixture==='before'?'2c8e3f69489a355c14a27f0a3ea9c2fa7a516034':undefined;
const fallback=process.env.CIVIC_FALLBACK==='1',touch=fixture!=='desktop';
const quality=fallback?'fallback':'webgl',stage=previous?'before':'after';
await mkdir(output,{recursive:true});
const beforeSources=new Map();
if(previous){
 assert(/^[a-f0-9]{40}$/.test(previous),'A comparison must name an exact commit');
 for(const name of ['IslandMuseum.tsx','islandMuseum.css']){
  const path='src/mini-games/gakuro-island/'+name;
  beforeSources.set(path,execFileSync('git',['show',previous+':'+path],{encoding:'utf8'}));
 }
}

const hero='magic-minato',key='gakuro-island-save-v1',now=Date.parse('2026-12-05T10:00:00+09:00');
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-museum-aisles',enforce:'pre',
   configureServer(server){server.middlewares.use('/island-aisles',async(_req,res)=>{
    res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/island-aisles','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });},
   transform(_source,id){for(const [path,code] of beforeSources)if(id.endsWith('/'+path))return {code,map:null};},
  }]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const context=await browser.newContext({viewport:fixture==='portrait'?{width:390,height:844}:fixture==='desktop'?{width:1200,height:760}:{width:568,height:320},hasTouch:touch,timezoneId:'Asia/Tokyo',locale:'ja-JP'});
 await disableCivicWebgl(context);
 const page=await context.newPage(),errors=[];
 await routeCivicHero(page,hero);page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-aisles?lang=ja';
 await page.clock.setFixedTime(now);await page.goto(url,{waitUntil:'commit'});
 const baseline=await page.evaluate(async({key,now,hero,fallback})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),layout=await import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts');
  const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'しおかぜ島',playerName:'ひなた',avatar:hero},now);
  s.position=e.islandFacilityDoor(e.getIslandForState(s),'facility-museum');s.energy=24;s.coins=17;
  s.fishDonations=Object.fromEntries(layout.MUSEUM_ROOM_STATIONS.fish.map(s=>[s.ids[0],true]));
  s.insectDonations=Object.fromEntries(layout.MUSEUM_ROOM_STATIONS.insect.map(s=>[s.ids[0],true]));
  localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',fallback?'low':'normal');
  return {position:s.position,fish:s.fishDonations,insect:s.insectDonations};
 },{key,now,hero,fallback});
 const a=l=>touch?l.tap():l.click();
 await a(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
 const picker=page.locator('[data-island-problem-entry]'),named=(host,name)=>host.getByRole('button',{name,exact:typeof name==='string'});
 await a(named(picker,'計算'));await a(named(picker,/1(?:けた|ケタ)のたし算/).first());await a(named(picker,/この条件で開始/));await a(named(page,/つづきから/));
 await a(page.locator('[data-island-facility-entry=facility-museum]'));
 const hall=page.locator('[data-island-museum]'),gallery=hall.locator('[data-museum-renderer='+ (fallback?'2d':'webgl')+']');
 await a(hall.locator('nav.island-museum-rooms button').nth(1));
 await hall.and(page.locator('[data-museum-room=fish]')).waitFor();
 if(fallback)await hall.locator('svg.island-museum-map').waitFor();
 else await gallery.and(hall.locator('[data-museum-fixtures=glb]')).waitFor();
 const bounds=async()=>page.evaluate(()=>{
  const rect=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom};};
  const rail=document.querySelector('.island-museum-room-rail'),toolbar=document.querySelector('.island-museum-toolbar');
  return {height:innerHeight,width:innerWidth,room:rect('.island-museum-room'),distance:rect('.island-museum-direction'),stick:rect('.island-museum-floor .island-stick'),lab:rect('[data-aquarium-lab-open]'),
   nav:rect('.island-museum-rooms'),plant:rect('[data-plant-room-open]'),donation:rect('[data-plant-counter-open]'),
   toolbar:rect('.island-museum-toolbar'),railStyle:rail&&getComputedStyle(rail).display,toolbarWrap:getComputedStyle(toolbar).flexWrap};
 });
 const before=await bounds();
 console.log('BOUNDS',JSON.stringify(before));
 await civicScreenshot(context,page,output,'tour-'+fixture+'-'+quality);
 const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.bottom&&a.bottom>b.y;
 if(previous){
  assert(before.room.y>=225&&before.room.bottom>before.height,'old walking floor is too low in a fresh short landscape');
  console.log('OLD stick/observation overlap',overlap(before.stick,before.lab));
  console.log('PASS previous landscape reproduces below-fold floor and stick over the observation action');
 }else if(fixture==='landscape'){
  assert(before.room.y<177&&before.room.bottom<=before.height+1,'fresh gallery available without vertical scrolling');
  assert(before.room.h>=140,'walking floor should be large enough to read');
  assert(!overlap(before.stick,before.lab)&&!overlap(before.stick,before.distance),'stick has a clear touch area');
  assert.equal(before.railStyle,'flex');assert.equal(before.toolbarWrap,'nowrap');
  assert(Math.abs(before.plant.y-before.nav.y)<10&&Math.abs(before.plant.y-before.donation.y)<10,'plants share the same scrolling rail');
  assert(before.plant.h>=44&&before.lab.h>=44,'compact buttons stay touch-sized');
  assert.equal(await hall.locator('nav.island-museum-rooms button').count(),11);
  // Follow actual touch controls without ever scrolling to reveal the playfield.
  const stick=before.stick,c=await context.newCDPSession(page);
  const x=Math.round(stick.x+stick.w/2),y=Math.round(stick.y+stick.h/2);
  const drive=async(dx,dz,targetX,targetZ,tolerance,axisTolerance)=>{
   const done=await armCivicStop(page,{attr:'data-museum-position',x:targetX,z:targetZ,dx,dz,key:'KeyW',tolerance,axisTolerance,touch,timeout:18000});
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   try{await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*25,y:y+dz*25,id:1}]});await done();}
   finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  };
  try{
   await drive(1,0,4.25,6,.08,.1);
   const aim=Number((await hall.getAttribute('data-museum-position')).split(',')[0]);
   await drive(0,-1,aim,3.55,.13,.16);
  }finally{await c.detach();}
  await hall.locator('.island-museum-direction .island-primary').waitFor();
  await a(hall.locator('.island-museum-direction .island-primary'));
  await hall.and(page.locator('[data-museum-mode=inspect]')).waitFor();
  await a(hall.getByRole('button',{name:'展示室に戻る',exact:true}));
  await hall.and(page.locator('[data-museum-mode=walk]')).waitFor();
  await a(hall.getByRole('button',{name:'寄贈カウンター',exact:true}));
  await hall.and(page.locator('[data-museum-mode=counter]')).waitFor();
  await a(hall.getByRole('button',{name:'展示室に戻る',exact:true}));
  await a(hall.locator('[data-museum-study=walk]'));
  const study=page.locator('[data-island-study]');
  await study.and(page.locator('[open]')).waitFor();
  await a(study.getByRole('button',{name:/^戻る$|^もどる$/}));
  await hall.and(page.locator('[data-museum-room=fish][data-museum-mode=walk]')).waitFor();
  const plant=hall.locator('[data-plant-room-open]');
  await a(plant);const wing=page.locator('[data-plant-room]');await wing.waitFor();
  const backButton=wing.locator('[data-plant-room-back]');
  await a(await backButton.count()?backButton:wing.locator('[data-plant-room-action]'));
  await plant.waitFor();
  await plant.evaluate(button=>new Promise((resolve,reject)=>requestAnimationFrame(()=>{
   const rail=button.closest('.island-museum-room-rail').getBoundingClientRect(),b=button.getBoundingClientRect();
   return document.activeElement===button&&b.left>=rail.left&&b.right<=rail.right?resolve():reject(Error('Plant room return focus is hidden'));
  })));
 }else{
  assert.equal(before.railStyle,'contents');assert.equal(before.toolbarWrap,'wrap');
  assert(before.plant.y>before.nav.bottom&&before.donation.y>before.nav.bottom);
  assert.equal(await hall.locator('[data-plant-room-open]').count(),1);
  assert.equal(await hall.locator('[data-museum-study=walk]').count(),1);
  assert.equal(await hall.locator('nav.island-museum-rooms button').count(),11);
 }
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,key);
 assert.deepEqual(saved.position,baseline.position);assert.deepEqual(saved.fishDonations,baseline.fish);assert.deepEqual(errors,[]);
 console.log('PASS',fixture,quality,'actual gallery geometry, natural controls and synthetic save preserved');
}finally{await browser?.close();await vite?.close();}
