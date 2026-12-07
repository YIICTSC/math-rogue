import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {armCivicStop,checkCivicView,civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-town-outing-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-town-outing',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.OUTING_CASE&&process.env.OUTING_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{

   const hero='magic-minato',wear='petal',hall='facility-town-hall',idea=q.lang==='en'?'walk':q.lang==='hi'?'music':'picnic';
   const destination=idea==='music'?'facility-wind-hall':'facility-park',roomKind=idea==='music'?'windHall':'park';
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(50000);
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   await page.evaluate(async({key,time,hero,wear,low,hall})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const a=await import('/src/mini-games/gakuro-island/islandFacilityConstructionActions.ts');
    const initial=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time);
    const s={...initial,parkSite:'garden',windHallSite:'hill',coins:104,energy:17,wardrobe:{version:1,revision:1,owned:[wear],wear}};
    const w=e.getIslandForState(s),workbench=w.entities.find(p=>p.id==='hall');
    const p=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(workbench.x-p.x)+Math.abs(workbench.z-p.z)===1);
    s.position={x:p.x,z:p.z};s.gathered=Object.fromEntries(w.entities.filter(x=>x.item).slice(0,6).map(x=>[x.id,1]));
    const plots=a.listConstructionParcels(s,hall).map(p=>a.prepareFacilityConstruction(s,a.constructionChoice(s,hall,p.lot)));
    const built=plots.find(p=>p.code==='built');if(!built)throw Error('Could not fixture the real town hall');
    localStorage.setItem(key,e.writeIslandSave({...built.next,position:built.door}));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
   },{key,time,hero,wear,low:q.lang==='en',hall});
   const act=l=>q.touch?l.tap():l.click(),field=page.locator('[data-island-phase=field]');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const shot=async n=>{await civicScreenshot(context,page,output,n+'-'+q.lang);};
   async function resume(){
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await field.waitFor();
   }
   async function enter(id){
    const door=page.locator('[data-island-facility-entry='+id+']');
    await page.locator('.island-sheet-overlay').waitFor({state:'detached'});
    if(!await door.isVisible())await walkToIslandFacility(page,id,{step:async(label,tile)=>{
      await page.keyboard.press(label);
      try{await field.and(page.locator('[data-island-position="'+tile+'"]')).waitFor({timeout:3400});}
      catch(e){
       console.error('OUTSIDE',id,label,tile,await field.getAttribute('data-island-position'),await page.locator('.island-sheet header h2').allTextContents());
       throw e;
      }
    }});
    await door.waitFor();await act(door);
   }
   async function steer(room,attr,x,z){
    const [a,b]=(await room.getAttribute(attr)).split(',').map(Number);
    const deltaX=x-a,deltaZ=z-b;
    const vector=Math.hypot(deltaX,deltaZ);
    if(vector<.21)return;
    let dx=0,dz=0,m=x,n=z;
    if(q.touch){dx=deltaX/vector;dz=deltaZ/vector;}else{
     if(Math.abs(deltaX)>.22){dx=Math.sign(deltaX);n=b;}
     else{dz=Math.sign(deltaZ);m=a;}
    }
    const key=dx<0?'KeyA':dx>0?'KeyD':dz<0?'KeyW':'KeyS';
    const stick=room.locator('.island-stick');
    if(q.touch)await stick.scrollIntoViewIfNeeded();
    const stop=await armCivicStop(page,{attr,x:m,z:n,dx,dz,key,tolerance:.20,axisTolerance:.32,touch:q.touch});
    if(q.touch){
     const box=await stick.boundingBox(),c=await context.newCDPSession(page),cx=box.x+box.width/2+9,cy=box.y+box.height/2-8;
     try{
      await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
      await room.locator('[data-island-stick][data-active=true]').waitFor();
      await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*26,y:cy+dz*26,id:1}]});
      await stop();
     }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    }else{
     await page.keyboard.down(key);try{await stop();}finally{await page.keyboard.up(key);}
    }
    if(Math.abs(m-x)>.21||Math.abs(n-z)>.21)await steer(room,attr,x,z);
   }
   async function pos(room,attr,x,z){
    const [a,b]=(await room.getAttribute(attr)).split(',').map(Number);
    if(Math.abs(a-x)>.22)await steer(room,attr,x,b);
    if(Math.abs(b-z)>.22)await steer(room,attr,x,z);
   }
   console.log('START',q.lang,idea);
   await resume();await enter(hall);
   const town=page.locator('[data-island-town-hall]');
   await checkCivicView(town,'townHall',hero,wear);await pos(town,'data-town-pose',3,2);await pos(town,'data-town-pose',5,2);
   await town.and(page.locator('[data-town-station="2"]')).waitFor();
   await act(town.locator('[data-island-service="2"]'));await act(town.locator('[data-town-idea='+idea+']'));
   await town.locator('[data-town-outing-venue='+destination+']').waitFor();await shot('outing-noticeboard');
   const initial=await save();
   await act(town.locator('[data-island-service-close]'));await act(page.locator('[data-island-interior=townHall] > header > button').first());
   await enter(destination);
   const room=page.locator(idea==='music'?'[data-island-wind-hall]':'[data-island-pocket-park]');
   const attr=idea==='music'?'data-wind-pose':'data-park-pose';
   await checkCivicView(room,roomKind,hero,wear);
   const outing=room.locator('[data-town-outing='+idea+']');
   const stops={picnic:[[2,4],[6,4],[4,2]],walk:[[1,3],[7,4],[5,2]],music:[[1,4],[7,4],[4,2]]}[idea];
   const marker=process.env.CIVIC_FALLBACK==='1'?'[data-town-outing-marker]':'[data-room-outing="0"]';
   await room.locator(marker).waitFor();
   const step=i=>outing.locator('[data-town-outing-step="'+i+'"]');
   assert(await step(0).isDisabled());
   for(let i=0;i<3;i++){
    const [x,z]=stops[i];
    // The centre aisle bypasses seats; use the same safe route in each renderer.
    if(idea==='music'&&i===2)await pos(room,attr,4,4);
    if(i===0&&z===3)await pos(room,attr,x,4);
    if(idea==='walk'&&i===1)await pos(room,attr,1,4);
    await pos(room,attr,x,z);
    assert(!(await step(i).isDisabled()),'Action requires reaching the marked location');
    if(q.lang==='ja'&&i===0){
     await page.evaluate(k=>{
      const set=Storage.prototype.setItem;window.restoreOutingSave=()=>{Storage.prototype.setItem=set;};
      Storage.prototype.setItem=function(name,v){if(name===k&&JSON.parse(v).state.townJournal?.outings)throw new DOMException('QA','QuotaExceededError');return set.call(this,name,v);};
     },key);
     await act(step(i));await outing.locator('[data-town-outing-result=save-failed]').waitFor();
     assert.equal((await save()).townJournal.outings,undefined);
     await page.evaluate(()=>window.restoreOutingSave());
    }
    if(i===1){await room.locator('[data-civic-room='+roomKind+']').scrollIntoViewIfNeeded();await shot('outing-venue');}
    await act(step(i));
    await outing.and(room.locator('[data-town-outing-count="'+(i+1)+'"]')).waitFor();
   }
   await outing.locator('[data-town-outing-complete]').waitFor();
   const recorded=await save();assert.deepEqual(recorded.townJournal.outings,{['winter:'+idea]:3});
   for(const k of ['coins','energy','inventory','parkLedger','windHall','facilityConstruction'])assert.deepEqual(recorded[k],initial[k]);
   await shot('outing-complete');
   await page.reload({waitUntil:'domcontentloaded'});await resume();await enter(destination);
   await outing.locator('[data-town-outing-complete]').waitFor();assert.equal(await outing.locator('[data-town-outing-step]').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,idea,'board → real venue → three stops → saved → reload; unchanged resources');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
