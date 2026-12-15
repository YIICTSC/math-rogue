import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const temp=await mkdtemp(join(tmpdir(),'island-p5-combined-'));
const route='/island-p5-combined',proof=process.env.ISLAND_P5_COMBINED_SHOTS;
if(proof)await mkdir(proof,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(temp,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-p5-combined',configureServer(s){s.middlewares.use(route,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const [width,height] of [[1280,800],[390,844]].filter(([w])=>!process.env.ISLAND_P5_COMBINED_WIDTH||Number(process.env.ISLAND_P5_COMBINED_WIDTH)===w)){
  const touch=width<900,page=await browser.newPage({viewport:{width,height},hasTouch:touch,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
  const press=loc=>touch?loc.tap():loc.click(),errors=[];
  page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-19T10:00:00+09:00'));
  await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+route+'?lang=ja');
  await page.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor();
  const fixture=await page.evaluate(async touch=>{
   const prefix='/src/mini-games/gakuro-island/';
   const e=await import(prefix+'engine.ts'),p=await import(prefix+'islandLodgePlacement.ts');
   const c=await import(prefix+'islandLodgeConstruction.ts'),f=await import(prefix+'friendship.ts'),v=await import(prefix+'islandVillaStorage.ts');
   const base=e.createIsland({mode:'real',name:'こもれび島',playerName:'ひなた',seed:'ribbon-river'});
   const survey=p.planIslandLodgePlacement(base);
   if(survey.code!=='placeable')throw Error('missing known lodge site: '+survey.code);
   const {origin,front,footprint}=survey.plan;
   const result=c.prepareIslandLodgeConstruction({...base,lodgeBookmark:origin},{owner:base,expectedOrigin:origin});
   if(result.code!=='ready')throw Error(result.code);
   const npc=e.getResidents(base).find(r=>r.id==='komugi');
   const positioned={...result.state,position:{x:npc.x,z:npc.z},energy:13,coins:17};
   const seeded=f.talkToResident(positioned,npc.id).state;
   localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(seeded));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',touch?'low':'normal');
   return {key:e.ISLAND_SAVE_KEY,villaKey:v.islandVillaKey(seeded),front,footprint};
  },touch);
  const select=async()=>{
   await press(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const p=page.locator('[data-island-problem-entry]');
   await press(p.getByRole('button',{name:'計算',exact:true}));
   await press(p.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
   await press(p.getByRole('button',{name:'この条件で開始',exact:true}));
   await press(page.getByRole('button',{name:/つづきから/}));
  };
  const read=()=>page.evaluate(({key,villaKey})=>({island:JSON.parse(localStorage.getItem(key)).state,villa:JSON.parse(localStorage.getItem(villaKey))}),fixture);
  const field=page.locator('[data-island-phase=field]');
  await select();await field.waitFor();
  const before=await read();
  assert.equal(before.island.winterResidentEvent,undefined);
  assert.equal(before.island.lodgeStay,undefined);
  assert.equal(before.villa,null);
  await press(page.locator('[data-island-talk=komugi]'));
  await press(page.locator('[data-resident-command=talk]'));
  await press(page.locator('[data-island-winter-hear]'));
  await page.locator('[data-island-winter-event=heard]').waitFor();
  const winter=await read();assert(winter.island.winterResidentEvent.completed);
  await press(page.locator('[data-resident-command=request]'));
  await press(page.locator('[data-open-island-villa]'));
  const villa=page.locator('[data-island-villa]');
  const link=key=>villa.locator(key);
  await press(link('[data-villa-open]'));
  await press(link('[data-villa-tile="1,1"]'));await press(link('[data-villa-place=bench]'));
  await press(link('[data-villa-tile="3,2"]'));await press(link('[data-villa-place=lantern]'));
  await press(link('[data-villa-finish]'));await page.locator('[data-island-villa=finished]').waitFor();
  await press(link('[data-villa-bookshelf-inspect]'));await link('[data-villa-reading]').waitFor();
  const afterVilla=await read();
  assert.equal(afterVilla.villa.phase,'finished');
  assert.deepEqual(afterVilla.island.winterResidentEvent,winter.island.winterResidentEvent);
  const villaExit=page.locator('[data-island-interior=villa] > header').getByRole('button',{name:'外へ出る',exact:true});
  await press(villaExit);
  await villa.waitFor({state:'detached'});
  const map=await page.evaluate(async ({key,front,footprint})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const state=e.readIslandSave(localStorage.getItem(key));
   const cell=p=>p.x+','+p.z;
   const reserved=new Set(footprint.map(cell)),seen=new Set([cell(state.position)]);
   const queue=[{p:state.position,path:[]}];
   for(let i=0;i<queue.length;i++){
    const {p,path}=queue[i];if(cell(p)===cell(front))return path;
    for(const [k,dx,dz] of [['ArrowUp',0,-1],['ArrowRight',1,0],['ArrowDown',0,1],['ArrowLeft',-1,0]]){
     const n={x:p.x+dx,z:p.z+dz};if(seen.has(cell(n))||!e.canStepIslandSurface(state,p,n,p=>reserved.has(cell(p))))continue;
     seen.add(cell(n));queue.push({p:n,path:[...path,[k,cell(n)]]});
    }
   }
   return null;
  },fixture);
  assert(map?.length>0,'no re-seeding or teleport between villa and lodge');
  for(const [arrow,cell] of map){
   await page.keyboard.press(arrow);
   await page.waitForFunction(cell=>document.querySelector('[data-island-phase=field]')?.getAttribute('data-island-position')===cell,cell);
  }
  await press(page.locator('[data-island-lodge-entrance]'));
  await press(page.locator('[data-island-lodge-stay-choice=woodland]'));
  await press(page.locator('[data-island-lodge-stay-request]'));
  await press(page.locator('[data-island-lodge-stay-confirm]'));
  await page.locator('[data-island-lodge-stayed=woodland]').waitFor();
  await press(page.locator('[data-island-lodge-souvenir-claim]'));
  await page.locator('[data-island-lodge-souvenir=owned]').waitFor();
  const combined=await read();
  assert.equal(combined.island.lodgeSouvenir,'seaside-postcard');
  assert.deepEqual(combined.island.lodgeStayHistory,[combined.island.lodgeStay]);
  assert.deepEqual(combined.island.winterResidentEvent,winter.island.winterResidentEvent);
  assert.deepEqual(combined.villa,afterVilla.villa);
  for(const k of ['inventory','coins','energy','homeFurnishings','lodgeConstruction'])assert.deepEqual(combined.island[k],before.island[k]);
  await page.reload();await select();await field.waitFor();
  await press(page.locator('[data-island-lodge-entrance]'));
  await page.locator('[data-island-lodge-souvenir=owned]').waitFor();
  const after=await read();for(const name of ['winterResidentEvent','lodgeStay','lodgeStayHistory','lodgeSouvenir'])assert.deepEqual(after.island[name],combined.island[name]);
  assert.deepEqual(after.villa,afterVilla.villa);
  assert.deepEqual(errors,[]);
  if(proof)await page.getByRole('dialog').screenshot({path:join(proof,'combined-p5-persisted-'+width+'.png')});
  await page.close();console.log('PASS P5 same island launcher → winter → villa + bookshelf → walked to lodge + stay + postcard → reload',width);
 }
}finally{await browser?.close();await vite?.close();await rm(temp,{recursive:true,force:true});}
