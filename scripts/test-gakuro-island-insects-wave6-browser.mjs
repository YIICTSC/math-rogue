import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-insect-wave6-'));
await mkdir(output,{recursive:true});
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-insects-wave6',configureServer(s){
  s.middlewares.use('/insect-test',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/insect-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const page=await browser.newPage({locale:'ja-JP',timezoneId:'Asia/Tokyo',viewport:{width:1200,height:760}});
 const id='islandAnt',key='gakuro-island-save-v1',errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/insect-test';
 const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first();
 const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
 await page.goto(url,{waitUntil:'commit',timeout:120000});
 await page.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor({timeout:120000});
 const time=await page.evaluate(async({id,key})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),i=await import('/src/mini-games/gakuro-island/insects.ts');
  const start=new Date(2026,3,19,9,30).valueOf();
  const s=e.createIsland({mode:'real',seed:'ribbon-river',name:'むしの島',playerName:'旅人',avatar:'magic-minato'},start);
  const world=e.getIslandForState(s),door=e.islandFacilityDoor(world,'facility-museum'),seen=new Set();
  const spots=world.tiles.filter(p=>e.canWalk(world,p)).sort((a,b)=>Math.abs(a.x-door.x)+Math.abs(a.z-door.z)-Math.abs(b.x-door.x)-Math.abs(b.z-door.z));
  for(const position of spots){
   if(seen.has(position.x+','+position.z))continue;
   seen.add(position.x+','+position.z);
   for(let d=0;d<28;d++){
    const time=start+d*86400000,ready={...s,position:{x:position.x,z:position.z},clockMinutes:Math.floor(time/60000),inventory:{...s.inventory,net:1}};
    if(i.nearbyInsect(ready)?.insect!==id)continue;
    localStorage.setItem(key,e.writeIslandSave(ready));
    return time;
   }
  }
  throw Error('No playable spring ant habitat');
 },{id,key});
 await page.clock.setFixedTime(time);
 async function resume(){
  await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
  const picker=page.locator('[data-island-problem-entry]');
  await b('計算',picker).click();await b(/1(?:けた|ケタ)のたし算/,picker).click();await b(/この条件で開始/,picker).click();
  await b(/つづきから/).click();await page.locator('[data-island-phase=field]').waitFor();
 }
 await resume();
 await b('虫をとる').click();
 assert.equal((await save()).inventory[id],1);assert.equal((await save()).insectLog[id],1);
 const hall=page.locator('[data-island-museum]'),entry=page.locator('[data-island-facility-entry=facility-museum]');
 await walkToIslandFacility(page,'facility-museum');
 if(await entry.isVisible())await entry.click();
 await hall.waitFor();
 await b('昆虫展示室',hall).click();
 await b('寄贈カウンター',hall).click();await hall.locator('[data-museum-donate='+id+']').click();
 await b('展示室に戻る',hall).click();
 await hall.locator('[data-museum-exhibit='+id+'][data-placed=true]').waitFor({state:'attached'});
 const donated=await save();assert.equal(donated.insectDonations[id],true);assert.equal(donated.inventory[id],0);
 const inspect=b('展示を調べる',hall);
 // Walk from the gallery door to the rock station using small real key presses.
 for(let n=0;n<55&&!await inspect.isVisible();n++){
  const [x,z]=(await hall.getAttribute('data-museum-position')).split(',').map(Number);
  const k=x>1.85?'KeyA':z>5.13?'KeyW':null;if(!k)break;
  await page.keyboard.down(k);await page.waitForTimeout(90);await page.keyboard.up(k);await page.waitForTimeout(36);
 }
 await inspect.click({timeout:10000});
 await hall.locator('[data-museum-inspected='+id+']').waitFor();
 const model=hall.locator('[data-island-fossil-model='+id+'][data-island-fossil-renderer=ready]');
 await model.locator('canvas').waitFor({timeout:15000});
 await page.screenshot({path:join(output,'island-insect-wave6-ant.png')});
 await page.reload({waitUntil:'commit',timeout:120000});await resume();
 assert.equal((await save()).insectDonations[id],true);assert.equal((await save()).insectLog[id],1);
 assert.deepEqual(errors,[]);
 console.log('PASS actual game catch → walk to museum → donate → real 3D exhibit → reload: '+output);
}finally{await browser?.close();await vite?.close();}
