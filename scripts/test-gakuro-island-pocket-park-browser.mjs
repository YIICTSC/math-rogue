import {checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-pocket-park-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-pocket-park',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.PARK_CASE&&process.env.PARK_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  await disableCivicWebgl(context);let page;const errors=[];
  try{
   page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
   const act=loc=>q.touch?loc.tap():loc.click(),id='facility-park';
   if(venue3d)await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time,hero,wear,venue3d})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time);
    s.position=e.islandFacilityDoor(e.getIslandForState(s),'facility-park');s.coins=26;s.energy=13;s.inventory.shell=2;
    if(venue3d){s.wardrobe={version:1,revision:1,owned:[wear],wear};s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};s.salonStyle={version:1,revision:1,look:{shape:'clip',tone:'mint'}};}
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return {position:s.position,inventory:s.inventory,coins:s.coins,energy:s.energy};
   },{key,time,hero,wear,venue3d});
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const door=page.locator('[data-island-facility-entry='+id+']');
   async function open(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());await act(picker.getByRole('button',{name:q.start}));
    await act(page.getByRole('button',{name:q.resume}));await act(door);
   }
   const room=page.locator('[data-island-pocket-park]'),dialog=page.locator('[data-island-interior=park]');
   const exact=(x,z,dx,dz)=>page.waitForFunction(({x,z,dx,dz})=>{
    const p=document.querySelector('[data-park-pose]')?.getAttribute('data-park-pose')?.split(',').map(Number);
    return p&&Math.abs(p[0]-x)<(dx ? .29 : .48)&&Math.abs(p[1]-z)<(dz ? .29 : .48);
   },{x,z,dx,dz},{timeout:9000});
   async function walk(x,z,dx,dz,k){
    if(!q.touch){await page.keyboard.down(k);try{await exact(x,z,dx,dz);}finally{await page.keyboard.up(k);}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();const b=await stick.boundingBox();assert(b);
    const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*24,y:cy+dz*24,id:1}]});
    try{await exact(x,z,dx,dz);}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   async function unchanged(){
    const s=await save();for(const k of Object.keys(baseline))assert.deepEqual(s[k],baseline[k]);
   }
   await open();await room.waitFor();
   const parkModel=room.locator('[data-room-display]');
   if(venue3d){
    await checkCivicView(room,'park',hero,wear);
    await parkModel.and(room.locator('[data-room-look=satchel][data-room-hair=clip-mint][data-room-keeper=present]')).waitFor();
    await page.clock.setFixedTime(time+10*3_600_000);
    await room.locator('[data-park-closed]').waitFor();await room.locator('[data-room-keeper=away]').waitFor();
    await page.clock.setFixedTime(time);
    await room.locator('[data-room-keeper=present]').waitFor();
    const seasonal=room.locator('[data-civic-season=park]');
    await act(seasonal.locator('summary'));await act(seasonal.locator('[data-civic-answer="2"]'));
    await seasonal.locator('[data-civic-answer-result=retry]').waitFor();
    await act(seasonal.locator('[data-civic-answer="0"]'));
    await seasonal.locator('[data-civic-answer-result=correct]').waitFor();await unchanged();
    await act(seasonal.locator('summary'));
    const music=room.locator('[data-dining-theme=park]');
    await act(music);assert.equal(await music.getAttribute('aria-pressed'),'true');await act(music);
    assert.equal(await music.getAttribute('aria-pressed'),'false');
   }
   if(q.lang==='ja'){
    await page.evaluate(k=>{
     const set=Storage.prototype.setItem;window.restoreParkQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.parkLedger)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};
    },key);
    await act(room.locator('[data-park-pick=can]'));await room.locator('[data-park-result=save-failed]').waitFor();
    assert.equal((await save()).parkLedger,undefined);await page.evaluate(()=>window.restoreParkQA());
   }
   const beforePick=venue3d?Number(await parkModel.getAttribute('data-room-display')):0;
   await act(room.locator('[data-park-pick=can]'));assert.deepEqual((await save()).parkLedger.picked,['can']);
   if(venue3d){
    await room.locator('[data-room-display="'+(beforePick|2)+'"]').waitFor();
    if(q.lang==='ja'&&process.env.VENUE_CAPTURE==='1')await civicScreenshot(context,page,output,'park-3d-ja');
   }
   await act(dialog.locator(':scope > header > button'));await door.waitFor();await open(true);
   assert.equal(await room.locator('[data-park-pick=can]').count(),0);
   await walk(1,5,-1,0,'KeyA');await walk(1,4,0,-1,'KeyW');
   await act(room.locator('[data-park-pick=paper]'));await walk(7,4,1,0,'KeyD');await act(room.locator('[data-park-pick=bottle]'));
   await walk(4,4,-1,0,'KeyA');await walk(4,2,0,-1,'KeyW');
   await act(room.locator('[data-park-sort=can]'));await act(room.locator('[data-park-bin=paper]'));
   await room.locator('[data-park-result=wrong]').waitFor();assert.deepEqual((await save()).parkLedger.sorted,[]);
   await act(room.locator('[data-park-bin=can]'));
   await act(room.locator('[data-park-sort=paper]'));await act(room.locator('[data-park-bin=paper]'));
   await act(room.locator('[data-park-sort=bottle]'));await act(room.locator('[data-park-bin=bottle]'));
   await room.locator('[data-park-complete]').waitFor();const s=await save();assert.deepEqual(s.parkLedger.sorted,['paper','can','bottle']);assert.equal(s.parkLedger.finishedDays,1);await unchanged();
   if(q.lang==='ja'&&!venue3d)await page.screenshot({path:join(output,'pocket-park-clean-ja.png'),timeout:7000,animations:'disabled'}).catch(()=>{});
   await act(dialog.locator(':scope > header > button'));await door.waitFor();await open(true);
   await room.locator('[data-park-sorted="3"]').waitFor();await room.locator('[data-park-finished="1"]').waitFor();await unchanged();assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'real park entry, walk, pickup, reload carrying, mis-sort correction, cleanup record and same exit');
  }catch(e){console.log('FAIL',q.lang,errors,e);await page?.screenshot({path:join(output,'park-diagnostic-'+q.lang+'.png'),timeout:2500,animations:'disabled'}).catch(()=>{});throw e;}
  finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
