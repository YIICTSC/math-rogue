import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-facility-construction-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-facility-construction',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.CONSTRUCTION_CASE&&process.env.CONSTRUCTION_CASE!==q.lang)continue;
  const context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:q.touch,locale:q.lang==='en'?'en-US':'ja-JP'});
  try{
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
   const act=l=>q.touch?l.tap():l.click(),hero='magic-minato',id='facility-park',field=page.locator('[data-island-phase=field]');
   await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   async function launcher(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));
   }
   async function resume(reload=false){await launcher(reload);await act(page.getByRole('button',{name:q.resume}));await field.waitFor();}
   async function open(){
    await act(page.getByRole('button',{name:/^(工作台を開く|Open workshop|こうさくだいを ひらく)$/}));
    await act(page.locator('[data-open-island-construction]'));await pane.waitFor();
   }
   if(q.lang==='ja'){
    await launcher();
    await act(page.getByRole('button',{name:'はじめから',exact:true}));
    await act(page.getByRole('button',{name:'島へ出発',exact:true}));await field.waitFor();
    const fresh=await save();assert.deepEqual(fresh.facilityConstruction,{version:1,revision:0,lots:{}});
   }
   const prep=async increased=>page.evaluate(async({key,time,hero,low,increased})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),a=await import('/src/mini-games/gakuro-island/islandFacilityConstructionActions.ts');
    const b=await import('/src/mini-games/gakuro-island/islandBridgeTopology.ts');
    const s=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time);
    const w=e.getIslandForState(s),hall=w.entities.find(e=>e.id==='hall'),reach=b.bridgeReachable(w,w.spawn);
    s.position=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>reach.has(p.x+','+p.z));
    s.gathered=Object.fromEntries(w.entities.filter(e=>e.item).slice(0,increased?3:2).map(e=>[e.id,1]));
    const lots=a.listConstructionParcels(s,'facility-park').filter(p=>a.prepareFacilityConstruction(s,a.constructionChoice(s,'facility-park',p.lot)).code==='built');
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {s,lots};
   },{key,time,hero,low:q.touch,increased});
   const pane=page.locator('[data-island-construction]'),status=v=>pane.locator('[data-construction-state='+v+']'),confirm=pane.locator('[data-construction-confirm]');
   if(q.lang==='ja'){
    await prep(false);await resume(true);await open();await status('locked').waitFor();
    assert.equal(await pane.locator('[data-construction-plot]').count(),0);
    assert.equal(await confirm.count(),0);
    await act(page.locator('.island-sheet > header > button'));
    await act(field.locator('.island-hud > button').first());await page.locator('[data-island-phase=title]').waitFor();
   }
   const {s,lots}=await prep(true);assert(lots.length>2);
   await resume(true);await open();await status('ready').waitFor();
   await pane.locator('[data-construction-facility]').selectOption('facility-cinema');await status('locked').waitFor();
   await pane.locator('[data-construction-facility]').selectOption(id);await status('ready').waitFor();
   const plot=pane.locator('[data-construction-plot]'),first=lots[1];
   if(q.touch)await plot.selectOption(String(first.lot));else await act(pane.locator('[data-construction-map-lot="'+first.lot+'"] rect'));
   await pane.locator('[data-construction-preview]').waitFor();
   assert.deepEqual((await save()).facilityConstruction,s.facilityConstruction);
   await act(pane.locator('[data-construction-cancel]'));assert.equal(await confirm.count(),0);
   await plot.selectOption(String(first.lot));await confirm.waitFor();
   const result=v=>pane.locator('[data-construction-result='+v+']');
   const shot=async name=>{if(q.lang==='ja'&&!process.env.CIVIC_FALLBACK)await civicScreenshot(context,page,output,name);};
   await shot('facility-construction-preview-ja');
   if(q.lang==='ja'){
    await page.evaluate(key=>{const set=Storage.prototype.setItem;window.restoreConstruction=()=>{Storage.prototype.setItem=set;};Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.facilityConstruction?.revision===1)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};},key);
    await act(confirm);await result('save-failed').waitFor();assert.deepEqual((await save()).facilityConstruction,s.facilityConstruction);
    await page.evaluate(()=>window.restoreConstruction());
   }
   if(q.touch)await act(confirm);else{await confirm.focus();await page.keyboard.press('Enter');}
   await result('built').waitFor();await status('built').waitFor();
   const saved=await save();
   assert.deepEqual(saved.facilityConstruction,{version:1,revision:1,lots:{[id]:first.lot}});
   for(const k of ['energy','coins','inventory','position'])assert.deepEqual(saved[k],s[k],k);
   await resume(true);await open();await status('built').waitFor();
   assert.deepEqual((await save()).facilityConstruction,saved.facilityConstruction);
   await act(pane.locator('[data-construction-back]'));
   await act(page.locator('.island-sheet > header > button'));
   if(process.env.CONSTRUCTION_WALK==='1'){
    await walkToIslandFacility(page,id);
    const enter=page.locator('[data-island-facility-entry='+id+']');await enter.waitFor();await shot('facility-construction-exterior-ja');await act(enter);
    const room=page.locator('[data-island-interior=park]');await room.waitFor();
    await act(room.locator(':scope > header > button'));await field.and(page.locator('[data-island-position="'+first.x+','+(first.z+1)+'"]')).waitFor();
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'live new save or resume, progress lock, choose and cancel plot, retry, saved position and resources, reload, doorway as configured');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
