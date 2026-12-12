import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-path-inlays-'));
await mkdir(output,{recursive:true});
const key='gakuro-island-save-v1',time=new Date(2026,11,5,11).valueOf();
const specs=[
 {lang:'ja',seed:'ribbon-river',width:1200,height:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,map:'島の地図',saveFail:/保存できませんでした/},
 {lang:'en',seed:'sunrise-mile',width:390,height:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,map:'Island map',saveFail:/Could not save/},
 {lang:'hi',seed:'clover-shores',width:844,height:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,map:'しまの ちず',saveFail:/ほぞん できなかった/},
];

let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-path-inlays',configureServer(s){
   s.middlewares.use('/island-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of specs){
  if(process.env.PATH_INLAY_LANG&&process.env.PATH_INLAY_LANG!==q.lang)continue;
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
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),p=await import('/src/mini-games/gakuro-island/islandPaths.ts');
    const t=await import('/src/mini-games/gakuro-island/terrainPlanActions.ts'),b=await import('/src/mini-games/gakuro-island/islandTerrainPlanBridges.ts');
    const d=await import('/src/mini-games/gakuro-island/islandDesignCanvasData.ts');
    const {terrainBridgeScenario}=await import('/scripts/fixtures/island-terrain-bridge-scenario.mjs');
    const from=terrainBridgeScenario(e,t,b,seed,time).start;
    const A=Array.from({length:1024},(_,i)=>(i%32+Math.floor(i/32))%16<10?'1':'.').join('');
    const B=Array.from({length:1024},(_,i)=>i%32>2&&i%32<29&&Math.floor(i/32)%7<4?'4':'.').join('');
    for(const position of e.getIslandForState(from).tiles){
     const base={...from,energy:40,inventory:{...from.inventory,stone:8},position:{x:position.x,z:position.z}};
     const at=base.position;
     if(p.previewIslandPath(base,at,'stone',true,A).code!=='placeable')continue;
     const next={x:at.x+1,z:at.z};
     const placed=p.placeIslandPath(base,at,'stone',true,A);
     if(t.stageTerrainPlan(placed.state,t.createTerrainPlanHistory(),[{kind:'path',point:next,style:'dirt',design:B}]).code!=='ready')continue;
     const legacy=JSON.parse(e.writeIslandSave(base));delete legacy.state.constructionTutorial;
     localStorage.setItem(key,JSON.stringify(legacy));
     const designKey=d.islandDesignCanvasKey(base);
     localStorage.setItem(designKey,JSON.stringify({version:1,pixels:A}));
     return {base,first:at.x+','+at.z,second:next.x+','+next.z,A,B,designKey};
    }
    throw Error('No construction site '+seed);
   },{seed:q.seed,key,time});
   const act=x=>q.touch?x.tap():x.click();
   const read=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const enter=async page=>{
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const setup=page.locator('[data-island-problem-entry]');
    await act(setup.getByRole('button',{name:q.math,exact:true}));await act(setup.getByRole('button',{name:q.unit}).first());
    await act(setup.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await page.locator('[data-island-phase=field]').waitFor();
   };
   const map=()=>act(p.getByRole('button',{name:q.map,exact:true}));
   const of=(s,tile)=>s.pathInlays?.find(i=>i.tiles.includes(tile))?.pixels;
   const close=panel=>act(p.locator('.island-sheet').filter({has:panel}).locator(':scope > header > button'));
   await enter(p);await map();await act(p.locator('[data-open-island-paths]'));
   const paths=p.locator('.island-path-panel');
   await act(paths.locator('[data-path-use-design]'));
   assert.equal(await paths.locator('[data-path-use-design]').getAttribute('aria-pressed'),'true');
   await paths.locator('[data-path-confirm]').waitFor();
   if(q.lang==='ja')await civicScreenshot(c,p,output,'paving-tool-ja');
   await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.residentProgression?.playedDays===1,key);
   const before=await read(p);
   await p.evaluate(k=>{
    const orig=Storage.prototype.setItem;
    window.restoreInlaySave=()=>{Storage.prototype.setItem=orig;};
    Storage.prototype.setItem=function(n,v){if(n===k&&JSON.parse(v).state.pathInlays?.length)throw new DOMException('Test storage failure','QuotaExceededError');return orig.call(this,n,v);};
   },key);
   await act(paths.locator('[data-path-confirm]'));
   await paths.locator('[data-path-undo]').waitFor();
   await paths.getByRole('status').filter({hasText:q.lang==='hi'?/ほぞん\s*できなかった/:q.lang==='ja'?/保存できなかった/:q.saveFail}).waitFor();
   assert.deepEqual(await read(p),before);
   await p.evaluate(()=>window.restoreInlaySave());
   await act(paths.locator('[data-path-confirm]'));
   let s=await read(p);
   assert.equal(s.inventory.stone,before.inventory.stone-1);
   assert.equal(s.energy,before.energy-1);
   assert.equal(of(s,demo.first),demo.A);
   await act(paths.locator('[data-path-undo]'));assert.equal((await read(p)).pathInlays,undefined);
   await act(paths.locator('[data-path-redo]'));assert.equal(of(await read(p),demo.first),demo.A);
   await close(paths);
   await p.evaluate(({designKey,B})=>localStorage.setItem(designKey,JSON.stringify({version:1,pixels:B})),demo);
   try{await map();}
   catch(original){
    const button=p.getByRole('button',{name:q.map,exact:true});
    const diagnose=()=>button.evaluate(el=>{
     const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);
     return {x,y,w:r.width,h:r.height,target:el.contains(hit),hit:hit?.outerHTML.slice(0,200),panel:[...document.querySelectorAll('[role=dialog]')].map(e=>e.getAttribute('aria-label')),renderer:document.querySelector('[data-island-renderer]')?.getAttribute('data-island-renderer'),inert:!!el.closest('[inert]'),disabled:el.disabled,visibility:getComputedStyle(el).visibility,focus:document.activeElement?.outerHTML.slice(0,140)};
    });
    let states=[];
    try{for(let i=0;i<3;i++)states.push(await diagnose());}
    catch(e){console.log('INLAY DIAG FAILED',e.message);}
    console.log('INLAY MAP TIMEOUT',q.lang,JSON.stringify(states));
    const last=states.at(-1);
    if(last?.target&&!last.inert&&!last.disabled&&last.w>0&&last.h>0){
     await p.mouse.click(last.x,last.y);
     try{
      await p.locator('[data-open-island-terrain-plan]').waitFor({timeout:10000});
      console.log('INLAY TRUSTED NATIVE CLICK REACHED MAP');
     }catch(e){console.log('INLAY TRUSTED NATIVE CLICK FAILED',e.message);throw original;}
    }else throw original;
   }
   await act(p.locator('[data-open-island-terrain-plan]'));
   const plan=p.locator('[data-island-terrain-plan]');
   await act(plan.locator('[data-path-use-design]'));
   await act(plan.locator('[data-terrain-cell="1,0"]'));
   await plan.locator('[data-terrain-state=ready]').waitFor();
   if(q.lang==='hi')await civicScreenshot(c,p,output,'paving-plan-hi');
   await act(plan.locator('[data-terrain-apply]'));
   s=await read(p);assert.equal(of(s,demo.first),demo.A);assert.equal(of(s,demo.second),demo.B);
   await act(plan.locator('[data-terrain-undo]'));assert.equal(of(await read(p),demo.second),undefined);
   await act(plan.locator('[data-terrain-redo]'));assert.deepEqual((await read(p)).pathInlays,s.pathInlays);
   await p.close();const reopened=await boot();
   assert.deepEqual((await read(reopened)).pathInlays,s.pathInlays);await enter(reopened);
   const fallback=process.env.CIVIC_FALLBACK==='1';
   await reopened.locator('[data-island-renderer="'+(fallback?'2d':'webgl')+'"]').waitFor();
   await reopened.locator(fallback?'[data-island-path-inlays-2d="2"]':'[data-island-path-inlays="2"]').waitFor();
   if(!fallback&&process.env.ISLAND_HERO_ASSETS)await reopened.locator('[data-island-hero-ready="magic-minato"]').waitFor();
   assert.deepEqual((await read(reopened)).customPaths,s.customPaths);
   await civicScreenshot(c,reopened,output,'paving-field-'+q.lang);
   assert.deepEqual(errors,[]);
   console.log('PASS '+q.lang+' '+q.width+'x'+q.height+' '+(fallback?'2D':'3D')+' My Design paving, storage rollback, undo/redo, original edit, another inlay in terrain plan and saved reopening.');
  }finally{await c.close();}
 }
}finally{await browser?.close();await vite?.close();}
