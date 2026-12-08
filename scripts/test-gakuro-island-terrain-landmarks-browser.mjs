import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-terrain-landmarks-'));
await mkdir(output,{recursive:true});
const key='gakuro-island-save-v1',time=new Date(2026,11,5,11).valueOf();
const ja={lang:'ja',seed:'ribbon-river',width:1200,height:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,map:'島の地図',saveFail:/保存できませんでした/};
const specs=[
 {...ja,kind:'water'},{...ja,kind:'stairs'},
 {lang:'en',seed:'sunrise-mile',kind:'water',width:390,height:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,
  start:/Start with These Settings/,resume:/Continue/,map:'Island map',saveFail:/Could not save/},
 {lang:'hi',seed:'clover-shores',kind:'stairs',width:844,height:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,
  start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,map:'しまの ちず',saveFail:/ほぞん できなかった/},
];
const dir=[[0,-1],[1,0],[0,1],[-1,0]],arrow=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-landmark-plan',configureServer(s){
   s.middlewares.use('/island-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of specs){
  if(process.env.LANDMARK_LANG&&process.env.LANDMARK_LANG!==q.lang||process.env.LANDMARK_KIND&&process.env.LANDMARK_KIND!==q.kind)continue;
  const c=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.width,height:q.height},hasTouch:q.touch});
  try{
   await disableCivicWebgl(c);
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(38000);
   await routeCivicHero(p,'magic-minato');
   await p.clock.setFixedTime(time);await p.goto(url+'?lang='+q.lang);
   const demo=await p.evaluate(async ({q,key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),t=await import('/src/mini-games/gakuro-island/terrainPlanActions.ts');
    const {landmarkScenario}=await import('/scripts/fixtures/island-terrain-landmarks.mjs');
    const demo=landmarkScenario(e,t,q.seed,time,q.kind);
    const legacy=JSON.parse(e.writeIslandSave(demo.start));
    delete legacy.state.constructionTutorial;
    localStorage.setItem(key,JSON.stringify(legacy));
    return demo;
   },{q,key,time});
   const act=x=>q.touch?x.tap():x.click();
   const field=p.locator('[data-island-phase=field]'),plan=p.locator('[data-island-terrain-plan]');
   const tool=async t=>{
    const button=plan.locator('[data-terrain-tool="'+t+'"]');
    if(!await button.isVisible()&&['fall-build','fall-remove','stairs','slope','unaccess'].includes(t))
     await act(plan.locator('[data-terrain-advanced] summary'));
    await act(button);
   };
   const tile=pt=>act(plan.locator('[data-terrain-cell="'+(pt.x-demo.start.position.x)+','+(pt.z-demo.start.position.z)+'"]'));
   const action=name=>act(plan.locator('[data-terrain-'+name+']'));
   const ready=()=>plan.locator('[data-terrain-state=ready]').waitFor();
   const snapshot=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const open=async()=>{await act(p.getByRole('button',{name:q.map,exact:true}));await act(p.locator('[data-open-island-terrain-plan]'));await plan.waitFor();};
   const close=()=>act(p.locator('.island-sheet').filter({has:plan}).locator(':scope > header > button'));
   const enter=async (reload=false)=>{
    if(reload)await p.reload({waitUntil:'commit'});
    await act(p.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const setup=p.locator('[data-island-problem-entry]');
    await act(setup.getByRole('button',{name:q.math,exact:true}));await act(setup.getByRole('button',{name:q.unit}).first());
    await act(setup.getByRole('button',{name:q.start}));await act(p.getByRole('button',{name:q.resume}));await field.waitFor();
   };
   const verify=async exp=>{
    const s=await snapshot();
    for(const k of ['customWaterfall','customChannel','highlandRamp','raisedTerrain','customPonds','customPaths','inventory','energy','coins'])assert.deepEqual(s[k],exp[k],k);
   };
   await enter();await open();
   for(const op of demo.work){
    if(op.kind==='channel'){await tool('channel');for(const cell of op.cells)await tile(cell);}
    if(op.kind==='waterfall'){await tool(op.mode);await tile(op.point);}
    if(op.kind==='highland'){await tool(op.mode);await tile(op.point);}
    if(op.kind==='path'){await tool('pave');await plan.locator('[data-terrain-paving]').selectOption(op.style);await tile(op.point);}
    if(op.kind==='access'){
     await tool(op.mode);
     const i=dir.findIndex(([dx,dz])=>dx===op.uphill.dx&&dz===op.uphill.dz);assert(i>=0);
     await plan.locator('[data-terrain-uphill]').selectOption(String(i));await tile(op.point);
    }
   }
   await ready();await verify(demo.start);
   if(q.lang==='ja')await civicScreenshot(c,p,output,'planned-'+q.kind);
   await p.evaluate(k=>{
    const orig=Storage.prototype.setItem;
    window.restoreTerrain=()=>{Storage.prototype.setItem=orig;};
    Storage.prototype.setItem=function (name,value){
     if(name===k){const s=JSON.parse(value).state;if(s.customWaterfall||s.highlandRamp)throw new DOMException('Test not writable','QuotaExceededError');}
     return orig.call(this,name,value);
    };
   },key);
   await action('apply');await plan.locator('[data-terrain-notice]').filter({hasText:q.saveFail}).waitFor();
   await verify(demo.start);
   await p.evaluate(()=>window.restoreTerrain());
   await action('apply');await verify(demo.expected);
   await action('undo');await verify(demo.start);
   await action('redo');await verify(demo.expected);
   await close();
   const placed=q.kind==='water'?field.locator('[data-island-waterfall-webgl],[data-island-waterfall-2d]'):field.locator('[data-island-highland-access-style=stairs]');
   await placed.waitFor();
   if(q.kind==='stairs'){
    const i=dir.findIndex(([dx,dz])=>dx===demo.uphill.dx&&dz===demo.uphill.dz);
    for(let j=0;j<2;j++)await p.keyboard.press(arrow[i]);
    await field.and(p.locator('[data-island-position="'+demo.top.x+','+demo.top.z+'"]')).waitFor();
   }
   if(q.lang==='ja')await civicScreenshot(c,p,output,'completed-'+q.kind);
   const labels=q.lang==='en'?['Island notebook','Island records']:q.lang==='hi'?['アイランドノート','しまの きろく']:['アイランドノート','島の記録'];
   for(const text of labels)await act(p.getByRole('button',{name:text,exact:true}));
   const metric=p.locator('[data-island-checkup="'+(q.kind==='water'?'waterfalls':'stairs')+'"]');
   await metric.waitFor();assert.equal(await metric.textContent(),'1');
   if(q.kind==='stairs')assert.equal(await p.locator('[data-island-checkup=ramps]').textContent(),'0');
   await enter(true);await verify(demo.expected);await placed.waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS '+q.lang+' '+q.width+'x'+q.height+' '+q.kind+': preview, rejected save, apply, entire undo/redo, field geometry, reload');
  }finally{await c.close();}
 }
}finally{await browser?.close();await vite?.close();}
