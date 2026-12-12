import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const wave=['10','15','16'].includes(process.env.FOSSIL_WAVE)?process.env.FOSSIL_WAVE:'9';
const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-fossils-wave9-'));
await mkdir(output,{recursive:true});
const fixture='/museum-fossils-wave9',saveKey='gakuro-island-save-v1';
let vite,browser;
try{
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-museum-fossils-wave9',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
 await vite.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
 // Fill both rows of the same real tray so neither selection relies on the
 // closest-case default or on any missing donations in the adjacent trays.
 const lower=wave==='16'?['fossil-mammoth-molar']:wave==='15'?['fossil-bivalve']:wave==='10'?['fossil-straight-nautiloid','fossil-brachiopod','fossil-ray-tooth-plate']:['fossil-stromatolite','fossil-scale-tree-bark','fossil-coprolite'];
 const upper=wave==='16'?['fossil-three-toed-horse','fossil-moa-foot-bone']:wave==='15'?['fossil-mosasaur-jaw','fossil-centric-diatom','fossil-shark-denticles']:wave==='10'?['fossil-graptolite','fossil-scaphopod','fossil-horn-coral']:['fossil-horsetail-node','fossil-ant-amber','fossil-osteoderm'];
 const ids=[...lower,...upper],oldModel=lower.length===1?lower[0]:lower[1],newModel=upper[1];
 const context=await browser.newContext({viewport:{width:430,height:844},hasTouch:true,reducedMotion:'reduce',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 await context.route('**/*',r=>r.request().url().startsWith(url.split(fixture)[0])&&!/\.(?:ogg|mp3|wav|mp4|webm)(?:\?|$)/.test(r.request().url())?r.continue():r.abort());
 const errors=[];
 const noon=new Date('2026-07-19T12:00:00+09:00').valueOf();
 let page;
 async function open(){
  await page?.close();page=await context.newPage();page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(noon);
  await page.goto(url,{waitUntil:'commit',timeout:95000});await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').waitFor();
 }
 await open();
 await page.evaluate(async({ids,saveKey,noon})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const s=e.createIsland({mode:'real',seed:'ribbon-river',name:'化石の調査島',playerName:'旅人',avatar:'magic-minato'},noon);
  s.position=e.islandFacilityDoor(e.getIslandForState(s),'facility-museum');
  if(!s.position)throw Error('The museum has no entrance');
  for(const id of ids){s.inventory[id]=1;s.fossilLog[id]=1;}
  localStorage.setItem(saveKey,e.writeIslandSave(s));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
 },{ids,saveKey,noon});
 const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'});
 async function enter(){
  await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click({noWaitAfter:true});
  const p=page.locator('[data-island-problem-entry]');
  await b('計算',p).click({noWaitAfter:true});
  await b(/1(?:けた|ケタ)のたし算/,p).first().click({noWaitAfter:true});
  await b(/この条件で開始/,p).click({noWaitAfter:true});
  await b(/つづきから/).click({noWaitAfter:true});
  await page.locator('[data-island-facility-entry=facility-museum]').click({noWaitAfter:true});
  const hall=page.locator('[data-island-museum][data-museum-room=fossil]');
  await hall.waitFor();return hall;
 }
 const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,saveKey);
 await open();let hall=await enter();
 await b('寄贈カウンター',hall).click({noWaitAfter:true});
 for(const id of ids){
  await hall.locator('[data-museum-donate='+id+']').click({noWaitAfter:true});
  await page.waitForFunction(({k,id})=>JSON.parse(localStorage.getItem(k)).state.fossilDonations[id]===true,{k:saveKey,id});
 }
 await b('展示室に戻る',hall).click({noWaitAfter:true});
 assert.equal((await save()).inventory[newModel],0);
 for(const id of ids)await hall.locator('[data-museum-exhibit='+id+'][data-placed=true]').waitFor({state:'attached'});

 // Steer the actual player around the cases rather than setting their coordinates.
 const choice=id=>hall.locator('button[data-museum-fossil-choice='+id+']');
 const inspect=()=>b('展示を調べる',hall);
 async function walk(points){
  for(const [tx,tz] of points){
   let reached=false;
   for(let tries=0;tries<120;tries++){
    const [x,z]=(await hall.getAttribute('data-museum-position')).split(',').map(Number);
    const dx=tx-x,dz=tz-z;
    if(Math.abs(dx)<=.09&&Math.abs(dz)<=.09){reached=true;break;}
    const keys=[...(Math.abs(dx)>.09?[dx>0?'KeyD':'KeyA']:[]),...(Math.abs(dz)>.09?[dz>0?'KeyS':'KeyW']:[])];
    for(const key of keys)await page.keyboard.down(key);
    try{await page.waitForTimeout(33);}finally{for(const key of keys)await page.keyboard.up(key);}
    await page.waitForTimeout(23);
   }
   assert(reached,'Failed to steer to '+tx+','+tz+' from '+await hall.getAttribute('data-museum-position'));
  }
 }
 async function openTray(capture=false){
  await walk(wave==='16'?[[7,8.19],[8.8,8.19]]:wave==='15'?[[7,5.34],[5.17,5.34]]:wave==='10'?[[7,6.85],[11.24,6.85],[11.24,5.34]]:[[7,6.85],[3.15,6.85],[3.15,11.69],[2.75,11.69]]);
  if(capture)await page.screenshot({path:join(output,'wave'+wave+'-fossil-actual-two-tier-tray.png')});
  await inspect().click({noWaitAfter:true});
  const buttons=hall.locator('button[data-museum-fossil-choice]');
  assert.deepEqual(await buttons.evaluateAll(list=>list.map(el=>el.dataset.museumFossilChoice)),ids,
   'the same tray exposes both rows in stable order');
 }
 const actualModel=id=>hall.locator('[data-museum-inspected='+id+'] [data-island-fossil-model='+id+'][data-island-fossil-renderer=ready]');
 async function selected(id){
  await actualModel(id).waitFor();
  await actualModel(id).locator('canvas').waitFor();
  assert.equal(await choice(id).getAttribute('aria-pressed'),'true');
  assert.equal(await hall.locator('button[data-museum-fossil-choice][aria-pressed=true]').count(),1);
 }
 const awaitedGallery=()=>page.waitForFunction(count=>{
  const el=document.querySelector('[data-island-museum-models]');
  return el&&Number(el.dataset.islandMuseumModels)>=count;
 },ids.length);
 await awaitedGallery();
 await openTray(true);

 // Use native button keyboard activation; selecting an existing lower row
 // then the new upper row must change the loaded model, not just highlight.
 await choice(oldModel).focus();await page.keyboard.press('Enter');await selected(oldModel);
 // Move through the actual keyboard order of adjacent tier items.
 if(lower.length>1){
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.museumFossilChoice),lower[2]);
 }
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement?.dataset.museumFossilChoice),upper[0]);
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement?.dataset.museumFossilChoice),newModel);
 await page.keyboard.press('Space');await selected(newModel);
 assert.equal(await actualModel(oldModel).count(),0,'old preview unmounted on new selection');

 // Mobile touch selects both rows independently and rotates the actual new model.
 await choice(oldModel).tap();await selected(oldModel);
 await choice(newModel).tap();await selected(newModel);
 const angle=await actualModel(newModel).getAttribute('data-island-specimen-angle');
 const angles=hall.locator('[data-museum-inspected='+newModel+'] button[data-museum-angle]');
 assert((await angles.count())>=2);
 await angles.nth(1).tap();
 await page.waitForFunction(({id,angle})=>document.querySelector('[data-island-fossil-model='+id+']')?.getAttribute('data-island-specimen-angle')!==angle,{id:newModel,angle});
 const header=page.locator('dialog[data-facility-inspection][open] .island-service-header');
 const close=header.locator('[data-island-service-close]');
 const backBox=await close.boundingBox(),headBox=await header.boundingBox();
 assert(backBox&&headBox&&backBox.height>=44&&backBox.height<=53&&backBox.width>=95&&backBox.x+backBox.width<=headBox.x+headBox.width+1,'return label is horizontal, fits the screen and remains a large touch target');
 await page.screenshot({path:join(output,'wave'+wave+'-fossil-observation-touch.png')});

 // Reload through the ordinary launcher, check both rows were donated, then
 // reselect the former and new previews to prove their usable save survives.
 await open();hall=await enter();await awaitedGallery();
 for(const id of ids){
  await hall.locator('[data-museum-exhibit='+id+'][data-placed=true]').waitFor({state:'attached'});
  const s=await save();assert.equal(s.inventory[id],0);assert.equal(s.fossilLog[id],1);assert.equal(s.fossilDonations[id],true);
 }
 await openTray();await choice(oldModel).tap();await selected(oldModel);
 await choice(newModel).focus();await page.keyboard.press('Enter');await selected(newModel);
 assert.deepEqual(errors,[]);
 console.log('PASS actual Island: same two-tier tray, keyboard and touch selection, respective 3D GLBs, angle change, saved donations and usable after restart; images '+output);
}finally{await browser?.close();await vite?.close();}
