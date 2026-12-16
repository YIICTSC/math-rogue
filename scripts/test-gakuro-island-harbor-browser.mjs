import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {armCivicStop,checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-harbor-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-harbor',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.HARBOR_CASE&&process.env.HARBOR_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   const hero='magic-minato',wear='petal',id='facility-harbor';
   await disableCivicWebgl(context);
   if(q.lang==='ja')await context.addInitScript(()=>{
    const C=globalThis.AudioContext;window.harborSongs=[];
    globalThis.AudioContext=class extends C{constructor(...args){super(...args);if(window.trackHarborTheme)window.harborSongs.push(this);}};
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(50000);
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});

   const fixture=await page.evaluate(async({key,time,hero,wear,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIslandWithFacilityPlan({seed:'sunrise-mile',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time);
    const w=e.getIslandForState(s),dock=w.entities.find(e=>e.id==='dock');
    const away=w.tiles.find(t=>e.canWalk(w,t)&&Math.abs(t.x-dock.x)+Math.abs(t.z-dock.z)===2&&t.x===dock.x);
    s.position={x:away.x,z:away.z};s.energy=17;s.inventory.wood=8;s.coins=100;
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};
    s.salonStyle={version:1,revision:1,look:{shape:'bow',tone:'mint'}};
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {dock,away:s.position};
   },{key,time,hero,wear,low:q.lang==='en'});
   const act=l=>q.touch?l.tap():l.click(),field=page.locator('[data-island-phase=field]'),door=page.locator('[data-island-harbor-entry]');
   const room=page.locator('[data-island-harbor]'),trip=page.locator('[data-island-bamboo-trip]');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const hit=s=>act(room.locator(s));
   const shot=async n=>{if(q.lang==='ja'&&process.env.CIVIC_FALLBACK!=='1')await civicScreenshot(context,page,output,n);};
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
    const stop=await armCivicStop(page,{attr:'data-harbor-pose',x,z,dx,dz,key,tolerance:.20,touch:q.touch,axisTolerance:.38});
    if(q.touch){
     const b=await stick.boundingBox(),c=await context.newCDPSession(page),cx=b.x+b.width/2+9,cy=b.y+b.height/2-8;
     try{
      await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
      await page.waitForFunction(({cx,cy})=>{
       const p=document.querySelector('[data-island-harbor] [data-island-stick][data-active="true"]')?.getBoundingClientRect();
       return p&&Math.abs(p.x+p.width/2-cx)<3&&Math.abs(p.y+p.height/2-cy)<3;
      },{cx,cy},{timeout:5500});
      await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*27,y:cy+dz*27,id:1}]});
      await stop();
     }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    }else{await page.keyboard.down(key);try{await stop();}finally{await page.keyboard.up(key);}}
   }
   await resume();assert.equal(await door.count(),0);
   // The keyboard interaction is still available with a touch layout.
   const direction=fixture.away.z<fixture.dock.z?'KeyS':'KeyW';
   await page.keyboard.down(direction);try{await door.waitFor();}finally{await page.keyboard.up(direction);}
   await field.locator('[data-island-scene]').waitFor();await shot('harbor-exterior-ja');
   if(q.touch)await act(door);else await page.keyboard.press('KeyE');
   await checkCivicView(room,'harbor',hero,wear);
   const fallback=process.env.CIVIC_FALLBACK==='1';
   if(!fallback)await room.locator('[data-room-look=satchel][data-room-hair=bow-mint]').waitFor();
   const full=await page.locator('.island-sheet[data-island-interior=harbor]').boundingBox();
   assert(full&&full.width>=q.w-2&&full.height>=q.h-2,'Pier must open fullscreen');
   const before=await save();
   await steer(3,2,0,-1,'KeyW');await room.locator('[data-harbor-chart]').waitFor();
   for(const id of ['star','triangle','circle'])await hit('[data-harbor-buoy='+id+']');
   await hit('[data-harbor-check]');await room.locator('[data-harbor-result=try-again]').waitFor();await hit('[data-harbor-reset]');
   for(const id of ['circle','star','triangle'])await hit('[data-harbor-buoy='+id+']');
   await hit('[data-harbor-check]');await room.locator('[data-harbor-result=charted]').waitFor();
   assert.deepEqual((await save()).bambooExpedition,before.bambooExpedition);
   await shot('harbor-chart-ja');
   await steer(5,2,1,0,'KeyD');await room.locator('[data-harbor-boarding=ready]').waitFor();
   await hit('[data-harbor-review]');await hit('[data-harbor-cancel]');assert.equal(await room.locator('[data-island-bamboo-depart]').count(),0);
   if(q.lang==='ja'){
    await page.evaluate(k=>{
      const orig=Storage.prototype.setItem;window.restoreHarborSet=()=>{Storage.prototype.setItem=orig;};
      Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.bambooExpedition?.active)throw new DOMException('test','QuotaExceededError');return orig.call(this,key,value);};
    },key);
    await hit('[data-harbor-review]');await hit('[data-island-bamboo-depart]');await room.locator('[data-harbor-notice]').waitFor();
    assert.equal(await trip.count(),0);
    assert.deepEqual((await save()).bambooExpedition,before.bambooExpedition);
    await page.evaluate(()=>window.restoreHarborSet());
    await page.evaluate(()=>{window.trackHarborTheme=true;});
    await hit('[data-harbor-music]');await page.waitForFunction(()=>window.harborSongs.some(c=>c.state==='running'));
   }else await hit('[data-harbor-review]');
   await shot('harbor-boarding-ja');
   await hit('[data-island-bamboo-depart]');await trip.waitFor();
   const departed=await save();assert.ok(departed.bambooExpedition.active);
   assert.equal(departed.coins,before.coins);assert.equal(departed.inventory.wood,8);
   if(q.lang==='ja')await page.waitForFunction(()=>window.harborSongs.length===1&&window.harborSongs[0].state==='closed');
   await resume(true);await trip.waitFor();
   const active=await save();assert.deepEqual(active.bambooExpedition.active,departed.bambooExpedition.active);
   // Localized original via its stable button label.
   await act(trip.getByRole('button',{name:q.lang==='ja'?'船で本島へ帰る':q.lang==='en'?/return.*boat|take the boat|sail home|boat home/i:/ふねで.*かえる/i}).first());
   await door.waitFor();await act(door);await room.waitFor();
   await steer(3,2,0,-1,'KeyW');await steer(5,2,1,0,'KeyD');
   await room.locator('[data-harbor-boarding=already-sailed]').waitFor();
   assert.equal(await room.locator('[data-island-bamboo-depart]').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,fallback?'2D':'WebGL','pier walk, chart, confirm/cancel, save retry, original voyage / resume / return, once per day');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
