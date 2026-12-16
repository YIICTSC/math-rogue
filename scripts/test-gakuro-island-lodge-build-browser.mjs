import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const dir=await mkdtemp(join(tmpdir(),'lodge-build-ui-'));
const route='/gakuro-island-lodge-build-test';
const proof=process.env.LODGE_BUILD_UI_SHOTS;
if(proof)await mkdir(proof,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(dir,'vite'),logLevel:'error',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'lodge-build-ui',configureServer(server){server.middlewares.use(route,async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await server.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const filter=process.env.LODGE_BUILD_UI_CASE?.split(',');
 for(const [variant,width,height] of [['built',1280,800],['built',390,844],['built',844,390],['none',390,844],['blocked',1280,800]]){
  if(filter&&!filter.includes(variant+'-'+width)&&!filter.includes(variant))continue;
  const touch=width<900,ja=!touch;
  const L=(j,e)=>ja?j:e;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,locale:ja?'ja-JP':'en-US'});
  const press=locator=>touch?locator.tap():locator.click();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const orig=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(window.__rejectLodgeBuild&&k==='gakuro-island-save-v1'&&JSON.parse(v).state?.lodgeConstruction)throw new DOMException('test write denied','QuotaExceededError');
    return orig.call(this,k,v);
   };
  });
  await page.clock.setFixedTime(new Date('2026-11-23T04:00:00Z'));
  await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+route+'?lang='+(ja?'ja':'en'));
  if(proof&&variant==='built'&&!touch)await page.evaluate(()=>localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal'));
  await page.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor();
  const plan=await page.evaluate(async variant=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const p=await import('/src/mini-games/gakuro-island/islandLodgePlacement.ts');
   const c=await import('/src/mini-games/gakuro-island/islandLodgeConstruction.ts');
   const s=e.createIsland({mode:'real',seed:variant==='none'?'clover-shores':'ribbon-river',name:'Test island',playerName:'Traveler'});
   const world=e.getIsland(s.seed),hall=world.entities.find(p=>p.id==='hall');
   const atHall=world.tiles.find(t=>e.canWalk(world,t)&&Math.abs(t.x-hall.x)+Math.abs(t.z-hall.z)<=1);
   const state={...s,position:{x:atHall.x,z:atHall.z}};
   const survey=p.planIslandLodgePlacement(state);
   if(variant==='none'){
    if(survey.code!=='no-site')throw Error('no-site fixture mismatch');
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));return null;
   }
   if(survey.code!=='placeable')throw Error(survey.code);
   const {origin,front,footprint,hallRoute}=survey.plan;
   const initial={...state,lodgeBookmark:origin};
   if(variant==='blocked'){
    const candidate=c.prepareIslandLodgeConstruction(initial,{owner:state,expectedOrigin:origin});
    if(candidate.code!=='ready')throw Error(candidate.code);
    const tile=footprint[0];
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave({...candidate.state,customPaths:{[tile.x+','+tile.z]:'dirt'}}));
   }else localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(initial));
   return {origin,front,footprint,hallRoute};
  },variant);
  const enter=async()=>{
   await press(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const entry=page.locator('[data-island-problem-entry]');
   await press(entry.getByRole('button',{name:L('計算','Math'),exact:true}));
   await press(entry.getByRole('button',{name:ja?/1(?:けた|ケタ)のたし算/:/Math G1: Addition and Subtraction/i}).first());
   await press(entry.getByRole('button',{name:L('この条件で開始','Start with These Settings'),exact:true}));
   await press(page.getByRole('button',{name:ja?/つづきから/:/Continue/}));
   await page.locator('[data-island-phase=field]').waitFor();
  };
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
  await enter();
  await press(page.getByRole('button',{name:L('工作台を開く','Open workshop'),exact:true}));
  await press(page.locator('[data-island-open-lodge-site]'));
  const request=page.locator('[data-island-lodge-build=request]'),confirm=page.locator('[data-island-lodge-build=confirm]');
  if(variant!=='built'){
   await page.locator(variant==='none'?'[data-island-lodge-site=unavailable]':'[data-island-lodge-blocked]').waitFor();
   assert.equal(await request.count(),0);
   await press(page.locator('[data-island-lodge-back]'));
   await press(page.locator('[data-island-open-lodge]'));
   await page.locator('[data-island-lodge=reception]').waitFor();
  }else{
   assert.equal((await read()).lodgeConstruction,undefined,'own bookmarked old save never builds automatically');
   const before=await read();
   await press(request);
   await press(page.locator('[data-island-lodge-build=cancel]'));
   assert.equal((await read()).lodgeConstruction,undefined);
   assert.equal(await confirm.count(),0);
   if(!touch){
    await press(request);
    const persistedOriginal=await page.evaluate(({x,z})=>{
     const k='gakuro-island-save-v1',raw=localStorage.getItem(k),existing=JSON.parse(raw);
     existing.state.customPaths={...existing.state.customPaths,[x+','+z]:'dirt'};
     localStorage.setItem(k,JSON.stringify(existing));
     return raw;
    },plan.footprint[0]);
    await press(confirm);
    await page.locator('[data-island-lodge-build-status=save-failed]').waitFor();
    assert.equal((await read()).lodgeConstruction,undefined,'a stale editor change may not be overwritten by construction');
    assert.equal((await read()).customPaths[plan.footprint[0].x+','+plan.footprint[0].z],'dirt');
    await page.evaluate(raw=>localStorage.setItem('gakuro-island-save-v1',raw),persistedOriginal);
    await press(page.locator('[data-island-lodge-build=cancel]'));
   }
   await page.evaluate(()=>{window.__rejectLodgeBuild=true;});
   await press(request);await press(confirm);
   await page.locator('[data-island-lodge-build-status=save-failed]').waitFor();
   assert.equal((await read()).lodgeConstruction,undefined);
   assert.equal(await page.locator('[data-island-lodge-built]').count(),0);
   await page.evaluate(()=>{window.__rejectLodgeBuild=false;});
   await press(confirm);
   await page.locator('[data-island-lodge-built]').waitFor();
   assert.equal(await request.count(),0);
   const after=await read();
   assert.deepEqual(after.lodgeConstruction,{version:1,origin:plan.origin});
   for(const field of ['inventory','coins','energy','position','lodgeBookmark'])assert.deepEqual(after[field],before[field]);
   await page.reload();await enter();
   const saved=await read();
   assert.deepEqual(saved.lodgeConstruction,after.lodgeConstruction);
   const key=p=>p.x+','+p.z;
   const path=await page.evaluate(async ({start,goal,cells})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
    const key=p=>p.x+','+p.z;
    const blocked=new Set(cells.map(key));
    const queue=[{p:start,path:[]}],seen=new Set([key(start)]);
    for(let i=0;i<queue.length;i++){
     const {p,path}=queue[i];
     if(key(p)===key(goal))return path;
     for(const [name,dx,dz] of [['ArrowUp',0,-1],['ArrowRight',1,0],['ArrowDown',0,1],['ArrowLeft',-1,0]]){
      const n={x:p.x+dx,z:p.z+dz},id=key(n);
      if(!seen.has(id)&&e.canStepIslandSurface(state,p,n,c=>blocked.has(key(c)))){
       seen.add(id);queue.push({p:n,path:[...path,[name,id]]});
      }
     }
    }
    return null;
   },{start:saved.position,goal:plan.front,cells:plan.footprint});
   assert.ok(path?.length,'verified hall-to-front path');
   const field=page.locator('[data-island-phase=field]');
   for(const [control,cell] of path){
    assert.equal(await page.locator('[data-island-lodge-entrance]').count(),0,'entry never appears outside the front tile');
    await page.keyboard.press(control);
    await page.waitForFunction(cell=>document.querySelector('[data-island-phase=field]').getAttribute('data-island-position')===cell,cell);
   }
   const entrance=page.locator('[data-island-lodge-entrance]');
   assert.equal(await field.getAttribute('data-island-position'),key(plan.front));
   await page.keyboard.press('ArrowUp');
   assert.equal(await field.getAttribute('data-island-position'),key(plan.front));
   if(proof&&!touch){
    await page.locator('[data-island-lodge-visual="ready"]').waitFor({timeout:80000});
    await page.screenshot({path:join(proof,'island-lodge-built-approach-ja.png'),timeout:90000});
   }
   if(touch)await entrance.tap();else await page.keyboard.press('e');
   await page.locator('[data-island-lodge=reception]').waitFor();
   if(proof&&!touch)await page.screenshot({path:join(proof,'island-lodge-front-reception-ja.png'),timeout:90000});
   await press(page.locator('[data-island-lodge-room]'));
   await page.locator('[data-island-lodge=room]').waitFor();
   await press(page.locator('[data-island-lodge-back]'));
   await press(page.locator('[data-island-lodge-back]'));
   await entrance.waitFor();
   assert.equal(await field.getAttribute('data-island-position'),key(plan.front));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS lodge build/entry',variant,width,height);
  await page.close();
 }
 console.log('Island lodge build/entry browser tests passed');
}finally{await browser?.close();await vite?.close();await rm(dir,{recursive:true,force:true});}
