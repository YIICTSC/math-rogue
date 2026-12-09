import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {armCivicStop,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
const dir=process.env.QA_OUTPUT??await mkdtemp('/tmp/island-voyage-browser-');
await mkdir(dir,{recursive:true});
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(dir,'vite'),logLevel:'error',optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'voyage-browser',configureServer(s){s.middlewares.use('/check',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/check','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});}}]});
await vite.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.VOYAGE_TEST_3D==='1'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu'])]});
const key='gakuro-island-save-v1',render3d=process.env.VOYAGE_TEST_3D==='1';
try{
 const page=await browser.newPage({viewport:render3d?{width:1200,height:760}:{width:390,height:844},hasTouch:!render3d,reducedMotion:'reduce'}),errors=[];
 const activate=locator=>render3d?locator.click():locator.tap();
 await routeCivicHero(page,'magic-minato');
 page.on('pageerror',e=>errors.push(e.stack??e.message));page.setDefaultTimeout(55000);
 const time=new Date(2026,11,5,14).valueOf();await page.clock.setFixedTime(time);
 await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/check?lang=en',{waitUntil:'domcontentloaded',timeout:120000});
 const before=await page.evaluate(async({time,key,render3d})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const s=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Traveler',avatar:'magic-minato'},time);
  const a=await import('/src/mini-games/gakuro-island/islandFacilityConstructionActions.ts');
  const {DISH_IDS}=await import('/src/mini-games/gakuro-island/farmCatalog.ts');
  const {FISH_IDS}=await import('/src/mini-games/gakuro-island/fishCatalog.ts');
  const world=e.getIslandForState(s),hall=world.entities.find(x=>x.id==='hall'),airport='facility-airport';
  const p=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(hall.x-p.x)+Math.abs(hall.z-p.z)===1);
  s.position={x:p.x,z:p.z};s.coins=500;s.energy=30;s.gathered=Object.fromEntries(world.entities.filter(x=>x.item).slice(0,6).map(x=>[x.id,1]));
  s.recipeJournal={version:1,made:DISH_IDS.slice(0,12)};s.fishLog=Object.fromEntries(FISH_IDS.slice(0,6).map(id=>[id,1]));
  const validated=e.readIslandSave(e.writeIslandSave(s));
  const lot=a.listConstructionParcels(validated,airport).find(p=>a.prepareFacilityConstruction(validated,a.constructionChoice(validated,airport,p.lot)).code==='built');
  const result=a.prepareFacilityConstruction(validated,a.constructionChoice(validated,airport,lot.lot));
  const ready={...result.next,position:result.door};
  localStorage.setItem(key,e.writeIslandSave(ready));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2',render3d?'normal':'low');
  return {position:ready.position,fossil:ready.inventory['fossil-vertebra']};
 },{time,key,render3d});
 const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
 async function resume(reload=false){
  if(reload)await page.reload({waitUntil:'domcontentloaded'});
  await activate(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const picker=page.locator('[data-island-problem-entry]');
  await activate(picker.getByRole('button',{name:'Math',exact:true}));
  await activate(picker.getByRole('button',{name:/Math G1: Addition and Subtraction/}).first());
  await activate(picker.getByRole('button',{name:/Start with These Settings/}));
  await activate(page.getByRole('button',{name:/Continue/}));
 }
 await resume();await activate(page.locator('[data-island-facility-entry=facility-airport]'));
 const harbor=page.locator('[data-island-airport]');
 await harbor.waitFor();
 async function steer(x,z,dx,dz,code){
  const stop=await armCivicStop(page,{attr:'data-air-pose',x,z,dx,dz,key:code,tolerance:.20,touch:false,axisTolerance:.38});
  await page.keyboard.down(code);try{await stop();}finally{await page.keyboard.up(code);}
 }
 await steer(3,2,0,-1,'KeyW');await steer(1,2,-1,0,'KeyA');await page.keyboard.press('KeyE');
 const departures=harbor.getByRole('region',{name:'Passenger departures'});
 await departures.getByRole('combobox',{name:'Choose destination'}).selectOption('dinosaurs');
 await page.screenshot({path:join(dir,'air-passenger-departures.png')});
 await activate(departures.locator('[data-voyage-depart=dinosaurs]'));
 const voyage=page.locator('[data-island-voyage=dinosaurs]');await voyage.waitFor();
 await voyage.locator('[data-voyage-renderer="'+(render3d?'webgl':'2d')+'"]').waitFor();
 if(render3d)await voyage.locator('[data-voyage-landmarks="2"]').waitFor();
 if(render3d&&process.env.ISLAND_HERO_ASSETS)await voyage.locator('[data-voyage-hero=model]').waitFor();
 const trip=(await saved()).voyages.active;
 const map=await page.evaluate(async t=>(await import('/src/mini-games/gakuro-island/islandVoyages.ts')).voyageMap(t),trip);
 const str=p=>p.x+','+p.z,first=map.landmarks[0],second=map.landmarks[1];
 async function go(from,to){
  const visited=new Set([str(from)]),q=[[from,[]]];
  while(q.length){
   const [p,path]=q.shift();
   if(str(p)===str(to)){for(const [name,destination] of path){await activate(voyage.getByRole('button',{name,exact:true}));await voyage.and(page.locator('[data-voyage-position="'+str(destination)+'"]')).waitFor();}return;}
   for(const [dx,dz,name] of [[1,0,'Step east'],[0,1,'Step south'],[-1,0,'Step west'],[0,-1,'Step north']]){
    const n={x:p.x+dx,z:p.z+dz};
    if(n.x<0||n.x>=13||n.z<0||n.z>=10||!map.tiles[n.z*13+n.x]||map.sites.some(r=>str(r.at)===str(n))||visited.has(str(n)))continue;
    visited.add(str(n));q.push([n,[...path,[name,n]]]);
   }
  }
  assert.fail('No real path');
 }
 await go(trip.position,first.approach);
 await activate(voyage.locator('[data-voyage-study]'));
 const field=voyage.getByRole('dialog');
 await field.waitFor();
 await activate(field.locator('[data-voyage-answer="'+(1-first.answer)+'"]'));
 await field.getByRole('status').waitFor();
 assert.equal((await saved()).voyages.active.inspected,undefined);
 await page.evaluate(k=>{const save=Storage.prototype.setItem;window.restoreField=()=>{Storage.prototype.setItem=save;};Storage.prototype.setItem=function(key,value){if(k===key)throw Error('fixture rejects write');return save.call(this,key,value);};},key);
 await activate(field.locator('[data-voyage-answer="'+first.answer+'"]'));
 assert.equal((await saved()).voyages.active.inspected,undefined);
 await page.evaluate(()=>window.restoreField());
 await activate(field.locator('[data-voyage-answer="'+first.answer+'"]'));
 await field.locator('[data-voyage-field-result=recorded]').waitFor();
 await page.screenshot({path:join(dir,render3d?'dinosaur-field-note-3d.png':'dinosaur-field-note-touch.png')});
 await activate(field.getByRole('button',{name:'Close',exact:true}));
 await page.screenshot({path:join(dir,render3d?'dinosaur-island-3d.png':'dinosaur-island-touch.png')});
 await resume(true);
 await voyage.waitFor();
 assert.equal(await voyage.getAttribute('data-voyage-position'),str(first.approach));
 assert.deepEqual((await saved()).voyages.active.inspected,[first.id]);
 await go(first.approach,second.approach);
 await activate(voyage.locator('[data-voyage-study]'));
 await activate(field.locator('[data-voyage-answer="'+second.answer+'"]'));
 await field.locator('[data-voyage-field-result=recorded]').waitFor();
 await activate(field.getByRole('button',{name:'Close',exact:true}));
 await go(second.approach,trip.position);
 await activate(voyage.locator('[data-voyage-return]'));await voyage.waitFor({state:'detached'});
 const after=await saved();
 assert.equal(after.inventory['survey-fossil'],1);
 assert.equal(after.inventory['fossil-vertebra'],before.fossil);
 assert.deepEqual(after.voyages.fieldNotes,[first.id,second.id]);
 assert.deepEqual(after.position,before.position);
 assert.deepEqual(errors,[]);
 console.log('PASS '+(render3d?'1200x760 desktop 3D':'390x844 touch 2D')+' actual boarding without demo, two landmarks, incorrect/rejected save, reload, safe return and once-only keepsake');
}finally{await browser.close();await vite.close();}
