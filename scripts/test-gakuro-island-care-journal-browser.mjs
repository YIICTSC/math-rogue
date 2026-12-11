import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-care-journal-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-care-journal',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.CARE_CASE&&process.env.CARE_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   if(q.touch)await context.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a);};});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(25000);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time,touch})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const p=await import('/src/mini-games/gakuro-island/islandPondTopology.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた'},time);
    const w=e.getIslandForState(s),hall=w.entities.find(v=>v.id==='hall');
    const entry=w.tiles.find(v=>v.x===hall.x&&v.z===hall.z+1&&e.canWalk(w,v))??w.tiles.find(v=>Math.abs(v.x-hall.x)+Math.abs(v.z-hall.z)===1&&e.canWalk(w,v));
    s.position={x:entry.x,z:entry.z};
    const t=w.tiles.find(t=>t.terrain==='grass'&&p.normalizeIslandPonds(s,[{x:t.x,z:t.z}]).length);
    s.customPonds=[{x:t.x,z:t.z}];
    s.fishLog={aji:1};s.friendships={komugi:{points:3,lastTalkDay:1,lastGiftDay:1}};
    s.fossilDonations={'fossil-ammonite':true};
    s.lunchReceipt={version:1,day:1,menu:4};s.parkLedger={version:1,day:1,picked:['paper','can','bottle'],sorted:['paper','can','bottle'],finishedDays:1};
    s.campusLedger={version:1,stamps:['landmarks']};s.farmWatered={[e.islandFarmSoil(w)[0].id]:1};s.homeFurnishings=[{item:'lantern',x:1,z:1,rotation:0},{item:'studyDesk',x:4,z:1,rotation:0}];
    s.coins=17;s.energy=9;
    const raw=e.writeIslandSave(s);if(!e.readIslandSave(raw))throw Error('invalid fixture');
    localStorage.setItem(key,raw);
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',touch?'low':'normal');
    return {position:s.position,inventory:s.inventory,coins:s.coins,energy:s.energy};
   },{key,time,touch:q.touch});
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const act=loc=>q.touch?loc.tap():loc.click();
   async function enter(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const pick=page.locator('[data-island-problem-entry]');
    await act(pick.getByRole('button',{name:q.math,exact:true}));await act(pick.getByRole('button',{name:q.unit}).first());
    await act(pick.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));
   }
   const notebook=page.getByRole('button',{name:q.lang==='en'?'Island notebook':'アイランドノート',exact:true});
   const records=q.lang==='en'?'Island records':q.lang==='hi'?'しまの きろく':'島の記録';
   const journal=page.locator('[data-island-care-journal]');
   const dialog=page.getByRole('dialog',{name:records,exact:true});
   const roof=page.locator(q.touch?'canvas[data-island-design-flag-2d=posted]':'[data-island-design-flag3d=posted]');
   const banner=page.locator('[data-island-care-banner=star]');
   async function open(){
    await act(notebook);await act(page.getByRole('button',{name:records,exact:true}));
    await act(journal.locator('summary'));
   }
   async function close(){await act(dialog.locator(':scope > header > button'));}
   await enter();await open();
   assert.equal(await journal.locator('[data-care-area]').count(),11);
   assert.equal(await journal.locator('[data-care-flag=star]').isDisabled(),true);
   await act(journal.locator('[data-care-examples]'));assert(await journal.locator('[data-care-area]').first().locator('small').count()>1);
   await act(journal.locator('[data-care-examples]'));
   if(q.lang==='ja'){
    await page.evaluate(k=>{const set=Storage.prototype.setItem;window.restoreCareQA=()=>{Storage.prototype.setItem=set;};Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.islandCare)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};},key);
    await act(journal.locator('[data-care-record]'));await journal.locator('[data-care-result=save-failed]').waitFor();
    assert.equal((await save()).islandCare,undefined);await page.evaluate(()=>window.restoreCareQA());
   }
   await act(journal.locator('[data-care-record]'));await journal.locator('[data-care-result=recorded]').waitFor();
   assert.equal(await journal.locator('[data-care-known=true]').count(),9);
   await act(journal.locator('[data-care-flag=star]'));await journal.locator('[data-care-result=displayed]').waitFor();
   assert.equal((await save()).islandCare.display,'star');
   if(q.lang==='ja'&&process.env.CARE_CAPTURE==='1'){
    await journal.locator('[data-care-flag=star]').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'care-journal-ja.png'),timeout:9000,animations:'disabled'}).catch(e=>console.error('screenshot:',e.message));
   }
   await close();await banner.waitFor();await roof.waitFor();
   if(q.lang==='ja'&&process.env.CARE_CAPTURE==='1')await page.screenshot({path:join(output,'care-hall-flag-ja.png'),timeout:9000,animations:'disabled'}).catch(e=>console.error('screenshot:',e.message));
   await enter(true);await banner.waitFor();await roof.waitFor();
   await open();assert.equal(await journal.locator('[data-care-known=true]').count(),9);
   await act(journal.locator('[data-care-hide]'));await journal.locator('[data-care-result=hidden]').waitFor();
   await close();await roof.waitFor({state:'detached'});await banner.waitFor({state:'detached'});
   const s=await save();for(const k of Object.keys(baseline))assert.deepEqual(s[k],baseline[k]);
   assert.equal(s.islandCare.seen.length,9);assert.equal(s.islandCare.display,undefined);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'entry, record nine, set roof flag, reload, remove without losing record or spending resources',q.touch?'fallback canvas':'WebGL');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
