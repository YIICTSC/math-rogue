import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';

const final=process.env.ISLAND_INSECT_WAVE==='18';
const latest=final||['14','15','16'].includes(process.env.ISLAND_INSECT_WAVE??'');
const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-insect-wave11-'));
await mkdir(output,{recursive:true});
const vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-insects-wave11',configureServer(s){
  s.middlewares.use('/insect-test',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/insect-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const page=await browser.newPage({locale:'ja-JP',timezoneId:'Asia/Tokyo',viewport:{width:1200,height:760},reducedMotion:'no-preference'});
 const id=final?'islandGiantWaterBug':latest?'islandWaterStrider':'islandTailedBlue',key='gakuro-island-save-v1',errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/insect-test';
 const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first();
 const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
 await page.goto(url,{waitUntil:'commit',timeout:120000});
 await page.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor({timeout:120000});
 const time=await page.evaluate(async({id,key,latest,final})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),i=await import('/src/mini-games/gakuro-island/insects.ts');
  const start=(final?new Date(2026,6,5,18,30):latest?new Date(2026,6,5,10,30):new Date(2026,3,5,12,30)).valueOf();
  const s=e.createIsland({mode:'real',seed:'ribbon-river',name:'むしの島',playerName:'旅人',avatar:'magic-minato'},start);
  const world=e.getIslandForState(s),door=e.islandFacilityDoor(world,'facility-museum'),seen=new Set();
  const spots=world.tiles.filter(p=>e.canWalk(world,p)).sort((a,b)=>Math.abs(a.x-door.x)+Math.abs(a.z-door.z)-Math.abs(b.x-door.x)-Math.abs(b.z-door.z));
  for(const position of spots){
   if(seen.has(position.x+','+position.z))continue;
   seen.add(position.x+','+position.z);
   for(let d=0;d<44;d++){
    const time=start+d*86400000,ready={...s,position:{x:position.x,z:position.z},clockMinutes:Math.floor(time/60000),inventory:{...s.inventory,net:1}};
    if(i.nearbyInsect(ready)?.insect!==id)continue;
    localStorage.setItem(key,e.writeIslandSave(ready));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return time;
   }
  }
  throw Error('No playable habitat for '+id);
 },{id,key,latest,final});
 await page.clock.setFixedTime(time);
 async function resume(){
  await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
  const picker=page.locator('[data-island-problem-entry]');
  await b('計算',picker).click();await b(/1(?:けた|ケタ)のたし算/,picker).click();await b(/この条件で開始/,picker).click();
  await b(/つづきから/).click();await page.locator('[data-island-phase=field]').waitFor();
 }
 await resume();
 await page.keyboard.press('KeyI');
 await b('虫図鑑').click();
 const hint=page.locator('[data-island-insect-hint='+id+']');
 assert.equal(await hint.textContent(),final?'夏の17〜22時・くもりか雨':latest?'夏の8〜12時・晴れ':'春の10〜15時・晴れ');
 const {total,hints}=await page.evaluate(async()=>{const c=await import('/src/mini-games/gakuro-island/insectCatalog.ts');return {total:c.INSECT_IDS.length,hints:c.INSECT_IDS.filter(id=>document.querySelector('[data-island-insect-hint='+id+']')).length};});
 assert(final?total===100:total>=72||!latest);
 assert(hints>=(latest?48:40));
 assert.equal(await page.locator('[data-island-bug-found]').count(),total);
 assert.match(await hint.locator('xpath=ancestor::li[1]').innerText(),latest?/岩のそば/:/花のそば/);
 await hint.scrollIntoViewIfNeeded();
 await page.screenshot({path:join(output,'island-insect-'+id+'-guide-hint.png')});
 await page.keyboard.press('Escape');
 await hint.waitFor({state:'detached'});
 await b('虫をとる').click();
 assert.equal((await save()).inventory[id],1);assert.equal((await save()).insectLog[id],1);
 const hall=page.locator('[data-island-museum]'),entry=page.locator('[data-island-facility-entry=facility-museum]');
 await walkToIslandFacility(page,'facility-museum');
 if(await entry.isVisible())await entry.click();
 await hall.waitFor();
 await b('昆虫展示室',hall).click({noWaitAfter:true});
 await hall.and(page.locator('[data-museum-room=insect]')).waitFor();
 await b('寄贈カウンター',hall).click();await hall.locator('[data-museum-donate='+id+']').click();
 await b('展示室に戻る',hall).click();
 await hall.locator('[data-museum-exhibit='+id+'][data-placed=true]').waitFor({state:'attached'});
 const donated=await save();assert.equal(donated.insectDonations[id],true);assert.equal(donated.inventory[id],0);
 const inspect=b('展示を調べる',hall);
 // Walk north via the side aisle; do not go through the middle display cases.
 for(let n=0;n<55&&!await inspect.isVisible();n++){
  const [x,z]=(await hall.getAttribute('data-museum-position')).split(',').map(Number);
  const k=final?(z>5.04?'KeyW':null):latest?(z>5.7?'KeyW':x>3.55?'KeyA':null):(x<5.2?'KeyD':z>2.50?'KeyW':null);if(!k)break;
  await page.keyboard.down(k);await page.waitForTimeout(90);await page.keyboard.up(k);await page.waitForTimeout(36);
 }
 const render=hall.locator('[data-museum-renderer=webgl][data-museum-habitat-motion]');
 await render.locator('canvas').waitFor();
 if(!latest){
 await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-museum-habitat-motion]')?.dataset.museumHabitatMotion??'{}').flutter===1);
 await b('近くで観察',hall).click({timeout:12000,noWaitAfter:true});
 await render.and(hall.locator('[data-museum-focus=flowers-wave11][data-museum-motion-state=active]')).waitFor();
 await page.screenshot({path:join(output,'island-insect-wave11-flying-gallery.png')});
 await page.emulateMedia({reducedMotion:'reduce'});
 await render.and(hall.locator('[data-museum-motion-state=reduced]')).waitFor();
 await b('視点を戻す',hall).click({noWaitAfter:true});
 }
 await inspect.click({timeout:10000});
 await hall.locator('[data-museum-inspected='+id+']').waitFor();
 const model=hall.locator('[data-island-fossil-model='+id+'][data-island-fossil-renderer=ready]');
 await model.locator('canvas').waitFor({timeout:15000});
 await page.screenshot({path:join(output,'island-insect-'+id+'-model.png')});
 await page.reload({waitUntil:'commit',timeout:120000});await resume();
 assert.equal((await save()).insectDonations[id],true);assert.equal((await save()).insectLog[id],1);
 assert.deepEqual(errors,[]);
 console.log('PASS actual game catch → walk to museum → donate → real 3D exhibit → reload: '+output);
}finally{await browser?.close();await vite?.close();}
