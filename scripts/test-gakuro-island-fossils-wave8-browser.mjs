import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-fossils-wave8-'));
await mkdir(output,{recursive:true});
const fixture='/museum-fossils-wave8',saveKey='gakuro-island-save-v1';
let vite,browser;
try{
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-museum-fossils-wave8',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
 await vite.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
 const ids=['fossil-stromatolite','fossil-scale-tree-bark','fossil-coprolite','fossil-conodont','fossil-blastoid','fossil-feather-imprint'];
 const specimen='fossil-stromatolite',second='fossil-feather-imprint';
 const context=await browser.newContext({viewport:{width:1000,height:760},reducedMotion:'reduce',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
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
 assert.equal((await save()).inventory[specimen],0);
 for(const id of ids)await hall.locator('[data-museum-exhibit='+id+'][data-placed=true]').waitFor({state:'attached'});

 // Steer the actual player around the cases rather than setting their coordinates.
 const choice=id=>hall.locator('[data-museum-fossil-choice='+id+']');
 const inspect=b('展示を調べる',hall);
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
 await walk([[7,6.85],[3.15,6.85],[3.15,11.69],[2.75,11.69]]);
 await inspect.click({noWaitAfter:true});
 assert.equal(await hall.locator('[data-museum-fossil-choice]').count(),3);
 await choice(specimen).click({noWaitAfter:true});
 const inspected=hall.locator('[data-museum-inspected='+specimen+']');await inspected.waitFor();
 const model=inspected.locator('[data-island-fossil-model='+specimen+'][data-island-fossil-renderer=ready]');
 await model.waitFor();await model.locator('canvas').waitFor();
 const angle=await model.getAttribute('data-island-specimen-angle');
 const choices=inspected.locator('[data-museum-angle]');assert((await choices.count())>=2);await choices.nth(1).click({noWaitAfter:true});
 await page.waitForFunction(({id,angle})=>document.querySelector('[data-island-fossil-model='+id+']')?.getAttribute('data-island-specimen-angle')!==angle,{id:specimen,angle});
 await page.screenshot({path:join(output,'island-fossils-wave8-museum.png')});
 await b('展示室に戻る',hall).click({noWaitAfter:true});
 // Switch galleries and back to start at the normal entry rather than placing the player.
 await b('魚の水族館',hall).click({noWaitAfter:true});
 await page.locator('[data-island-museum][data-museum-room=fish]').waitFor();
 await b('化石展示室',page.locator('[data-island-museum]')).click({noWaitAfter:true});await hall.waitFor();
 assert.equal(await hall.getAttribute('data-museum-position'),'7.000,13.000','returning from another gallery uses the actual fossil entrance');
 await walk([[7,11.69],[5.17,11.69]]);
 await inspect.click({noWaitAfter:true});
 assert.equal(await hall.locator('[data-museum-fossil-choice]').count(),3);
 await choice(second).click({noWaitAfter:true});
 await hall.locator('[data-museum-inspected='+second+'] [data-island-fossil-renderer=ready] canvas').waitFor();
 await page.screenshot({path:join(output,'island-fossils-wave8-feather.png')});
 await open();hall=await enter();
 for(const id of ids){
  await hall.locator('[data-museum-exhibit='+id+'][data-placed=true]').waitFor({state:'attached'});
  const s=await save();assert.equal(s.inventory[id],0);assert.equal(s.fossilLog[id],1);assert.equal(s.fossilDonations[id],true);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS actual Island entry → six donations → walking → both physical trays, 3D choice and angle change → reload; screenshot '+output);
}finally{await browser?.close();await vite?.close();}
