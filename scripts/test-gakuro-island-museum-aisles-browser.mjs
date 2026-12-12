import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {armCivicStop,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-museum-aisles-'));
const previous=process.env.MUSEUM_AISLES_BEFORE_REF;
const fallback=process.env.CIVIC_FALLBACK==='1',touch=process.env.MUSEUM_AISLES_TOUCH==='1';
const quality=fallback?'fallback':'webgl',stage=previous?'before':'after';
await mkdir(output,{recursive:true});
const beforeSources=new Map();
if(previous){
 assert(/^[a-f0-9]{40}$/.test(previous),'A comparison must name an exact commit');
 for(const name of ['IslandMuseum.tsx','museumHabitatLayouts.ts','islandMuseum3d.ts','fishCatalog.ts']){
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
 const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1200,height:760},hasTouch:touch,timezoneId:'Asia/Tokyo',locale:'ja-JP'});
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
 const coords=async()=>(await hall.getAttribute('data-museum-position')).split(',').map(Number);
 for(const [tab,room] of [[1,'fish'],[2,'insect']]){
  await a(hall.locator('nav.island-museum-rooms button').nth(tab));await hall.and(page.locator('[data-museum-room='+room+']')).waitFor();
  if(fallback)await hall.locator('svg.island-museum-map').waitFor();
  else{
   await gallery.and(hall.locator('[data-museum-fixtures=glb]')).waitFor();
   if(process.env.ISLAND_HERO_ASSETS)await gallery.and(hall.locator('[data-island-room-avatar-style=model][data-island-room-avatar='+hero+']')).waitFor();
  }
  await hall.locator('.island-museum-room').scrollIntoViewIfNeeded();
  await civicScreenshot(context,page,output,room+'-aisle-'+stage+'-'+quality);
  // Both cases use a slight, ordinary sideways input before walking north.
  const stick=hall.locator('.island-stick');
  const c=touch?await context.newCDPSession(page):null;
  const drive=async(dx,dz,code,wait)=>{
   if(!c){await page.keyboard.down(code);try{await wait();}finally{await page.keyboard.up(code);}return;}
   await stick.scrollIntoViewIfNeeded();const b=await stick.boundingBox();assert(b);
   const x=b.x+b.width/2,y=b.y+b.height/2;
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   try{
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*25,y:y+dz*25,id:1}]});
    await wait();
   }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  };
  try{
   const turn=await armCivicStop(page,{attr:'data-museum-position',x:4.25,z:6,dx:1,dz:0,key:'KeyD',tolerance:.08,axisTolerance:.10,touch,timeout:12000});
   await drive(1,0,'KeyD',turn);
   const [x]=await coords();assert(x>=4.15&&x<4.35,'the avatar is not artificially centered');
   if(previous)continue; // The old width is measured separately by the pure geometry proof.
   const north=await armCivicStop(page,{attr:'data-museum-position',x,z:3.55,dx:0,dz:-1,key:'KeyW',tolerance:.13,axisTolerance:.16,touch,timeout:18000});
   await drive(0,-1,'KeyW',north);
   const arrived=await coords();assert(arrived[1]<3.70,'walked through the full bottleneck with real input');
   if(!fallback&&process.env.ISLAND_HERO_ASSETS)await gallery.and(hall.locator('[data-island-room-avatar-style=model]')).waitFor();
   if(fallback){
    const marker=hall.locator('[data-museum-map-caption]');
    assert.equal(await hall.locator('[data-museum-station]').count(),room==='fish'?22:23);
    assert.equal(await hall.locator('.island-museum-map [data-museum-station] text').count(),0,'No overlapping text on display cases');
    await marker.waitFor();assert.equal(await marker.count(),1);
    const station=await marker.getAttribute('data-museum-map-caption');
    assert.equal(await hall.locator('[data-museum-station="'+station+'"] rect').getAttribute('stroke-dasharray'),'.12 .05');
    // Touch players have the same nearby exhibit as the keyboard shortcut uses.
    const inspect=hall.locator('.island-museum-direction .island-primary');
    await inspect.focus();await page.keyboard.press('KeyE');
    await hall.and(page.locator('[data-museum-mode=inspect]')).waitFor();
    assert.equal(await marker.count(),0);
    await hall.getByRole('button',{name:'展示室に戻る',exact:true}).press('Enter');
    await inspect.evaluate(el=>new Promise((resolve,reject)=>requestAnimationFrame(()=>{
     document.activeElement===el?resolve():reject(Error('Keyboard focus did not return to the inspected case'));
    })));
    assert.equal(await marker.getAttribute('data-museum-map-caption'),station);
    await civicScreenshot(context,page,output,room+'-aisle-after-caption-fallback');
   }
  }finally{await c?.detach();}
 }
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,key);
 assert.deepEqual(saved.position,baseline.position);assert.deepEqual(saved.fishDonations,baseline.fish);assert.deepEqual(saved.insectDonations,baseline.insect);assert.deepEqual(errors,[]);
 console.log('PASS',stage,quality,touch?'touch':'keyboard','fish and insect gallery display, input and preserved save');
}finally{await browser?.close();await vite?.close();}
