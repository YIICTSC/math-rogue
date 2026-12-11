import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const execute=promisify(execFile);
const mature=process.env.ISLAND_MAIL_DAYS==='37';
const method=process.env.ISLAND_MAIL_INPUT;
assert(['os-mouse','cdp-touch'].includes(method));
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-input-profile-'));
await mkdir(output,{recursive:true});
const errors=[],glbNetwork=[];
let vite,browser;
const elapsed=(start)=>Math.round(performance.now()-start);
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-qa',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/island-test','<!doctype html><title>Island First Input Attribution</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:false,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const page=await browser.newPage({viewport:{width:1280,height:810},hasTouch:true,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{const path=new URL(r.url()).pathname;if(path.endsWith('.glb'))glbNetwork.push({file:path.split('/').at(-1),status:r.status()});});
 page.on('console',m=>{if(/^FIRST_INPUT|WebGLRenderer|too many active WebGL/i.test(m.text()))console.log('BROWSER '+m.text());});
 page.setDefaultTimeout(45000);
 const shiftedMonday=Date.parse('2026-12-07T11:00:00+09:00');
 const date=offset=>page.clock.setFixedTime(shiftedMonday+offset*86400000);
 await date(0);
 await page.addInitScript(()=>{
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
   performance.setResourceTimingBufferSize(2000);
   const profile={enter:null,field:null,hero:null,becameWebgl:null,contextLoss:null,lastMouse:null,armed:null,clicks:[],longTasks:[],frameIntervals:[],glFrames:[]};
   window.islandFirstInputProfile=profile;
   const now=()=>Math.round(performance.now()*10)/10;
   let previousFrame=0,draws=0;
   const tail=(arr,value,limit=200)=>{arr.push(value);if(arr.length>limit)arr.shift();};
   new PerformanceObserver(list=>{for(const item of list.getEntries())tail(profile.longTasks,{start:item.startTime,duration:item.duration},100);}).observe({type:'longtask',buffered:true});
   new MutationObserver(()=>{
     const field=document.querySelector('[data-island-phase=field]');
     const renderer=field?.querySelector('[data-island-scene]')?.dataset.islandRenderer;
     if(field&&profile.field===null)profile.field=now();
     if(renderer==='webgl'&&profile.becameWebgl===null)profile.becameWebgl=now();
     if(field?.querySelector('[data-island-hero-ready=magic-minato]')&&profile.hero===null)profile.hero=now();
   }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-island-phase','data-island-renderer','data-island-hero-ready'],childList:true});
   const frame=(at)=>{
    if(profile.enter!==null&&previousFrame){
      tail(profile.frameIntervals,{at,delay:at-previousFrame},600);
      tail(profile.glFrames,{at,draws},600);
    }
    draws=0;previousFrame=at;requestAnimationFrame(frame);
   };requestAnimationFrame(frame);
   for(const proto of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype].filter(Boolean))
    for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
     if(!Object.hasOwn(proto,name)||typeof proto[name]!=='function')continue;
     const original=proto[name];
     proto[name]=function(...args){if(this.canvas?.classList?.contains('gi-scene-canvas'))draws++;return original.apply(this,args);};
    }
   document.addEventListener('webglcontextlost',e=>{if(e.target.matches?.('canvas.gi-scene-canvas')){profile.contextLoss=now();console.log('FIRST_INPUT_CONTEXT_LOST '+profile.contextLoss);}},true);
   document.addEventListener('mousemove',e=>{profile.lastMouse={clientX:e.clientX,clientY:e.clientY,screenX:e.screenX,screenY:e.screenY,trusted:e.isTrusted};},true);
   for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>{
    if(type==='click'&&e.target.closest?.('button')?.innerText.trim()==='島へ出発')profile.enter=now();
    if(profile.armed===null||!e.isTrusted)return;
    const entry=e.target.closest?.('[data-island-mailbox-entry]');
    const record={type,observed:now(),timestamp:e.timeStamp,mailbox:Boolean(entry),client:[e.clientX,e.clientY],input:e.pointerType,
      renderer:document.querySelector('[data-island-scene]')?.dataset.islandRenderer,
      hero:Boolean(document.querySelector('[data-island-hero-ready=magic-minato]'))};
    tail(profile.clicks,record,12);console.log('FIRST_INPUT_EVENT '+JSON.stringify(record));
   },true);
 });
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 await page.goto(url);
 const button=(name)=>page.getByRole('button',{name,exact:true});
 const card=()=>page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 const xdo=(...args)=>execute('xdotool',args,{timeout:15000});
 let screenDelta=null;
 if(method==='os-mouse'){
   const wins=await xdo('search','--onlyvisible','--name','Island First Input Attribution');
   const id=wins.stdout.trim().split('\n').at(-1);assert(id);
   await xdo('windowfocus','--sync',id);
   await xdo('mousemove','--sync','410','360');
   await page.waitForFunction(()=>window.islandFirstInputProfile.lastMouse?.trusted,null,{timeout:4000});
   const m=await page.evaluate(()=>window.islandFirstInputProfile.lastMouse);
   assert.deepEqual([m.screenX,m.screenY],[410,360],'X11 and browser screen coordinates agree');
   screenDelta={x:m.screenX-m.clientX,y:m.screenY-m.clientY};
 }
 const chooseIsland=async()=>{
   await card().click();
   await page.locator('[data-island-problem-entry]').getByRole('heading',{name:'モード選択'}).waitFor();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };

 await card().waitFor();await chooseIsland();
 await button('はじめから').click();
 await page.getByLabel('島の名前').fill('ゆうびん島');
 await page.getByLabel('主人公を選ぶ').selectOption('magic-minato');
 const dispatchEntry=performance.now();
 await button('島へ出発').click();
 const field=()=>page.locator('[data-island-phase=field]'),entry=()=>page.locator('[data-island-mailbox-entry]');
 await field().waitFor();
 const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
 const chosen3d=()=>page.locator('[data-island-scene][data-island-renderer=webgl] [data-island-hero-ready=magic-minato]').waitFor({state:'attached'});
 await chosen3d();
 console.log('FIRST_INPUT_ENTRY '+JSON.stringify({mature,method,driverMs:elapsed(dispatchEntry),progress:await field().getAttribute('data-island-played-days'),
   timeline:await page.evaluate(()=>{const {enter,field,hero,becameWebgl}=window.islandFirstInputProfile;return{enter,field,hero,becameWebgl};})}));
 if(mature){
   const played=day=>page.locator('[data-island-phase=field][data-island-played-days="'+day+'"]').waitFor();
   await page.keyboard.press('ArrowLeft');await played(1);
   for(let day=2;day<=37;day++){await date(day+8);await page.keyboard.press('KeyR');await played(day);}
   assert.equal(await field().getAttribute('data-island-played-days'),'37');
 }
 const path=await page.evaluate(async()=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),m=await import('/src/mini-games/gakuro-island/residentMail.ts');
  const state=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY)),world=e.getIsland(state.seed);
  const [x,z]=document.querySelector('[data-island-position]').dataset.islandPosition.split(',').map(Number);
  const todo=[[{x,z},[]]],seen=new Set([x+','+z]);
  for(const [p,keys] of todo){
   if(m.mailboxAvailable({...state,position:p}))return keys;
   for(const [dx,dz,k] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]){
    const q={x:p.x+dx,z:p.z+dz},id=q.x+','+q.z;if(!seen.has(id)&&e.canWalk(world,q)){seen.add(id);todo.push([q,[...keys,k]]);}
   }
  }
 });assert(path);for(const key of path)await page.keyboard.press(key);

 await chosen3d();
 // The diagnostic starts only once the tested movements and resident progression
 // are committed. A normal deferred save from preparation is not a mail effect.
 const startPersistence=performance.now();
 const visibleState=await field().evaluate(el=>({days:Number(el.dataset.islandPlayedDays),position:el.querySelector('[data-island-position]')?.dataset.islandPosition??document.querySelector('[data-island-position]')?.dataset.islandPosition}));
 assert.equal(visibleState.days,mature?37:1);
 assert(visibleState.position);
 await page.waitForFunction(({days,position})=>{
   const s=JSON.parse(localStorage.getItem('gakuro-island-save-v1')||'null')?.state;
   return s?.residentProgression?.playedDays===days&&s.position.x+','+s.position.z===position;
 },visibleState);
 const persistMs=elapsed(startPersistence);
 const stable=await save();
 assert.equal(stable.avatar,'magic-minato');
 const point=await entry().evaluate(e=>{
   const r=e.getBoundingClientRect(), x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);
   if(!document.elementFromPoint(x,y)?.closest('[data-island-mailbox-entry]'))throw Error('Mailbox button not hit visible');
   const p=window.islandFirstInputProfile;p.armed=performance.now();
   return {x,y,at:p.armed,canvas:[document.querySelector('canvas.gi-scene-canvas').width,document.querySelector('canvas.gi-scene-canvas').height],dpr:devicePixelRatio};
 });
 assert.deepEqual(point.canvas,[1280,810]);assert.equal(point.dpr,1);
 console.log('FIRST_INPUT_READY '+JSON.stringify({method,mature,point,screenDelta,seed:stable.seed,position:stable.position,steps:path.length,persistMs,days:stable.residentProgression.playedDays,residentCount:stable.residentProgression.residentIds.length}));
 const start=performance.now();
 let commandDuration=null,visibleDuration=null,driverError=null;
 try{
   if(method==='os-mouse')await xdo('mousemove','--sync',String(point.x+screenDelta.x),String(point.y+screenDelta.y),'click','1');
   else await page.touchscreen.tap(point.x,point.y);
   commandDuration=elapsed(start);
   await page.getByRole('dialog',{name:'郵便ポスト'}).waitFor();
   visibleDuration=elapsed(start);
 }catch(error){driverError=error.message.split('\n')[0];}
 const result=await page.evaluate(()=>{
   const p=window.islandFirstInputProfile, click=p.clicks.find(e=>e.type==='click'&&e.mailbox), until=click?.observed??performance.now();
   const clip=(arr)=>arr.filter(e=>e.at>=p.armed&&e.at<=until);
   const stats=(data)=>{const sorted=[...data].sort((a,b)=>a-b);return data.length?{n:data.length,p50:sorted[Math.floor((data.length-1)*0.5)],p95:sorted[Math.floor((data.length-1)*0.95)],max:sorted.at(-1)}:{n:0};};
   const glbs=performance.getEntriesByType('resource').filter(e=>/\.glb(?:\?|$)/i.test(e.name)&&(e.startTime>=p.enter-100||/minato/i.test(e.name))).map(e=>({name:new URL(e.name).pathname.split('/').at(-1),start:e.startTime,end:e.responseEnd,transfer:e.transferSize}));
   return {enter:p.enter,field:p.field,hero:p.hero,becameWebgl:p.becameWebgl,contextLoss:p.contextLoss,armed:p.armed,clicks:p.clicks,
     preClickFrames:stats(clip(p.frameIntervals).map(e=>e.delay)),preClickDraws:stats(clip(p.glFrames).map(e=>e.draws)),
     longTasks:p.longTasks.filter(e=>e.start+e.duration>=p.enter),glbs,
     renderedMode:document.querySelector('[data-island-scene]')?.dataset.islandRenderer};
 });
 console.log('FIRST_INPUT_RESULT '+JSON.stringify({method,mature,commandDuration,visibleDuration,driverError,glbNetwork,...result}));
 assert.equal(driverError,null);
 assert(result.clicks.some(e=>e.type==='pointerdown'&&e.mailbox&&e.renderer==='webgl'&&e.hero));
 assert(result.clicks.some(e=>e.type==='click'&&e.mailbox&&e.renderer==='webgl'&&e.hero));
 assert.equal(result.renderedMode,'webgl');
 assert.equal(result.contextLoss,null);
 const after=await save();
 assert.deepEqual(after,stable);
 assert.deepEqual(errors,[]);
 console.log('PASS trusted mailbox input, normal 3D, ordinary save unchanged');
}finally{await browser?.close();await vite?.close();}
