import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-district-move-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-district-move',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.DISTRICT_CASE&&process.env.DISTRICT_CASE!==q.lang)continue;
  const context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:q.touch,locale:q.lang==='en'?'en-US':'ja-JP'});
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
   const advanced=process.env.DISTRICT_ADVANCED==='1',hero='magic-minato';
   const act=loc=>q.touch?loc.tap():loc.click(),id=advanced?'facility-cinema':'facility-sky';
   if(advanced)await routeCivicHero(page,hero);
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time,id,low,hero})=>{
    const g=await import('/src/mini-games/gakuro-island/engine.ts');
    const b=await import('/src/mini-games/gakuro-island/islandBridgeTopology.ts');
    const s=g.createIsland({mode:'real',name:'こもれび島',playerName:'旅人',seed:'ribbon-river',avatar:hero},time);
    s.coins=71;s.energy=15;
    const w=g.getIslandForState(s),hall=w.entities.find(e=>e.id==='hall'),reach=b.bridgeReachable(w,w.spawn);
    s.position=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>reach.has(p.x+','+p.z));
    localStorage.setItem(key,g.writeIslandSave(s));if(low)localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return {coins:s.coins,energy:s.energy,inventory:s.inventory,pos:s.position,old:g.islandFacilityDoor(w,id)};
   },{key,time,id,low:q.touch,hero});
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const expectLocation=(x,z)=>page.locator('[data-island-phase=field][data-island-position="'+x+','+z+'"]').waitFor();
   async function open(reload=false,target=page){
    const page=target;
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());await act(picker.getByRole('button',{name:q.start}));
    await act(page.getByRole('button',{name:q.resume}));
   }
   const planner=page.locator('[data-island-district-planner]'),lot=planner.locator('[data-district-lot=garden]'),apply=planner.locator('[data-district-confirm]');
   const check=async(revision,placed)=>{
    const s=await save();
    assert.deepEqual(s.districtLayout,revision?{version:1,revision,sites:placed?{[id]:'garden'}:{}}:undefined);
    assert.equal(s.coins,baseline.coins);assert.equal(s.energy,baseline.energy);assert.deepEqual(s.inventory,baseline.inventory);
   };
   await open();
   await act(page.getByRole('button',{name:/^(工作台を開く|Open workshop|こうさくだいを ひらく)$/}));
   await act(page.locator('[data-island-open-district]'));await planner.waitFor();
   await planner.locator('[data-district-facility]').selectOption(id);
   let staleTab;
   if(q.lang==='ja'&&!advanced){
    staleTab=await context.newPage();
    await staleTab.clock.setFixedTime(time);
    await staleTab.goto(url+'?lang=ja',{waitUntil:'domcontentloaded'});
    await open(false,staleTab);
    await staleTab.getByRole('button',{name:'工作台を開く',exact:true}).click();
    await staleTab.locator('[data-island-open-district]').click();
    await staleTab.locator('[data-district-lot=harbor]').click();
    await page.bringToFront();
   }
   await act(lot);await planner.locator('[data-district-preview]').waitFor();
   assert(Number(await planner.locator('[data-district-route]').getAttribute('data-district-route'))>0);
   await planner.locator('[data-district-route-length]').waitFor();
   await act(planner.locator('[data-district-cancel]'));await check(0,false);
   await act(lot);
   if(q.lang==='ja'){
    await page.evaluate(k=>{
     const set=Storage.prototype.setItem;window.restoreQALocalStorage=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.districtLayout)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};
    },key);
    await act(apply);await planner.locator('[data-district-result=save-failed]').waitFor();await check(0,false);
    await page.evaluate(()=>window.restoreQALocalStorage());
    await act(planner.locator('[data-district-cancel]'));await act(lot);
    await civicScreenshot(context,page,output,'district-confirm-ja');
   }
   await act(apply);await planner.locator('[data-district-result=moved]').waitFor();await check(1,true);
   await act(planner.locator('[data-district-undo]'));await act(apply);
   await planner.locator('[data-district-result=undone]').waitFor();await check(2,false);
   await act(planner.locator('[data-district-redo]'));await act(apply);
   await planner.locator('[data-district-result=redone]').waitFor();await check(3,true);
   if(staleTab){
    await staleTab.bringToFront();await staleTab.locator('[data-district-confirm]').click();
    await staleTab.locator('[data-district-result=stale]').waitFor();await check(3,true);
    await staleTab.close();await page.bringToFront();
   }
   if(q.lang==='ja')await page.screenshot({path:join(output,'district-planner-ja.png')});
   if(q.lang==='hi')await page.screenshot({path:join(output,'district-planner-hi.png')});
   const out=await page.evaluate(async({key,id})=>{
    const g=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=g.readIslandSave(localStorage.getItem(key)),w=g.getIslandForState(s),target=g.islandFacilityDoor(w,id);
    const start=s.position, k=p=>p.x+','+p.z, q=[start],parent=new Map([[k(start),null]]);
    for(let i=0;i<q.length;i++){const p=q[i];if(k(p)===k(target))break;
      for(const [dx,dz,button] of [[1,0,'d'],[-1,0,'a'],[0,1,'s'],[0,-1,'w']]){
       const n={x:p.x+dx,z:p.z+dz,dx,dz,button};
       if(!parent.has(k(n))&&g.canStepIslandSurface(s,p,n)){q.push(n);parent.set(k(n),p);}
      }
    }
    const back=q.find(p=>k(p)===k(target));if(!back)throw Error('not connected');
    const route=[];for(let p=back;parent.get(k(p));p=parent.get(k(p)))route.unshift(p);
    // Compress cardinal runs, preserving every turn.
    const runs=route.filter((p,i)=>i===route.length-1||p.button!==route[i+1].button);
    return {target,runs};
   },{key,id});
   await open(true);await expectLocation(baseline.pos.x,baseline.pos.z);
   const waitAt=p=>page.waitForFunction(({x,z,dx,dz})=>{
    const points=document.querySelector('[data-island-phase=field]')?.getAttribute('data-island-pose')?.split(',').map(Number);
    return points&&Math.abs(points[0]-x)<(dx ? .28 : .49)&&Math.abs(points[1]-z)<(dz ? .28 : .49);
   },p,{timeout:12000});
   const c=q.touch&&!advanced?await context.newCDPSession(page):undefined;
   if(!c)await walkToIslandFacility(page,id);
   else for(const p of out.runs) {
    {
     const stick=page.locator('.island-bottom .island-stick');
     const box=await stick.boundingBox();
     assert(box);const x=box.x+box.width/2,y=box.y+box.height/2;
     await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
     await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+p.dx*30,y:y+p.dz*30,id:1}]});
     try{await waitAt(p);}catch(error){
      console.log('STICK',q.lang,p,box,await stick.getAttribute('data-active'),await page.locator('[data-island-phase=field]').getAttribute('data-island-pose'),await page.evaluate(()=>({vh:innerHeight,scrollY,active:document.activeElement?.tagName,visibility:document.visibilityState})));
      await page.screenshot({path:join(output,'diagnostic-'+q.lang+'.png')});throw error;
     }finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    }
   }
   await c?.detach();await expectLocation(out.target.x,out.target.z);
   const entry=page.locator('[data-island-facility-entry='+id+']');
   await entry.waitFor();
   if(q.lang==='ja'){
    if(advanced)await page.locator('[data-avatar-render=model]').first().waitFor({timeout:4500}).catch(()=>{});
    await page.waitForTimeout(400);await civicScreenshot(context,page,output,advanced?'district-new-cinema-entrance-ja':'district-new-observatory-entrance-ja');
   }
   await act(entry);const room=page.locator(advanced?'[data-island-cinema]':'[data-island-sky]');await room.waitFor();
   await act(page.locator('[data-island-interior='+(advanced?'cinema':'sky')+'] > header > button'));await expectLocation(out.target.x,out.target.z);
   await entry.waitFor();await check(3,true);
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'real workshop, path preview and cancel, write/undo/redo, reload, actual movement to new door, same-door exit');
  } finally {await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
