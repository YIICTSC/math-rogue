import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT??await mkdtemp(join(tmpdir(),'island-shop-layout-'));
await mkdir(output,{recursive:true});
const endpoint='/island-shop-layout',key='gakuro-island-save-v1';
let vite,browser;
try {
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  plugins:[{name:'shop-layout-qa',configureServer(s){s.middlewares.use(endpoint,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(endpoint,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+endpoint;
 for(const scenario of ['new','old-clean','old-path','old-on-target']){
  const context=await browser.newContext({locale:'ja-JP',viewport:{width:1280,height:800}});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(38000);
  try {
   await page.clock.setFixedTime(new Date('2026-12-04T11:00:00'));
   await page.goto(url);
   const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');await card.waitFor();
   if(scenario!=='new'){
    await page.evaluate(async({key,scenario})=>{
     const e=await import('/src/mini-games/gakuro-island/engine.ts');
     const {shopLayout,...s}=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた'});
     if(scenario==='old-path')s.customPaths={'8,14':'stone'};
     if(scenario==='old-on-target')s.position={x:8,z:14};
     localStorage.setItem(key,JSON.stringify({version:1,state:s}));
    },{key,scenario});
    await page.reload();await card.waitFor();
   }
   const btn=(root,name)=>root.getByRole('button',{name,exact:typeof name==='string'});
   await card.click();
   const selection=page.locator('[data-island-problem-entry]');
   await selection.waitFor(); const normal=btn(selection,'通常問題へ'); if (await normal.isVisible()) await normal.click();
   await btn(selection,'計算').click();await btn(selection,/1(?:けた|ケタ)のたし算/).first().click();await btn(selection,/この条件で開始/).click();
   if(scenario==='new'){await btn(page,'はじめから').click();await btn(page,/リボン川/).click();await btn(page,'島へ出発').click();}
   else await btn(page,/つづきから/).click();
   const field=page.locator('[data-island-phase=field]');
   await field.waitFor();await field.locator('[data-island-renderer=webgl] canvas').waitFor();
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   if(process.env.QA_OUTPUT)await page.screenshot({path:join(output,'island-shop-'+scenario+'.png')});
   const legacy=scenario==='old-path'||scenario==='old-on-target';
   const expected=legacy?'legacy':'south-one';
   const approach=legacy?{x:8,z:14}:{x:8,z:15};
   if(scenario==='old-on-target')assert.equal(await field.getAttribute('data-island-position'),'8,14','Existing position must not be reset');
   const route=await page.evaluate(async({key,expected,approach})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const save=e.readIslandSave(localStorage.getItem(key));
    if(!save||save.shopLayout!==expected)throw Error('Unexpected layout on selected save');
    const world=e.getIslandForState(save),scene=document.querySelector('[data-island-phase=field]');
    const [x,z]=scene.getAttribute('data-island-position').split(',').map(Number);
    const queue=[{x,z,keys:[]}],visited=new Set();
    for(const position of queue){
     const token=position.x+','+position.z;
     if(visited.has(token))continue;visited.add(token);
     if(position.x===approach.x&&position.z===approach.z)return position.keys;
     for(const [dx,dz,k] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
      const next={x:position.x+dx,z:position.z+dz};if(e.canWalk(world,next))queue.push({...next,keys:[...position.keys,k]});
     }
    }
    throw Error('Shop entrance is unreachable');
   },{key,expected,approach});
   for(const k of route)await page.keyboard.press(k);
   assert.equal(await field.getAttribute('data-island-position'),approach.x+','+approach.z);
   await page.keyboard.press('ArrowUp');
   assert.equal(await field.getAttribute('data-island-position'),approach.x+','+approach.z,'Walking into the roof cell is blocked');
   await page.keyboard.press('KeyE');
   await page.getByRole('dialog',{name:'島の商店'}).waitFor();
   if(scenario==='old-path'){
    assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state.customPaths,key),{'8,14':'stone'});
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',scenario,expected,'real launcher, walk, collision, market access');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
