import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-terrain-bridge-'));
await mkdir(output,{recursive:true});
const key='gakuro-island-save-v1',time=new Date(2026,11,5,11).valueOf();
const specs=[
 {lang:'ja',seed:'ribbon-river',width:1200,height:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,map:'島の地図',saveFail:/保存できませんでした/},
 {lang:'en',seed:'sunrise-mile',width:390,height:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,map:'Island map',saveFail:/Could not save/},
 {lang:'hi',seed:'clover-shores',width:844,height:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,map:'しまの ちず',saveFail:/ほぞん できなかった/},
];
const keys=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-terrain-bridge',configureServer(s){
   s.middlewares.use('/island-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of specs){
  if(process.env.PLAN_BRIDGE_LANG&&process.env.PLAN_BRIDGE_LANG!==q.lang)continue;
  const c=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.width,height:q.height},hasTouch:q.touch});
  try{
   await disableCivicWebgl(c);
   const errors=[];
   const boot=async()=>{
    const page=await c.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(38000);
    await routeCivicHero(page,'magic-minato');
    await page.clock.setFixedTime(time);
    await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
    return page;
   };
   const p=await boot();
   const demo=await p.evaluate(async ({seed,key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),t=await import('/src/mini-games/gakuro-island/terrainPlanActions.ts');
    const b=await import('/src/mini-games/gakuro-island/islandTerrainPlanBridges.ts');
    const {terrainBridgeScenario}=await import('/scripts/fixtures/island-terrain-bridge-scenario.mjs');
    const demo=terrainBridgeScenario(e,t,b,seed,time);
    const legacy=JSON.parse(e.writeIslandSave(demo.start));delete legacy.state.constructionTutorial;
    localStorage.setItem(key,JSON.stringify(legacy));
    return demo;
   },{seed:q.seed,key,time});
   const act=x=>q.touch?x.tap():x.click();
   const field=p.locator('[data-island-phase=field]'),plan=p.locator('[data-island-terrain-plan]');
   const pos=({x,z})=>field.and(p.locator('[data-island-position="'+x+','+z+'"]')).waitFor();
   const action=name=>act(plan.locator('[data-terrain-'+name+']'));
   const audit=async (expected,page=p)=>{
    const s=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
    for(const k of ['customBridges','customPaths','inventory','energy','coins','bambooExpedition'])assert.deepEqual(s[k],expected[k],k);
   };
   const enter=async page=>{
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const setup=page.locator('[data-island-problem-entry]');
    await act(setup.getByRole('button',{name:q.math,exact:true}));await act(setup.getByRole('button',{name:q.unit}).first());
    await act(setup.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));
    await page.locator('[data-island-phase=field]').waitFor();
   };
   const open=async()=>{await act(p.getByRole('button',{name:q.map,exact:true}));await act(p.locator('[data-open-island-terrain-plan]'));await plan.waitFor();};
   await enter(p);await pos(demo.choice.start);await open();
   await act(plan.locator('[data-terrain-tool=pave]'));await plan.locator('[data-terrain-paving]').selectOption('stone');
   const a=demo.start.position, b=demo.ops[0].point;
   await act(plan.locator('[data-terrain-cell="'+(b.x-a.x)+','+(b.z-a.z)+'"]'));
   await act(plan.locator('[data-terrain-bridges] summary'));
   await plan.locator('[data-terrain-bridge-select]').selectOption(demo.choice.key);
   await plan.locator('[data-terrain-bridge-preview=bridge-place]').waitFor();
   await plan.locator('[data-terrain-state=ready]').waitFor();await audit(demo.start);
   if(q.lang==='ja')await civicScreenshot(c,p,output,'bridge-blueprint');
   await p.evaluate(k=>{
    const orig=Storage.prototype.setItem;
    window.restoreBridgePlanSave=()=>{Storage.prototype.setItem=orig;};
    Storage.prototype.setItem=function(n,v){if(n===k&&JSON.parse(v).state.customBridges?.length)throw new DOMException('Test storage failure','QuotaExceededError');return orig.call(this,n,v);};
   },key);
   await action('apply');await plan.locator('[data-terrain-notice]').filter({hasText:q.saveFail}).waitFor();
   await audit(demo.start);await p.evaluate(()=>window.restoreBridgePlanSave());
   await action('apply');await audit(demo.expected);
   await action('undo');await audit(demo.start);
   await action('redo');await audit(demo.expected);
   await act(p.locator('.island-sheet').filter({has:plan}).locator(':scope > header > button'));
   const direction=demo.choice.direction;
   await p.keyboard.press(keys[direction]);
   await pos({x:a.x+Math.sign(demo.choice.end.x-a.x),z:a.z+Math.sign(demo.choice.end.z-a.z)});
   if(q.lang==='ja'){await p.waitForTimeout(280);await civicScreenshot(c,p,output,'bridge-crossing');}
   for(let i=0;i<demo.choice.water.length;i++)await p.keyboard.press(keys[direction]);
   await pos(demo.choice.end);
   // End the old document and start a fresh page on the same origin/browser
   // profile. This tests persistent storage, not an in-memory game remount;
   // it avoids coupling save verification to Chromium reloading active WebGL.
   await p.close();
   const reopened=await boot();
   await audit(demo.expected,reopened); // before the game can write any default
   await enter(reopened);
   await audit(demo.expected,reopened);
   assert.deepEqual(errors,[]);
   console.log('PASS '+q.lang+' '+q.width+'x'+q.height+': beyond the grid, bridge and path in one plan; storage failure, undo/redo, crossing and reopen');
  }finally{await c.close();}
 }
}finally{await browser?.close();await vite?.close();}
