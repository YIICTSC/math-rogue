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
 for(const name of ['museumLayout.ts']){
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
 const context=await browser.newContext({viewport:touch?{width:568,height:320}:{width:1200,height:760},hasTouch:!previous,timezoneId:'Asia/Tokyo',locale:'ja-JP'});
 await disableCivicWebgl(context);
 const page=await context.newPage(),errors=[];
 await routeCivicHero(page,hero);page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-aisles?lang=ja';
 await page.clock.setFixedTime(now);await page.goto(url,{waitUntil:'commit'});
 const baseline=await page.evaluate(async({key,now,hero,fallback})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),layout=await import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts'),map=await import('/src/mini-games/gakuro-island/museumLayout.ts');
  const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'しおかぜ島',playerName:'ひなた',avatar:hero},now);
  s.position=e.islandFacilityDoor(e.getIslandForState(s),'facility-museum');s.energy=24;s.coins=17;
  const stations=layout.MUSEUM_ROOM_STATIONS.fossil;
  const ids=stations.flatMap(s=>s.ids);
  if(ids.length!==80||new Set(ids).size!==80||stations.length!==23)throw Error('fossil content mismatch: '+[ids.length,new Set(ids).size,stations.length]);
  s.fossilDonations=Object.fromEntries(ids.map(id=>[id,true]));
  // Check from the real entrance that each label wins the same nearest-exhibit interaction used by the room.
  const queue=[[80,120]],visited=new Set(),reachable=new Set();
  for(let i=0;i<queue.length;i++){
   const [x,z]=queue[i],key=x+':'+z;if(visited.has(key))continue;visited.add(key);
   const point={x:x/20,z:z/20};if(!map.museumCanStand(point,stations))continue;
   const eligible=stations.filter(s=>layout.museumStationFacesPlayer(s,point)).sort((a,b)=>layout.museumObservationDistance(a,point)-layout.museumObservationDistance(b,point));
   if(eligible[0]&&layout.museumObservationDistance(eligible[0],point)<=1.27)reachable.add(eligible[0].id);
   queue.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);
  }
  if(reachable.size!==stations.length)throw Error('unreachable exhibit stations: '+stations.filter(s=>!reachable.has(s.id)).map(s=>s.id).join(','));
  localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',fallback?'low':'normal');
  return {position:s.position,avatar:s.avatar,coins:s.coins,energy:s.energy,inventory:s.inventory,fossilDonations:s.fossilDonations,stations:stations.length};
 },{key,now,hero,fallback});
 const a=l=>touch?l.tap():l.click();
 await a(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
 const picker=page.locator('[data-island-problem-entry]'),named=(host,name)=>host.getByRole('button',{name,exact:typeof name==='string'});
 await a(named(picker,'計算'));await a(named(picker,/1(?:けた|ケタ)のたし算/).first());await a(named(picker,/この条件で開始/));await a(named(page,/つづきから/));
 await a(page.locator('[data-island-facility-entry=facility-museum]'));
 const hall=page.locator('[data-island-museum]'),gallery=hall.locator('[data-museum-renderer='+ (fallback?'2d':'webgl')+']');
 const coords=async()=>(await hall.getAttribute('data-museum-position')).split(',').map(Number);

 await hall.and(page.locator('[data-museum-room=fossil]')).waitFor();
 await gallery.waitFor();
 if(!fallback&&process.env.ISLAND_HERO_ASSETS)await gallery.and(hall.locator('[data-island-room-avatar-style=model][data-island-room-avatar='+hero+']')).waitFor();
 await hall.locator('.island-museum-room').scrollIntoViewIfNeeded();
 const canvas=await gallery.boundingBox();
 assert(canvas&&canvas.width>=180&&canvas.height>=130,'playfield is usable at this viewport');
 const take=label=>civicScreenshot(context,page,output,'fossil-'+stage+'-'+(touch?'568x320':'1200x760')+'-'+label);
 await take('entry');
 const pad=hall.locator('.island-stick');
 const c=!previous?await context.newCDPSession(page):null;
 const withMovement=async(dx,dz,check)=>{
  const keys=[...(dx?[dx<0?'KeyA':'KeyD']:[]),...(dz?[dz<0?'KeyW':'KeyS']:[])];
  if(!touch){for(const code of keys)await page.keyboard.down(code);try{await check();}finally{for(const code of keys)await page.keyboard.up(code);}return;}
  await pad.scrollIntoViewIfNeeded();const b=await pad.boundingBox();assert(b&&b.width>=40&&b.height>=40,'touch stick accessible');
  const x=b.x+b.width/2,y=b.y+b.height/2,m=Math.max(1,Math.hypot(dx,dz));
  await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  try{
   await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*23/m,y:y+dz*23/m,id:1}]});
   await check();
  }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 };
 // Coordinate feedback stops via the same input handler; first movement uses actual keyboard or touch.
 const go=async(dx,dz,axis,target)=>{
  const init=await coords(),sign=axis?dz:dx,index=axis?1:0;
  assert(sign&&(target-init[index])*sign>.015,'target ahead: '+JSON.stringify({init,dx,dz,axis,target}));
  const keys=[...(dx?[dx<0?'KeyA':'KeyD']:[]),...(dz?[dz<0?'KeyW':'KeyS']:[])];
  await page.evaluate(({index,target,sign,keys,touch})=>{
   const marker=document.querySelector('[data-museum-position]');
   window.fossilMovement=new Promise(resolve=>{
    const timer=setTimeout(()=>{observer.disconnect();resolve(false);},16000);
    const observer=new MutationObserver(()=>{
     const values=marker.getAttribute('data-museum-position').split(',').map(Number);
     if((values[index]-target)*sign<-.012)return;
     observer.disconnect();clearTimeout(timer);
     if(touch)window.dispatchEvent(new Event('blur'));
     else for(const code of keys)window.dispatchEvent(new KeyboardEvent('keyup',{code}));
     resolve(true);
    });
    observer.observe(marker,{attributes:true,attributeFilter:['data-museum-position']});
   });
  },{index,target,sign,keys,touch});
  await withMovement(dx,dz,async()=>{assert(await page.evaluate(()=>window.fossilMovement),'could not walk towards '+JSON.stringify({init,dx,dz,target}));});
  console.log('WALK',stage,dx,dz,await coords());
 };
 const steer=async(target)=>{
  const init=await coords(),d=[target[0]-init[0],target[1]-init[1]],dist=Math.hypot(...d);
  if(dist<.08)return;
  await pad.scrollIntoViewIfNeeded();const b=await pad.boundingBox();assert(b);
  const x=b.x+b.width/2,y=b.y+b.height/2, gain=Math.min(b.width,b.height)*.31*.56/dist;
  const moved=()=>page.waitForFunction(target=>{
   const raw=document.querySelector('[data-museum-position]')?.getAttribute('data-museum-position');
   const p=raw?.split(',').map(Number);
   return p&&Math.hypot(p[0]-target[0],p[1]-target[1])<.085;
  },target,{timeout:16000});
  if(c){
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   try{await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+d[0]*gain,y:y+d[1]*gain,id:1}]});await moved();}
   finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  }else{
   await page.mouse.move(x,y);await page.mouse.down();
   try{await page.mouse.move(x+d[0]*gain,y+d[1]*gain);await moved();}
   finally{await page.mouse.up();}
  }
  console.log('STEER',target,await coords());
 };
 try{
  await go(1,0,0,4.10);
  const lateral=await coords();assert(lateral[0]>=4.08&&lateral[0]<4.21,'just right of center: '+lateral);
  if(previous){
   await withMovement(0,-1,async()=>{
    await page.waitForFunction(()=>Number(document.querySelector('[data-museum-position]').getAttribute('data-museum-position').split(',')[1])<5.98);
    await page.waitForTimeout(2400);
   });
   const blocked=await coords();assert(blocked[1]>5.82&&blocked[1]<6.0,'old shelf blocks the same northward walk: '+blocked);
   await take('blocked');
   console.log('PASS old entrance collision reproduced',lateral,blocked);
  }else{
   await go(0,-1,1,4.93);
   const clear=await coords();assert(clear[1]<=4.95,'real input reaches unblocked gallery: '+clear);
   await take('clear');
   for(const point of [[1.90,3.70],[1.65,3.30],[1.50,2.82]])await steer(point);
   const inspect=hall.locator('.island-museum-direction .island-primary');
   await a(inspect);
   await hall.and(page.locator('[data-museum-mode=inspect]')).waitFor();
   const choices=hall.locator('[data-museum-fossil-choice]');
   assert.equal(await choices.count(),9,'all nine fossils in the relocated showcase remain visible');
   assert.equal(await choices.and(hall.locator('[data-museum-fossil-choice=fossil-stromatolite]')).count(),1);
   await a(choices.last());await take('relocated-shelf');
   await a(hall.getByRole('button',{name:'展示室に戻る',exact:true}));
   await hall.and(page.locator('[data-museum-mode=walk]')).waitFor();
   for(const point of [[1.65,3.30],[1.90,3.70],[4.12,4.93]])await steer(point);
   await withMovement(0,1,()=>hall.waitFor({state:'detached'}));
   await page.locator('[data-island-phase=field]').waitFor();
   await take('returned');
  }
 }finally{await c?.detach();}
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,key);
 for(const k of ['position','avatar','coins','energy','inventory','fossilDonations'])assert.deepEqual(saved[k],baseline[k],k);
 assert.deepEqual(errors,[]);
 console.log('PASS',stage,quality,touch?'touch 568x320':previous?'keyboard 1200x760':'WASD and analog touch 1200x760','80 fossils remain accessible across 23 stations; original avatar and ordinary save state unchanged');
}finally{await browser?.close();await vite?.close();}
