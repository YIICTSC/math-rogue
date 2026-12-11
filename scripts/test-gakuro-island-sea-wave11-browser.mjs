import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot} from './fixtures/island-civic-room-proof.mjs';

const out=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-sea-wave11-'));
await mkdir(out,{recursive:true});
const key='gakuro-island-save-v1',id='islandHorseshoeCrab',time=Date.parse('2026-07-03T10:15:00+09:00');
const land=[['ArrowRight','35,10'],['ArrowDown','35,11'],['ArrowRight','36,11'],['ArrowRight','37,11']];
const hall=[['ArrowLeft',[3,6]],['ArrowUp',[3,5]],['ArrowUp',[3,4]],['ArrowUp',[3,3]],['ArrowLeft',[2.6667,3]]];
let vite, browser, context, page, stage='launch';
try{
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},appType:'custom',cacheDir:join(out,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'marine-wave11-fixture',configureServer(s){
   s.middlewares.use('/island-test',async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const origin='http://127.0.0.1:'+vite.httpServer.address().port;
 context=await browser.newContext({locale:'ja-JP',timezoneId:'Asia/Tokyo',viewport:{width:1200,height:760},reducedMotion:'reduce'});
 await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
 page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60_000);
 const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first();
 const use=l=>l.click({noWaitAfter:true});
 const field=page.locator('[data-island-phase=field]'),museum=page.locator('[data-island-museum]');
 const position=coord=>field.and(page.locator('[data-island-position="'+coord+'"]')).waitFor();
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
 const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await page.clock.setFixedTime(time);await page.goto(origin+'/island-test?lang=ja',{waitUntil:'domcontentloaded'});
 const start=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 await start.waitFor();
 stage='empty fixture and actual seabed point';
 await page.evaluate(async({key,id,time,low})=>{
  const [e,d]=await Promise.all([import('/src/mini-games/gakuro-island/engine.ts'),import('/src/mini-games/gakuro-island/diving.ts')]);
  const s=e.createIsland({seed:'ribbon-river',name:'海凪島',playerName:'旅人',mode:'real',avatar:'magic-minato'},time);
  s.position={x:34,z:10};s.coins=103;s.energy=20;
  const entry=d.beginDive(s);if(!entry||entry.position.x!==34||entry.position.z!==9)throw Error('Shore fixture no longer enters expected real sea');
  const witness=d.moveDive(s,d.moveDive(s,entry,0,-1),0,-1);
  const spot=d.seaSpots(s,entry).find(x=>x.id==='34,7');
  const proof=d.collectDive(s,d.submergeDive(s,witness,1000),1580);
  if(witness.position.x!==34||witness.position.z!==7||!spot?.available||spot.collection!=='wave11'||proof.code!=='collected'||proof.catch!==id)
   throw Error('Expected new available seabed bubble, not an old catch or seeded reward');
  if(s.inventory[id]!==0||s.seaDonations[id]||s.seaLog[id])throw Error('Fixture must start empty');
  localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
 },{key,id,time,low:process.env.SEA_LOW==='1'});
 async function enter(){
  await page.reload({waitUntil:'domcontentloaded'});await use(start);
  const pick=page.locator('[data-island-problem-entry]');
  await use(b('計算',pick));await use(b(/1(?:けた|ケタ)のたし算/,pick));await use(b(/この条件で開始/,pick));
  await use(b(/つづきから/));await field.waitFor();
 }
 async function openSeaGallery(){
  await use(page.locator('[data-island-facility-entry=facility-museum]'));await museum.waitFor();
  await use(b('海の幸展示室',museum));
  await museum.and(page.locator('[data-museum-room=sea]')).waitFor();
  const renderer=museum.locator('[data-museum-renderer=webgl]');await renderer.locator('canvas').waitFor();
  return renderer;
 }
 async function walkToTank(){
  for(const [arrow,want] of hall){
   await page.keyboard.press(arrow);
   await page.waitForFunction(w=>document.querySelector('[data-island-museum]')?.getAttribute('data-museum-position')?.split(',').map(Number).every((v,i)=>Math.abs(v-w[i])<.012),want);
  }
 }
 stage='shore and dive';await enter();await position('34,10');
 await use(b('海に入る'));await position('34,9');await b('もぐる').waitFor();
 for(const z of [8,7]){await page.keyboard.press('ArrowUp');await position('34,'+z);}
 await use(b('もぐる'));await b('海の幸をとる').waitFor();
 await page.waitForTimeout(650);await use(b('海の幸をとる'));
 await page.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).state.seaLog[id]===1,{key,id});
 const caught=await read();assert.equal(caught.inventory[id],1);assert.equal(caught.seaDays['34,7'],1);assert.equal(caught.energy,19);
 await use(b('岸に戻る'));await position('34,10');
 stage='walk and donation';
 for(const [arrow,tile] of land){await page.keyboard.press(arrow);await position(tile);}
 const renderer=await openSeaGallery();assert.equal(await museum.locator('[data-museum-exhibit]').count(),50);
 const exhibit=museum.locator('[data-museum-exhibit="'+id+'"]');assert.equal(await exhibit.getAttribute('data-museum-slot'),'1.7,3.21');
 await use(b('寄贈カウンター',museum));await use(museum.locator('[data-museum-donate="'+id+'"]'));
 await page.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).state.seaDonations[id]===true,{key,id});
 const donated=await read();assert.equal(donated.inventory[id],0);assert.equal(donated.energy,18);assert.equal(donated.coins,103);
 await use(b('展示室に戻る',museum));await exhibit.and(museum.locator('[data-placed=true]')).waitFor({state:'attached'});
 await renderer.and(museum.locator('[data-island-museum-models="1"]')).waitFor();await walkToTank();
 stage='new tank and original 3D';await use(museum.locator('[data-museum-watch-open]'));
 await renderer.and(museum.locator('[data-museum-focus=coast-shields-and-shells]')).waitFor();
 await frame();await civicScreenshot(context,page,out,'sea-wave11-horseshoe-crab-tank');
 await use(museum.locator('[data-museum-watch-exit]'));await renderer.and(museum.locator('[data-museum-focus=none]')).waitFor();
 const inspect=()=>use(b('展示を調べる',museum));
 const model=museum.locator('[data-museum-inspected="'+id+'"] [data-island-fossil-model="'+id+'"][data-island-fossil-renderer=ready]');
 await inspect();const canvas=model.locator('canvas');await canvas.waitFor();await frame();
 const digest=async()=>createHash('sha256').update(await canvas.screenshot()).digest('hex');
 const front=await digest();await use(museum.locator('[data-museum-angle=above]'));
 await model.and(museum.locator('[data-island-specimen-angle=above]')).waitFor();await frame();
 assert.notEqual(await digest(),front,'Changing viewing angle changes rendered pixels');
 await civicScreenshot(context,page,out,'sea-wave11-horseshoe-crab-observation');
 stage='reload';await use(b('展示室に戻る',museum));await use(b('島へ出る',page.locator('[data-island-interior=museum]')));
 await museum.waitFor({state:'detached'});await enter();await openSeaGallery();
 await exhibit.and(museum.locator('[data-placed=true]')).waitFor({state:'attached'});await walkToTank();await inspect();await model.locator('canvas').waitFor();
 const resumed=await read();for(const field of ['seaDays','seaLog','seaDonations','inventory','energy','coins'])assert.deepEqual(resumed[field],donated[field],field);
 assert.deepEqual(errors,[]);
 console.log('PASS Sea Wave11: new seabed bubble collected on a real dive, donated and viewed in its new 3D tank, changed angle pixels, reloaded and retained; '+out);
}catch(err){
 console.error('FAILED Sea Wave11 at '+stage,err.message);
 if(page&&context)await civicScreenshot(context,page,out,'failed-sea-wave11').catch(()=>{});
 throw err;
}finally{await context?.close();await browser?.close();await vite?.close();}
