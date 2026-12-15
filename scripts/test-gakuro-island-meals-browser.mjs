import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;

try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test',key='gakuro-island-save-v1';
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,locale:'ja-JP'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(34000);
 const time=new Date(2026,11,5,13).valueOf();
 await page.clock.setFixedTime(time);
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.evaluate(async({key,time})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const g=await import('/src/mini-games/gakuro-island/islandSeasonalPickups.ts');
  const s=e.createIsland({seed:'ribbon-river',name:'こもれび島',playerName:'旅人',mode:'real'},time);
  const world=e.getIslandForState(s),p=world.tiles.find(p=>e.canWalk(world,p)&&
   e.interact({...s,position:p}).code==='talk'&&!g.nearbyIslandSeasonalPickup({...s,position:p}));
  if(!p)throw Error('No safe conversation approach');
  s.position={x:p.x,z:p.z};s.inventory.eggplantTomatoBake=2;s.energy=8;
  localStorage.setItem(key,e.writeIslandSave(s));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
 },{key,time});
 await page.reload();
 const b=name=>page.getByRole('button',{name,exact:typeof name==='string'});
 const tap=loc=>loc.tap();
 await tap(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
 const picker=page.locator('[data-island-problem-entry]');
 await tap(picker.getByRole('button',{name:'計算',exact:true}));
 await tap(picker.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
 await tap(picker.getByRole('button',{name:/この条件で開始/}));await tap(b(/つづきから/));
 const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
 await page.keyboard.press('i');
 const inventory=page.getByRole('dialog',{name:'持ち物',exact:true});
 const select=inventory.locator('[data-island-meal-select=eggplantTomatoBake]'),confirm=inventory.locator('[data-island-meal-confirm]');
 await tap(select);await tap(inventory.locator('[data-island-meal-cancel]'));assert.equal((await save()).energy,8);
 await tap(select);
 await page.evaluate(key=>{
  const put=Storage.prototype.setItem;window.restoreMealQA=()=>{Storage.prototype.setItem=put;};
  Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.energy===10)throw new DOMException('QA','QuotaExceededError');return put.call(this,k,v);};
 },key);
 await tap(confirm);await inventory.locator('[data-island-meal-notice]').filter({hasText:'料理は使っていません'}).waitFor();
 assert.equal((await save()).inventory.eggplantTomatoBake,2);assert.equal((await save()).energy,8);
 await page.evaluate(()=>window.restoreMealQA());await tap(confirm);
 await inventory.locator('[data-island-meal-notice]').filter({hasText:'エネルギーが 2 増えました'}).waitFor();
 assert.equal((await save()).inventory.eggplantTomatoBake,1);assert.equal((await save()).energy,10);
 await page.screenshot({path:join(output,'meal-eaten.png')});
 await tap(inventory.getByRole('button',{name:'閉じる',exact:true}));await page.keyboard.press('e');
 const resident=page.locator('[data-island-resident]');await resident.waitFor();
 await tap(resident.locator('.island-resident-details:not([open]) > summary'));
 await tap(resident.locator('[data-resident-gift=eggplantTomatoBake]'));
 await resident.locator('[data-resident-gifted]').waitFor();
 const state=await save();
 assert.equal(state.inventory.eggplantTomatoBake,0);assert.equal(state.energy,9);assert.equal(state.coins,0);
 assert.equal(Object.values(state.friendships).filter(f=>f.lastGiftDay>0).length,1);
 await page.screenshot({path:join(output,'meal-gifted.png')});
 assert.deepEqual(errors,[]);
 console.log('PASS JA real launcher: meal cancel, failed save and retry, inventory energy, resident meal gift and saved once-per-day result.');
}finally{await browser?.close();await vite?.close();}
