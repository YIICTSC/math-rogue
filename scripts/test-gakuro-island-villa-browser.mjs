import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-villa-'));
await mkdir(output,{recursive:true});
const fixture='/island-villa',saveKey='gakuro-island-save-v1';
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-villa',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
 await vite.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
 const all=[
  {lang:'ja',math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,continued:/つづきから/,
   title:'別荘づくり',later:'あとで',completion:'こむぎの別荘が完成しました。',width:1200,height:760},
  {lang:'en',math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,continued:/Continue/,
   title:'Villa design',later:'Later',completion:'Komugi’s villa is finished.',width:390,height:844},
  {lang:'hi',math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,continued:/つづきから/,
   title:'べっそうづくり',later:'あとで',completion:'こむぎの べっそうが できたよ。',width:844,height:390},
 ];
 const noWebGL=process.env.VILLA_NO_WEBGL==='1';
 const missingShelf=process.env.VILLA_BOOKSHELF_404==='1';
 const shelfPath=/\/models\/gakuro-island\/housing\/island-home-komugi-bookshelf\.glb(?:\?.*)?$/;
 for(const spec of process.env.VILLA_QUICK==='1'||noWebGL||missingShelf?all.slice(0,1):all){
  const context=await browser.newContext({viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja',locale:spec.lang==='en'?'en-US':'ja-JP',timezoneId:'Asia/Tokyo'});
  const errors=[];let page,shelfRequests=0;
  await context.route(shelfPath,async route=>{shelfRequests++;if(missingShelf)await route.fulfill({status:404,body:'missing bookshelf'});else await route.continue();});
  try{
   if(noWebGL)await context.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:original.call(this,type,...args);};
   });
   const open=async()=>{
    await page?.close();page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(33000);
    await page.clock.setFixedTime(new Date('2026-07-01T11:00:00+09:00'));
    await page.goto(url+'?lang='+spec.lang,{waitUntil:'commit'});await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').waitFor();
   };
   await open();
   const key=await page.evaluate(async({saveKey,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const v=await import('/src/mini-games/gakuro-island/islandVillaStorage.ts');
    const s=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた'});
    const world=e.getIsland(s.seed),residents=e.getResidents(s),k=residents.find(p=>p.id==='komugi');
    const dist=p=>Math.abs(p.x-k.x)+Math.abs(p.z-k.z);
    s.position=world.tiles.find(p=>dist(p)<=1&&e.canWalk(world,p)&&residents.every(r=>r.id==='komugi'||dist(p)<Math.abs(p.x-r.x)+Math.abs(p.z-r.z)));
    if(!s.position)throw Error('Could not approach Komugi');
    s.energy=13;s.coins=17;s.inventory.bench=2;s.inventory.lantern=2;
    localStorage.setItem(saveKey,e.writeIslandSave(s));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return v.islandVillaKey(s);
   },{saveKey,low:spec.lang==='hi'});
   const hit=loc=>spec.lang==='ja'?loc.click():loc.tap();
   await open();
   const enter=async()=>{
    await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
    const p=page.locator('[data-island-problem-entry]');
    await p.getByRole('button',{name:spec.math,exact:true}).click();await p.getByRole('button',{name:spec.unit}).first().click();
    await p.getByRole('button',{name:spec.start}).click();await page.getByRole('button',{name:spec.continued}).click();
   };
   const openVilla=async()=>{
    await hit(page.locator('[data-island-talk=komugi]'));await hit(page.locator('.island-resident-details:not([open]) > summary'));await hit(page.locator('[data-open-island-villa]'));
    await page.getByRole('dialog',{name:spec.title}).waitFor();
   };
   const node=selector=>page.locator('[data-island-villa]').locator(selector);
   const openRoom=()=>hit(node('[data-villa-open]'));
   const tile=(x,z)=>node('[data-villa-tile="'+x+','+z+'"]');
   const place=kind=>hit(node('[data-villa-place="'+kind+'"]'));
   const vRead=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
   const island=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,saveKey);
   await enter();await openVilla();
   await hit(node('button').filter({hasText:new RegExp('^'+spec.later+'$')}));
   assert.equal(await vRead(),null);
   await hit(page.locator('.island-resident-details:not([open]) > summary'));await hit(page.locator('[data-open-island-villa]'));await openRoom();
   await node('[data-villa-tile="1,1"]').waitFor();
   if(noWebGL||spec.lang==='hi'){
    await node('[data-island-home-renderer=grid]').waitFor({state:'attached'});
    assert.equal(await node('canvas').count(),0);
   }else await node('[data-island-home-renderer=webgl] canvas').waitFor();
   const before=await island();
   assert.equal(await node('[data-villa-finish]').isDisabled(),true);
   assert.equal(await node('[data-villa-bookshelf]').count(),0);
   assert.equal(shelfRequests,0,'no GLB GET during design');
   if(spec.lang==='ja'){
    await tile(1,1).focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowLeft');
    assert.equal(await tile(1,1).getAttribute('aria-pressed'),'true');
    await page.evaluate(key=>{
     const old=Storage.prototype.setItem;window.undoVillaSaveFailure=()=>{Storage.prototype.setItem=old;};
     Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('quota','QuotaExceededError');return old.call(this,k,v);};
    },key);
    await place('bench');await node('[role=status]').getByText(/保存できなかった/).waitFor();
    assert.equal((await vRead()).pieces.length,0);
    await page.evaluate(()=>window.undoVillaSaveFailure());
   }
   await hit(tile(1,4));await place('bench');assert.equal((await vRead()).pieces.length,0,'door cannot be covered by second bench cell');
   await hit(tile(1,1));await place('bench');
   assert.equal(await tile(2,1).getAttribute('data-villa-piece'),'bench');
   await hit(tile(1,1));await hit(node('[data-villa-rotate]'));
   assert.equal(await tile(1,2).getAttribute('data-villa-piece'),'bench');
   await hit(node('[data-villa-move]'));await hit(tile(0,1));
   assert.equal(await tile(0,2).getAttribute('data-villa-piece'),'bench');
   await hit(tile(3,2));assert.equal(await node('[data-villa-place=bench]').isDisabled(),true);await place('lantern');
   await hit(node('[data-villa-finish]'));await node('[role=status]').getByText(spec.completion,{exact:true}).waitFor();
   assert.equal((await vRead()).phase,'finished');
   const shelfFallback=missingShelf||noWebGL||spec.lang==='hi';
   const shelf=node('[data-villa-bookshelf='+ (shelfFallback?'grid':'webgl') +']');
   await shelf.waitFor({state:'visible'});
   assert.equal(shelfRequests,noWebGL||spec.lang==='hi'?0:1);
   if(shelfFallback)await shelf.locator('svg').first().waitFor({state:'visible'});
   else await shelf.locator('canvas').waitFor({state:'visible'});
   const beforeInspect=await vRead(), islandBeforeInspect=await island();
   const inspect=shelf.locator('[data-villa-bookshelf-inspect]');
   if(spec.lang==='ja'){
    await inspect.focus();await page.keyboard.press('Enter');
   }else await hit(inspect);
   assert.equal(await inspect.getAttribute('aria-expanded'),'true');
   await shelf.locator('[data-villa-reading]').getByText(spec.lang==='en'?/Small Tales of the Island/:spec.lang==='hi'?/しまの ちいさな ものがたり/:/島の小さなものがたり/).waitFor({state:'visible'});
   assert.deepEqual(await vRead(),beforeInspect);
   assert.deepEqual(await island(),islandBeforeInspect);
   if(process.env.QA_OUTPUT){
    const suffix=missingShelf?'ja-404':noWebGL?'ja-no-webgl':spec.lang;
    await shelf.screenshot({path:join(output,'bookshelf-card-'+suffix+'.png')});
    await page.getByRole('dialog',{name:spec.title}).screenshot({path:join(output,'bookshelf-room-'+suffix+'.png')});
   }
   await hit(inspect);
   assert.equal(await inspect.getAttribute('aria-expanded'),'false');
   assert.equal(await shelf.locator('[data-villa-reading]').count(),0);
   console.log('PASS bookshelf',spec.lang,spec.width,spec.height,shelfFallback?'2D fallback':'WebGL',shelfRequests,'GLB GET; inspection did not write either save');
   if(process.env.QA_OUTPUT)await page.screenshot({path:join(output,'villa-completed-'+spec.lang+'.png')});
   if(process.env.VILLA_QUICK==='1'){console.log('PASS quick actual entry and finished room');continue;}
   await hit(node('[data-villa-leave]'));await openRoom();
   assert.equal(await node('[data-villa-remodel]').count(),1);
   await open();await enter();await openVilla();await openRoom();
   assert.equal((await vRead()).phase,'finished');
   await hit(node('[data-villa-remodel]'));assert.equal(await node('[data-villa-bookshelf]').count(),0);await hit(tile(0,2));await hit(node('[data-villa-remove]'));
   assert.equal((await vRead()).pieces.some(p=>p.item==='bench'),false);
   await hit(tile(1,2));await place('bench');await hit(node('[data-villa-finish]'));
   assert.equal((await vRead()).phase,'finished');
   const after=await island();
   for(const name of ['inventory','energy','coins','homeFurnishings'])assert.deepEqual(after[name],before[name]);
   assert.deepEqual(errors,[]);
   console.log('PASS',spec.lang,spec.width,spec.height,'actual Komugi entry, loans, rotation and move, finish, revisit, reload, remodel; island balance unchanged');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
