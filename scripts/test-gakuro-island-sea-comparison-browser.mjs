import assert from 'node:assert/strict';
import {walkMuseumAisle} from './fixtures/island-museum-walk-browser.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-observation-'));
await mkdir(output,{recursive:true});
const fixture='/museum-sea-comparison',saveKey='gakuro-island-save-v1';
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-museum-sea-comparison',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
 await vite.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
 const ja={lang:'ja',math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,continued:/つづきから/,
  workshop:'工作台を開く',museum:'博物館に入る',sea:'海の幸展示室',inspect:'展示を調べる',leave:'島へ出る',observed:'観察済み',failed:/観察を保存できません/,choice:'tips',width:1200,height:760};
 const specs=[
  {...ja,donated:'none',width:1024},
  {...ja,donated:'clam'},
  {...ja,donated:'star'},
  {...ja,donated:'both',mode:'missing'},
  {lang:'en',math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,continued:/Continue/,
   workshop:'Open workshop',museum:'Enter museum',sea:'Sea life gallery',inspect:'Inspect exhibit',leave:'Leave museum',observed:'Observed',choice:'center',width:390,height:844,donated:'both',mode:'no-webgl'},
  {lang:'hi',math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,continued:/つづきから/,
   workshop:'こうさくだいを ひらく',museum:'はくぶつかんに はいる',sea:'うみの さち てんじしつ',inspect:'てんじを しらべる',leave:'しまへ でる',observed:'かんさつしたよ',choice:'gaps',width:844,height:390,donated:'both',mode:'low'},
 ];
 for(const spec of specs){
  const context=await browser.newContext({viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja',locale:spec.lang==='en'?'en-US':'ja-JP'});
  const errors=[], modelRequests=[];let page;
  try{
   if(spec.mode==='no-webgl')await context.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:get.call(this,type,...args);};
   });
   context.on('request',r=>{if(/\/museum\/sea-life\//.test(r.url()))modelRequests.push(r.url());});
   if(spec.mode==='missing')await context.route('**/museum/sea-life/*.glb',r=>r.fulfill({status:404,body:'QA missing'}));
   const press=(locator)=>spec.lang==='ja'?locator.click():locator.tap();
   const open=async()=>{
    await page?.close();page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(38000);
    await page.goto(url+'?lang='+spec.lang,{waitUntil:'commit'});await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').waitFor();
   };
   await open();
   await page.evaluate(async({donated,saveKey,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた'});
    const world=e.getIslandForState(state);
    state.position=e.islandFacilityDoor(world,'facility-museum');
    if(!state.position)throw Error('Could not find a walkable hall tile');
    state.seaDonations=donated==='both'?{manilaClam:true,seaStar:true}:donated==='star'?{seaStar:true}:donated==='clam'?{manilaClam:true}:{};state.inventory.seaStar=1;
    state.energy=13;state.coins=17;state.seaLog={seaStar:3};
    localStorage.setItem(saveKey,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
   },{donated:spec.donated,saveKey,low:spec.lang==='hi'});
   await open();
   const b=name=>page.getByRole('button',{name,exact:typeof name==='string'});
   const enter=async()=>{
    await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
    const p=page.locator('[data-island-problem-entry]');
    await p.getByRole('button',{name:spec.math,exact:true}).click();
    await p.getByRole('button',{name:spec.unit}).first().click();
    await p.getByRole('button',{name:spec.start}).click();
    await b(spec.continued).click();
   };
   const inspect=async()=>{
    await page.locator('[data-island-facility-entry=facility-museum]').click();
    const hall=page.locator('[data-island-museum]');await hall.waitFor();
    await hall.getByRole('button',{name:spec.sea,exact:true}).click();
    await hall.and(page.locator('[data-museum-room=sea]')).waitFor();
    assert.equal(await b(spec.inspect).count(),0,'walk beside the actual display first');
    assert.equal(await hall.getAttribute('data-museum-position'),'4.000,6.000');
    await walkMuseumAisle(page,hall,{room:'sea',stationId:'shore',exhibit:'seaStar',donated:spec.donated==='star'?['seaStar']:['manilaClam','seaStar']});
    if(spec.donated==='none'){assert.equal(await b(spec.inspect).count(),0);return;}
    await press(b(spec.inspect));
   };
   const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
   await enter();await inspect();
   const comparison=page.locator('[data-museum-sea-comparison]');
   const card=page.locator('[data-museum-observation]');
   if(spec.donated!=='both'){
    assert.equal(await comparison.count(),0);
    assert.equal(await card.count(),spec.donated==='star'?1:0);
   }else{
    if(spec.mode==='no-webgl')await page.locator('[data-museum-renderer="2d"]').waitFor();
    if(spec.mode==='missing')await page.waitForFunction(()=>document.querySelector('[data-island-museum-models]')?.getAttribute('data-island-museum-models')==='2');
    await comparison.waitFor();
    const summary=comparison.locator('summary');
    const snapshot=(await save()).state;
    const pathCount=modelRequests.length;
    await press(summary);
    assert.equal(await comparison.getAttribute('open'),'');
    assert.equal(await comparison.locator('li svg[aria-hidden=true]').count(),2);
    assert.equal(await comparison.locator('li p:visible').count(),2);
    if(process.env.QA_OUTPUT){await summary.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'museum-sea-comparison-'+spec.lang+'.png')});}
    if(spec.lang==='ja')await page.keyboard.press('Escape');
    else await press(comparison.getByRole('button'));
    assert.equal(await comparison.getAttribute('open'),null);
    assert.equal(await summary.evaluate(node=>node===document.activeElement),true);
    assert.equal(await page.locator('[data-island-museum]').count(),1);
    assert.equal(modelRequests.length,pathCount);
    if(spec.mode==='low'||spec.mode==='no-webgl')assert.equal(pathCount,0);
    const after=(await save()).state;
    for(const field of ['position','coins','energy','inventory','seaDonations','museumSeaStarObservation'])assert.deepEqual(after[field],snapshot[field],field);
    // First inspection starts at the original first donated specimen (clam).
    await page.locator('[data-museum-inspected=manilaClam]').waitFor();
    await press(page.getByRole('button',{name:{ja:'ヒトデ',en:'Sea star',hi:'ヒトデ'}[spec.lang],exact:true}));
    await card.waitFor();
    assert.equal(await card.getAttribute('data-museum-observation'),'blank');
    await comparison.waitFor();
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',spec.lang,spec.donated,spec.mode??'normal','real museum shoreline comparison');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
