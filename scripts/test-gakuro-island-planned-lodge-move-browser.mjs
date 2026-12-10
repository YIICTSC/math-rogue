import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-lodge-plan-'));
await mkdir(output,{recursive:true});
const time=Date.parse('2026-12-05T11:00:00+09:00'),key='gakuro-island-save-v1';
const cases=[
 {lang:'ja',seed:'ribbon-river',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,map:'島の地図'},
 // A distinct generated layout with two safe sites; sunrise-mile has no legal move.
 {lang:'en',seed:'move-island-0',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,map:'Island map'},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'lodge-plan-test',configureServer(s){
   s.middlewares.use('/island-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const q of cases){
  if(process.env.LODGE_PLAN_CASE&&q.lang!==process.env.LODGE_PLAN_CASE)continue;
  const context=await browser.newContext({locale:q.lang==='ja'?'ja-JP':'en-US',hasTouch:q.lang!=='ja',viewport:{width:q.width,height:q.height}});
  try{
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(35000);
   await routeCivicHero(page,'magic-minato');await page.clock.setFixedTime(time);
   const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test?lang='+q.lang;
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const setup=await page.evaluate(async({key,time,seed})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),t=await import('/src/mini-games/gakuro-island/terrainPlanActions.ts');
    const {planIslandLodgePlacement}=await import('/src/mini-games/gakuro-island/islandLodgePlacement.ts');
    const {surveyIslandLodgeMoves}=await import('/src/mini-games/gakuro-island/islandLodgeMoveActions.ts');
    const base=e.createIsland({mode:'real',seed,name:'島',playerName:'旅人',avatar:'magic-minato'},time);
    const world=e.getIslandForState(base),hall=world.entities.find(p=>p.id==='hall');
    const q=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
    const s={...base,position:{x:q.x,z:q.z},coins:93,energy:19,inventory:{...base.inventory,wood:3}};
    const draft=planIslandLodgePlacement(s);
    if(draft.code!=='placeable')throw Error(seed+': no valid opening lodge ('+draft.code+')');
    const before={...s,lodgeConstruction:{version:1,origin:draft.plan.origin},lodgeBookmark:draft.plan.origin,
     lodgeStay:{day:1,theme:'lamplight'},lodgeStayHistory:[{day:1,theme:'lamplight'}]};
    const h=t.createTerrainPlanHistory(),survey=surveyIslandLodgeMoves(before),site=survey?.choices[0];
    if(!site)throw Error(seed+': no legal lodge relocation');
    const op={kind:'lodge-move',from:survey.before.origin,point:site.origin};
    const grid=[-1,0,1].flatMap(x=>[-1,0,1].map(z=>({x:q.x+x,z:q.z+z})));
    const path=grid.map(point=>({kind:'path',point,style:'dirt'})).find(p=>t.stageTerrainPlan(before,h,[p,op]).code==='ready');
    if(!path)throw Error(seed+': no legal combined lodge move and path');
    const expected=t.stageTerrainPlan(before,h,[path,op]).state;
    localStorage.setItem(key,e.writeIslandSave(before));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {before,expected,path:path.point,tile:(path.point.x-q.x)+','+(path.point.z-q.z),to:site.origin.x+','+site.origin.z};
   },{key,time,seed:q.seed});
   const act=loc=>q.lang==='ja'?loc.click():loc.tap(),pane=page.locator('[data-island-terrain-plan]');
   const apply=pane.locator('[data-terrain-apply]'),undo=pane.locator('[data-terrain-undo]'),redo=pane.locator('[data-terrain-redo]');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const verify=async(expected)=>{
    const found=await save();
    for(const k of ['lodgeConstruction','lodgeStay','lodgeStayHistory','lodgeBookmark','customPaths','position','energy','coins','inventory'])assert.deepEqual(found[k],expected[k],k);
   };
   async function enter(reload=false){
    if(reload)await page.reload({waitUntil:'commit'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());await act(picker.getByRole('button',{name:q.start}));
    await act(page.getByRole('button',{name:q.resume}));
    await act(page.getByRole('button',{name:q.map,exact:true}));await act(page.locator('[data-open-island-terrain-plan]'));await pane.waitFor();
   }
   await enter();await act(pane.locator('[data-terrain-tool=pave]'));await act(pane.locator('[data-terrain-cell="'+setup.tile+'"]'));
   await act(pane.locator('[data-terrain-lodge-move] summary'));
   await pane.locator('[data-terrain-lodge-destination]').selectOption(setup.to);
   await pane.locator('[data-terrain-state=ready]').waitFor();await verify(setup.before);
   await pane.locator('[data-terrain-lodge-summary]').scrollIntoViewIfNeeded();
   await civicScreenshot(context,page,output,'island-lodge-plan-'+q.lang);
   if(q.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreLodgeTest=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&Object.keys(JSON.parse(v).state.customPaths??{}).length)throw new DOMException('fixture failure','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(apply);await pane.getByText('保存できませんでした。工事も材料も変わっていません。').waitFor();await verify(setup.before);
    await page.evaluate(()=>window.restoreLodgeTest());
   }
   await act(apply);await verify(setup.expected);await act(undo);await verify(setup.before);await act(redo);await verify(setup.expected);
   await enter(true);assert(await undo.isDisabled());await verify(setup.expected);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,'real map, combined lodge and path, rollback on save failure (JA), undo/redo and reopen');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
