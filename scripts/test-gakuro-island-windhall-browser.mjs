import {checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-windhall-'));
await mkdir(output,{recursive:true});
const venue3d=process.env.VENUE_3D_PROOF==='1',hero='magic-minato',wear='petal';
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-windhall',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.WIND_CASE&&process.env.WIND_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   const shot=Boolean(process.env.WIND_CAPTURE);
   if(!shot&&!venue3d)await context.addInitScript(()=>{
    const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a);};
    const Osc=window.OscillatorNode;if(Osc){const start=Osc.prototype.start;window.windNotes=[];Osc.prototype.start=function(...a){
     if(new Error().stack?.includes('IslandWindHall'))window.windNotes.push(this.frequency.value);
     return start.call(this,...a);
    };}
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(27000);
   await disableCivicWebgl(context);await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const setup=await page.evaluate(async({key,time,low,hero,wear})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time),w=e.getIslandForState(s);
    s.position=e.islandFacilityDoor(w,'facility-wind-hall');s.coins=26;s.energy=13;s.inventory.shell=2;
    s.wardrobe={version:1,revision:1,owned:[wear],wear};
    s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};
    s.salonStyle={version:1,revision:1,look:{shape:'clip',tone:'mint'}};
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {position:s.position,coins:s.coins,energy:s.energy,inventory:s.inventory};
   },{key,time,low:!shot&&!venue3d,hero,wear});
   const act=loc=>q.touch?loc.tap():loc.click(),f=page.locator('[data-island-phase=field]');
   const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const door=page.locator('[data-island-facility-entry=facility-wind-hall]'),pane=page.locator('[data-island-interior=windHall]'),room=page.locator('[data-island-wind-hall]');
   const el=s=>room.locator(s),hit=s=>act(el(s)),result=s=>el('[data-wind-result='+s+']');
   async function enter(reload=false){
    if(reload){
     await act(f.locator('.island-hud > button').first());await page.locator('[data-island-phase=title]').waitFor();
     await page.reload({waitUntil:'commit'});
    }
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));
    await act(door);await room.waitFor();
   }
   async function walk(){
    const wait=()=>page.waitForFunction(()=>{
     const p=document.querySelector('[data-wind-pose]')?.getAttribute('data-wind-pose')?.split(',').map(Number);
     return p&&Math.abs(p[0]-4)<.3&&Math.abs(p[1]-2)<.35;
    },null,{timeout:9000});
    if(!q.touch){await page.keyboard.down('KeyW');try{await wait();}finally{await page.keyboard.up('KeyW');}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();const b=await stick.boundingBox();assert(b);
    const c=await context.newCDPSession(page),x=b.x+b.width/2,y=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-23,id:1}]});
    try{await wait();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   async function notes(a){for(const i of a)await hit('[data-wind-note="'+i+'"]');}
   async function unchanged(){
    const s=await read();for(const k of Object.keys(setup))assert.deepEqual(s[k],setup[k]);
   }
   await enter();
   if(venue3d){
    await checkCivicView(room,'windHall',hero,wear);
    await el('[data-room-look=satchel][data-room-hair=clip-mint][data-room-keeper=present]').waitFor();
    await page.clock.setFixedTime(time+10*3_600_000);
    await el('[data-wind-closed]').waitFor();await el('[data-room-keeper=away]').waitFor();
    await page.clock.setFixedTime(time+86_400_000);
    await el('[data-room-keeper=present]').waitFor();
    const seasonal=el('[data-civic-season=windHall]');
    await act(seasonal.locator('summary'));await act(seasonal.locator('[data-civic-answer="0"]'));
    await seasonal.locator('[data-civic-answer-result=retry]').waitFor();
    await act(seasonal.locator('[data-civic-answer="2"]'));
    await seasonal.locator('[data-civic-answer-result=correct]').waitFor();await unchanged();
    await act(seasonal.locator('summary'));
   }
   assert.equal(await el('[data-wind-program]').count(),0);await walk();
   await hit('[data-wind-program=breeze]');assert(await el('[data-wind-save]').isDisabled());
   await hit('[data-wind-demo]');await el('[data-wind-highlight=true]').waitFor();
   if(q.lang==='ja'&&!shot&&!venue3d)assert(await page.evaluate(()=>window.windNotes.some(v=>Math.abs(v-261.63)<.1)));
   await notes([2,1,0]);await hit('[data-wind-save]');await result('sequence').waitFor();assert.equal((await read()).windHall,undefined);await unchanged();
   await hit('[data-wind-reset]');await notes([0,1,2]);
   if(q.lang==='ja'&&!shot){
    await page.evaluate(k=>{const set=Storage.prototype.setItem;window.restoreWind=()=>Storage.prototype.setItem=set;Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.windHall)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};},key);
    await hit('[data-wind-save]');await result('save-failed').waitFor();assert.equal((await read()).windHall,undefined);await unchanged();
    await page.evaluate(()=>window.restoreWind());
   }
   await hit('[data-wind-save]');await result('recorded').waitFor();assert.deepEqual((await read()).windHall.programs,['breeze']);await unchanged();
   if(venue3d&&q.lang==='ja'&&process.env.VENUE_CAPTURE==='1')await civicScreenshot(context,page,output,'windhall-3d-ja');
   if(shot){await page.screenshot({path:join(output,'island-windhall-score.png'),timeout:9000,animations:'disabled'});continue;}
   await hit('[data-wind-back-program]');await hit('[data-wind-program=tide]');await notes([1,0,1,2]);await hit('[data-wind-save]');await result('recorded').waitFor();
   await hit('[data-wind-back-program]');await hit('[data-wind-program=starlight]');await notes([2,1,0,1,2,0]);await hit('[data-wind-save]');await result('recorded').waitFor();
   await hit('[data-wind-back]');await door.waitFor();await enter(true);await unchanged();
   assert.deepEqual((await read()).windHall.programs,['breeze','tide','starlight']);
   await walk();await hit('[data-wind-program=breeze]');await notes([0,1,2]);await hit('[data-wind-save]');await result('replay').waitFor();
   await unchanged();assert.equal(await pane.count(),1);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'physical front door and interior walk, clear retry, three tunes, replay, exit to same tile and saved journal, audio or visible cues');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
