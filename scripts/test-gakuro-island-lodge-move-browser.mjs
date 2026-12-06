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
 const langs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',fail:'料理もコインも変えていません'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',fail:'Meals and coins are unchanged'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',fail:'りょうりも コインも そのままです'},
 ];
 for(const spec of langs){
  if(process.env.LODGE_MOVE_CASE&&spec.lang!==process.env.LODGE_MOVE_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(async({key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),place=await import('/src/mini-games/gakuro-island/islandLodgePlacement.ts'),move=await import('/src/mini-games/gakuro-island/islandLodgeMoveActions.ts');
    for(const seed of ['ribbon-river','sunrise-mile','clover-shores',...Array.from({length:12},(_,i)=>'move-island-'+i)]){
     const s=e.createIsland({seed,name:'こはく島',playerName:'旅人',mode:'real'},time),world=e.getIslandForState(s),h=world.entities.find(p=>p.id==='hall');
     const at=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1);
     s.position={x:at.x,z:at.z};s.energy=17;s.coins=40;s.inventory.wood=3;
     const p=place.planIslandLodgePlacement(s);if(p.code!=='placeable')continue;
     s.lodgeConstruction={version:1,origin:p.plan.origin};s.lodgeBookmark=p.plan.origin;s.lodgeStay={day:1,theme:'lamplight'};
     const survey=move.surveyIslandLodgeMoves(s);if(!survey?.choices.length)continue;
     localStorage.setItem(key,e.writeIslandSave(s));
     localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
     return {before:survey.before,after:survey.choices[0],start:s.position};
    }
    throw Error('No fixture island with an alternate lot');
   },{key,time});
   const move=page.locator('[data-island-lodge-move]'),confirm=move.locator('[data-lodge-move-confirm]');
   const openHall=async()=>{await act(page.getByRole('button',{name:spec.work,exact:true}));await act(page.locator('[data-island-open-lodge-move]'));};
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));

   };
   const same=(a,b)=>assert.deepEqual(a,b);
   const status=value=>move.locator('[data-lodge-move-status="'+value+'"]').waitFor();
   await open();await openHall();
   assert.equal(await move.locator('[data-island-lodge-move-old-cell]').count(),6);
   assert.equal(await move.locator('[data-island-lodge-site-cell]').count(),6);
   const anc=await payload();
   await act(move.locator('[data-lodge-move-review]'));await act(move.locator('[data-lodge-move-cancel]'));
   same((await payload()).lodgeConstruction,anc.lodgeConstruction);
   await act(move.locator('[data-lodge-move-review]'));
   if(spec.lang==='ja'){
    await page.evaluate(({key,before})=>{
     const set=Storage.prototype.setItem;window.restoreLodgeMoveQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.stringify(JSON.parse(v).state.lodgeConstruction?.origin)!==JSON.stringify(before))throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },{key,before:fixture.before.origin});
    await act(confirm);await status('save-failed');same((await payload()).lodgeConstruction,anc.lodgeConstruction);
    assert(await move.locator('[data-lodge-move-undo]').count()===0);
    await page.evaluate(()=>window.restoreLodgeMoveQA());
   }
   await act(confirm);await status('moved');
   same((await payload()).lodgeConstruction.origin,fixture.after.origin);
   await move.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'lodge-relocated-'+spec.lang+'.png')});
   await act(move.locator('[data-lodge-move-leave]'));await act(page.locator('[data-island-open-lodge-move]'));
   await act(move.locator('[data-lodge-move-undo]'));await act(confirm);await status('undone');
   same((await payload()).lodgeConstruction.origin,fixture.before.origin);
   await act(move.locator('[data-lodge-move-redo]'));await act(confirm);await status('redone');
   const saved=await payload();
   same(saved.lodgeConstruction.origin,fixture.after.origin);
   for(const f of ['energy','coins','inventory','position','lodgeStay','lodgeBookmark'])same(saved[f],anc[f]);
   await open();
   const fresh=await payload();same(fresh.lodgeConstruction,saved.lodgeConstruction);
   if(spec.lang==='ja'){
    const path=await page.evaluate(async({key,start,goal,footprint})=>{
     const e=await import('/src/mini-games/gakuro-island/engine.ts'),state=e.readIslandSave(localStorage.getItem(key));
     const pos=p=>p.x+','+p.z,blocked=new Set(footprint.map(pos));
     const queue=[{p:start,path:[]}],seen=new Set([pos(start)]);
     for(let i=0;i<queue.length;i++){
      const {p,path}=queue[i];if(pos(p)===pos(goal))return path;
      for(const [arrow,dx,dz]of [['ArrowUp',0,-1],['ArrowRight',1,0],['ArrowDown',0,1],['ArrowLeft',-1,0]]){
       const n={x:p.x+dx,z:p.z+dz},id=pos(n);
       if(!seen.has(id)&&e.canStepIslandSurface(state,p,n,c=>blocked.has(pos(c)))){seen.add(id);queue.push({p:n,path:[...path,[arrow,id]]});}
      }
     }
     return null;
    },{key,start:fixture.start,goal:fixture.after.front,footprint:fixture.after.footprint});
    assert(path?.length);
    for(const [arrow,id] of path){
     assert.equal(await page.locator('[data-island-lodge-entrance]').count(),0);
     await page.keyboard.press(arrow);await page.locator('[data-island-position="'+id+'"]').waitFor();
    }
    const entrance=page.locator('[data-island-lodge-entrance]');await act(entrance);
    await page.locator('[data-island-lodge=reception]').waitFor();
    await act(page.locator('[data-island-lodge-back]'));await entrance.waitFor();
   }
   assert.deepEqual(errors,[]);
   console.log('PASS lodge move '+spec.lang+' '+spec.width+'×'+spec.height+': preview/cancel, atomic move, undo/redo and saved location'+(spec.lang==='ja'?', real walk and new entrance':'')+'.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
