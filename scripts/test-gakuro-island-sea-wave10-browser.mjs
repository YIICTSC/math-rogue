import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-sea-wave10-'));
await mkdir(output,{recursive:true});
const urlPath='/island-test',key='gakuro-island-save-v1';
const M={
 ja:{lang:0,viewport:{width:1200,height:760},id:'islandNautilus',
  math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,
  enter:'海に入る',dive:'もぐる',collect:'海の幸をとる',shore:'岸に戻る',room:'海の幸展示室',
  desk:'寄贈カウンター',back:'展示室に戻る',inspect:'展示を調べる',leave:'島へ出る'},
 en:{lang:1,viewport:{width:390,height:844},id:'islandWakame',
  math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,
  enter:'Enter the sea',dive:'Dive',collect:'Collect sea life',shore:'Return to shore',room:'Sea life gallery',
  desk:'Donation desk',back:'Back to gallery',inspect:'Inspect exhibit',leave:'Leave museum'},
 hi:{lang:2,viewport:{width:844,height:390},id:'islandSlipperLobster',
  math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,
  enter:'うみに はいる',dive:'もぐる',collect:'うみの さちを とる',shore:'きしに もどる',room:'うみの さち てんじしつ',
  desk:'きぞう カウンター',back:'てんじしつに もどる',inspect:'てんじを しらべる',leave:'しまへ でる'},
};
let vite,browser;
try{
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-marine-entry',configureServer(s){s.middlewares.use(urlPath,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(urlPath,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const exactUrl='http://127.0.0.1:'+vite.httpServer.address().port+urlPath;

 for(const [lang,o] of Object.entries(M)){
  if((process.env.SEA_CASE??'ja')!==lang&&process.env.SEA_CASE!=='all')continue;
  const c=await browser.newContext({locale:lang==='en'?'en-US':'ja-JP',timezoneId:'Asia/Tokyo',viewport:o.viewport,reducedMotion:'reduce',hasTouch:lang!=='ja'});
  const p=await c.newPage(),errors=[];
  p.setDefaultTimeout(60_000);p.on('pageerror',e=>errors.push(e.message));
  await c.route('**/*',route=>route.request().url().startsWith(exactUrl.replace(urlPath,''))?route.continue():route.abort());
  const use=l=>lang==='ja'?l.click({noWaitAfter:true}):l.tap({noWaitAfter:true});
  const b=(name,scope=p)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first();
  const save=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,key);
  const field=p.locator('[data-island-phase=field]'),museum=p.locator('[data-island-museum]');
  const frame=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  async function enterIsland(){
   await use(p.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
   const choice=p.locator('[data-island-problem-entry]');
   await use(b(o.math,choice));await use(b(o.unit,choice));await use(b(o.start,choice));await use(b(o.resume));
   await field.waitFor();
  }
  async function seaGallery(){
   if(!await museum.isVisible())await use(p.locator('[data-island-facility-entry=facility-museum]'));
   await museum.waitFor();
   await use(b(o.room,museum));
   await museum.and(p.locator('[data-museum-room=sea]')).waitFor();
   const renderer=museum.locator('[data-museum-renderer=webgl]');
   await renderer.locator('canvas').waitFor();
   assert.equal(await museum.locator('[data-museum-exhibit]').count(),await p.evaluate(async()=>
    (await import('/src/mini-games/gakuro-island/seaCatalog.ts')).SEA_IDS.length));
   return renderer;
  }
  async function seeSpecimen(fixture,walk=true){
   for(const [code,expected] of (walk?fixture.galleryPath:[])){
    await p.keyboard.press(code);
    await p.waitForFunction(want=>{const s=document.querySelector('[data-island-museum]')?.getAttribute('data-museum-position');return s?.split(',').map(Number).every((v,i)=>Math.abs(v-want[i])<.012);},expected);
   }
   await use(b(o.inspect,museum));
   const pane=museum.locator('[data-museum-inspected='+o.id+']');
   await pane.waitFor();
   const model=pane.locator('[data-island-fossil-model='+o.id+'][data-island-fossil-renderer=ready]');
   await model.waitFor();await model.locator('canvas').waitFor();
   return {pane,model};
  }
  let stage='test fixture';
  try{
   await p.goto(exactUrl+'?lang='+lang,{waitUntil:'domcontentloaded'});
   await p.locator('button[data-mini-game-id=GAKURO_ISLAND]').waitFor();
   // A synthetic *empty* save is placed at a normal shoreline with a deterministic collection spot.
   // No caught specimen, donation flag, position warp or app state hook is used after entry.
   const fixture=await p.evaluate(async({id,key,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const d=await import('/src/mini-games/gakuro-island/diving.ts');
    const m=await import('/src/mini-games/gakuro-island/museumLayout.ts');
    const l=await import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts');
    const card=(await import('/src/mini-games/gakuro-island/museumSpecimenCards.ts')).specimenObservation(id);
    const dir=[['ArrowLeft',-1,0],['ArrowRight',1,0],['ArrowUp',0,-1],['ArrowDown',0,1]];
    const xy=p=>[p.x,p.z],k=p=>xy(p).join(',');
    const seasonMonth=id==='islandWakame'?11:7,hour=id==='islandWakame'?10:21;
    const t=new Date(2026,seasonMonth-1,3,hour,15).getTime();
    const base=e.createIsland({seed:'ribbon-river',name:'海凪島',playerName:'旅人',mode:'real',avatar:'magic-minato'},t);
    base.energy=20;
    const world=e.getIslandForState(base),door=e.islandFacilityDoor(world,'facility-museum');
    if(!door)throw Error('No legal museum entrance in fixture');
    const seen=new Set([k(door)]),land=[{point:door,path:[]}];
    for(const n of land){
     if(n.path.length>=40)continue;
     for(const [code,x,z] of dir){
      const p={x:n.point.x-x,z:n.point.z-z};
      if(seen.has(k(p))||!e.canStepIslandSurface(base,p,n.point))continue;
      seen.add(k(p));land.push({point:p,path:[[code,k(n.point)],...n.path]});
     }
    }
    const stations=l.MUSEUM_ROOM_STATIONS.sea,station=stations.find(s=>s.ids.includes(id));
    if(!station)throw Error('No aquarium station for '+id);
    const keyPoint=p=>xy(p).map(v=>v.toFixed(3)).join(',');
    const vis=new Set([keyPoint(m.MUSEUM_ENTRY)]),hall=[{point:m.MUSEUM_ENTRY,path:[]}];
    let galleryPath;
    for(const n of hall){
     const distance=m.museumDistance(n.point,station);
     if(distance<=1.60&&stations.every(s=>s===station||m.museumDistance(n.point,s)>distance+.02)){galleryPath=n.path;break;}
     for(const [code,x,z] of dir){
      const p=m.museumStep(n.point,x,z,stations),pointKey=keyPoint(p);
      if(vis.has(pointKey))continue;
      vis.add(pointKey);hall.push({point:p,path:[...n.path,[code,xy(p)]]});
     }
    }
    if(!galleryPath)throw Error('Cannot walk up to the specimen aquarium');
    for(const n of land){
     const tmp={...base,position:n.point},initial=d.beginDive(tmp);
     if(!initial)continue;
     const swimmers=[{state:initial,path:[]}],water=new Set([k(initial.position)]);
     for(const w of swimmers){
      const hit=d.collectDive(tmp,d.submergeDive(tmp,w.state,1000),1580);
      if(hit.code==='collected'&&hit.catch===id){
       if(tmp.inventory[id]!==0||tmp.seaDonations[id])throw Error('New save is not empty');
       localStorage.setItem(key,e.writeIslandSave(tmp));
       localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
       return {time:t,landPath:n.path,swimPath:w.path,start:k(n.point),galleryPath,card,station:station.id};
      }
      if(w.path.length>=5)continue;
      for(const [code,x,z] of dir){
       const moved=d.moveDive(tmp,w.state,x,z),next=k(moved.position);
       if(water.has(next))continue;
       water.add(next);swimmers.push({state:moved,path:[...w.path,code]});
      }
     }
    }
    throw Error('No ordinary reachable dive spot for '+id);
   },{id:o.id,key,low:process.env.SEA_LOW!=='0'});
   await p.clock.setFixedTime(fixture.time);
   await p.reload({waitUntil:'domcontentloaded'});await enterIsland();
   stage='dive';
   assert.equal(await field.getAttribute('data-island-position'),fixture.start);
   assert.equal((await save()).inventory[o.id],0);
   await use(b(o.enter));await b(o.dive).waitFor();
   for(const code of fixture.swimPath){await p.keyboard.press(code);await frame();}
   await use(b(o.dive));await b(o.collect).waitFor();
   await p.waitForTimeout(650);await use(b(o.collect));
   await p.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).state.seaLog[id]===1,{key,id:o.id});
   assert.equal((await save()).inventory[o.id],1);
   await civicScreenshot(c,p,output,'sea-wave10-'+lang+'-caught');
   await use(b(o.shore));await b(o.enter).waitFor();
   assert.equal(await field.getAttribute('data-island-position'),fixture.start,'Swimming cannot shift persisted land location');
   stage='walk and donate';
   for(const [code,tile] of fixture.landPath){
    await p.keyboard.press(code);
    await field.and(p.locator('[data-island-position="'+tile+'"]')).waitFor();
   }
   const renderer=await seaGallery();
   await use(b(o.desk,museum));
   await use(museum.locator('[data-museum-donate='+o.id+']'));
   await museum.locator('[data-museum-donate='+o.id+']').waitFor({state:'detached'});
   const adopted=await save();
   assert.equal(adopted.inventory[o.id],0);assert.equal(adopted.seaLog[o.id],1);assert.equal(adopted.seaDonations[o.id],true);
   await use(b(o.back,museum));
   const displayed=museum.locator('[data-museum-exhibit='+o.id+'][data-placed=true]');
   await displayed.waitFor({state:'attached'});
   await renderer.and(museum.locator('[data-island-museum-models="1"]')).waitFor();
   await civicScreenshot(c,p,output,'sea-wave10-'+lang+'-aquarium');
   stage='observation';
   // The real selected station must be the newly added aquarium, not a reused old row.
   const walkToDisplay=async()=>{
    for(const [code,expected] of fixture.galleryPath){
     await p.keyboard.press(code);
     await p.waitForFunction(want=>{const s=document.querySelector('[data-island-museum]')?.getAttribute('data-museum-position');return s?.split(',').map(Number).every((v,i)=>Math.abs(v-want[i])<.012);},expected);
    }
   };
   await walkToDisplay();
   const watch=museum.locator('[data-museum-watch-open]'),watchExit=museum.locator('[data-museum-watch-exit]');
   await use(watch);await renderer.and(museum.locator('[data-museum-focus='+fixture.station+']')).waitFor();
   await frame();await frame();
   await civicScreenshot(c,p,output,'sea-wave10-'+lang+'-new-tank');
   await use(watchExit);await renderer.and(museum.locator('[data-museum-focus=none]')).waitFor();
   const {pane,model}=await seeSpecimen(fixture,false);
   const digest=async()=>createHash('sha256').update(await model.locator('canvas').screenshot()).digest('hex');
   await frame();const front=await digest();
   const above=pane.locator('[data-museum-angle=above]');await use(above);
   await model.and(pane.locator('[data-island-specimen-angle=above]')).waitFor();
   await frame(); assert.notEqual(await digest(),front,'Angle changes the rendered pixels, not only the button');
   const side=pane.locator('[data-museum-angle=side]');await use(side);
   await model.and(pane.locator('[data-island-specimen-angle=side]')).waitFor();
   const card=pane.locator('[data-museum-specimen-card='+o.id+']');
   await use(card.locator(':scope > summary'));
   await use(card.locator('[data-museum-specimen-choice="'+((fixture.card.correct+1)%3)+'"]'));
   await card.locator('[data-museum-specimen-result=retry]').waitFor();
   const answer=card.locator('[data-museum-specimen-choice="'+fixture.card.correct+'"]');
   assert.equal((await answer.textContent()).trim(),fixture.card.choices[fixture.card.correct][o.lang]);
   await use(answer);
   assert((await card.locator('[data-museum-specimen-result=found]').textContent()).includes(fixture.card.detail[o.lang]));
   await model.scrollIntoViewIfNeeded();
   await civicScreenshot(c,p,output,'sea-wave10-'+lang+'-observation');
   stage='reopen';
   await use(b(o.back,museum));await use(b(o.leave,p.locator('[data-island-interior=museum]')));
   await museum.waitFor({state:'detached'});
   await p.reload({waitUntil:'domcontentloaded'});await enterIsland();await seaGallery();
   await displayed.waitFor({state:'attached'});await seeSpecimen(fixture);
   const restored=await save();
   for(const p of ['seaDonations','seaLog','seaDays','inventory','energy','coins'])assert.deepEqual(restored[p],adopted[p],p);
   assert.deepEqual(errors,[]);
   console.log('PASS marine wave 10',lang,o.id,o.viewport.width,o.viewport.height,'actual coast→swim/dive→walk→donate→visible tank→3D angle pixels→localized card→reload',output);
  }catch(err){
   console.error('FAILED marine wave 10',lang,stage,err.message,errors,(await p.locator('body').innerText().catch(()=>'' )).slice(0,1800));
   await civicScreenshot(c,p,output,'failed-sea-wave10-'+lang).catch(()=>{});throw err;
  }finally{await c.close();}
 }
}finally{await browser?.close();await vite?.close();}
