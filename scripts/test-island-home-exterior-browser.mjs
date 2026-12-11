import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
let vite,browser;
const errors=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 const chooseIsland=async()=>{
   await card.click();
   await page.locator('[data-island-problem-entry]').getByRole('heading',{name:'モード選択'}).waitFor();
   const entry=page.locator('[data-island-problem-entry]');
     await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card.waitFor();
 const requests=[];
 page.on('request',r=>{if(r.url().includes('/models/gakuro-island/housing/'))requests.push(r.url().split('/').at(-1));});
 const spec=await page.evaluate(async()=>{
   const {ISLAND_SAVE_KEY,canWalk,createIsland,getIsland,getResidents,writeIslandSave}=await import('/src/mini-games/gakuro-island/engine.ts');
   const {homeEntrance}=await import('/src/mini-games/gakuro-island/home.ts');
   let state=createIsland({seed:'ribbon-river',name:'こもれび島',playerName:'ひなた',mode:'play'});
   const world=getIsland(state.seed),home=homeEntrance(state),key=p=>p.x+','+p.z;
   const sectors=[[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']];
   const queue=[{p:home,steps:[]}],seen=new Set([key(home)]);
   for(const {p,steps} of queue){
     if(steps.length>=5)continue;
     for(const [dx,dz,k] of sectors){
       const pt={x:p.x+dx,z:p.z+dz};
       if(!seen.has(key(pt))&&canWalk(world,pt)){seen.add(key(pt));queue.push({p:pt,steps:[...steps,{k,p:pt}]});}
     }
   }
   const route=queue.find(({p,steps})=>steps.length===3&&Math.hypot(p.x-home.x,p.z-home.z)===3);
   if(!route)throw Error('Home must have a walkable plain route');
   for(const clockMinutes of [720,875,990,1110,570,330,1340]){
     const tryTime={...state,clockMinutes};
     if(getResidents(tryTime).every(r=>Math.hypot(r.x-home.x,r.z-home.z+.39)>2)){state=tryTime;break;}
   }
   state.position=route.p;
   localStorage.setItem(ISLAND_SAVE_KEY,writeIslandSave(state));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
   return {home,far:route.p,steps:route.steps,width:world.width,height:world.height,clockMinutes:state.clockMinutes};
 });
 const anchor=[spec.home.x,spec.home.z].join(',');
 const scene=page.locator('[data-island-scene]');
 const enter=page.locator('[data-island-enter-home]');
 const pos=()=>page.locator('[data-island-position]').getAttribute('data-island-position');
 const marker=type=>scene.locator('[data-island-home-exterior="'+type+'"]').waitFor();
 const loadGame=async()=>{await page.reload();await chooseIsland();await page.getByRole('button',{name:/つづきから/}).click();};
 const expectMap=async()=>{
   await page.getByRole('button',{name:'島の地図',exact:true}).last().click();
   const c=page.getByRole('dialog',{name:'島の地図'}).locator('canvas');await c.waitFor();
   await c.evaluate((canvas,{home,width,height})=>{
     const x=Math.floor((home.x+.5)*canvas.width/width),z=Math.floor((home.z+.5)*canvas.height/height);
     const d=canvas.getContext('2d').getImageData(x-2,z-2,5,5).data;
     const green=Array.from({length:25},(_,i)=>[d[4*i],d[4*i+1],d[4*i+2]]).some(([r,g,b])=>r===33&&g===116&&b===85);
     if(!green)throw Error('Map marker no longer matches the entrance coordinate');
   },spec);
   await button('閉じる').click();
 };
 await loadGame();await marker('glb');
 assert.equal(await scene.getAttribute('data-island-home-anchor'),anchor);
 assert.equal(await scene.getAttribute('data-island-home-level'),'0');
 assert.equal(await enter.count(),0,'Do not invent a usable door further than the real interaction range');
 assert.deepEqual(requests,['island-home-canvas-tent.glb']);
 await expectMap();
 await page.screenshot({path:join(output,'tent-exterior-desktop.png')});
 const opposite={ArrowLeft:'ArrowRight',ArrowRight:'ArrowLeft',ArrowUp:'ArrowDown',ArrowDown:'ArrowUp'};
 for(const [i,step] of spec.steps.toReversed().entries()){
   await page.keyboard.press(opposite[step.k]);
   const arrived=spec.steps[spec.steps.length-2-i]?.p??spec.home;
   assert.equal(await pos(),[arrived.x,arrived.z].join(','));
 }
 await marker('near');
 await enter.waitFor();assert.equal((await enter.textContent()).trim(),'マイテントに入る');
 await enter.click();
 let home=page.getByRole('dialog',{name:'マイテント'});
 await home.locator('[data-island-home-renderer=webgl] canvas').waitFor();
 await home.getByRole('button',{name:'島へ出る',exact:true}).click();
 assert.equal(await pos(),anchor);
 for(const step of spec.steps) await page.keyboard.press(step.k);
 assert.equal(await pos(),[spec.far.x,spec.far.z].join(','));
 // A resident may still be at the facade. The unchanged anchor remains reachable regardless.
 assert.deepEqual(requests,['island-home-canvas-tent.glb'],'No repeat while walking in/out of the landmark');
 await page.evaluate(async ({p,clockMinutes})=>{
   const {ISLAND_SAVE_KEY,readIslandSave,writeIslandSave}=await import('/src/mini-games/gakuro-island/engine.ts');
   const state=readIslandSave(localStorage.getItem(ISLAND_SAVE_KEY));
   localStorage.setItem(ISLAND_SAVE_KEY,writeIslandSave({...state,position:p,homeLevel:1,clockMinutes}));
 },{p:spec.far,clockMinutes:spec.clockMinutes});
 await loadGame();await marker('glb');
 assert.equal(await scene.getAttribute('data-island-home-anchor'),anchor);
 assert.equal(await scene.getAttribute('data-island-home-level'),'1');
 assert.equal(requests.at(-1),'island-home-starter-house.glb');
 await expectMap();
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:join(output,'house-exterior-phone.png')});
 for(const step of spec.steps.toReversed()) await page.keyboard.press(opposite[step.k]);
 await marker('near');
 await enter.waitFor();assert.equal((await enter.textContent()).trim(),'マイハウスに入る');
 await page.screenshot({path:join(output,'house-door-marker-phone.png')});
 await enter.tap();
 home=page.getByRole('dialog',{name:'マイハウス'});
 await home.locator('[data-island-home-renderer=webgl] canvas').waitFor();
 await home.getByRole('button',{name:'島へ出る',exact:true}).tap();
 assert.equal(await pos(),anchor);
 const restoreAtDoor=async quality=>page.evaluate(async ({quality,point})=>{
   const {ISLAND_SAVE_KEY,readIslandSave,writeIslandSave}=await import('/src/mini-games/gakuro-island/engine.ts');
   const state=readIslandSave(localStorage.getItem(ISLAND_SAVE_KEY));
   localStorage.setItem(ISLAND_SAVE_KEY,writeIslandSave({...state,position:point}));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',quality);
 },{quality,point:spec.home});
 await restoreAtDoor('low');
 const beforeLow=requests.length;
 await loadGame();await marker('low');
 assert.equal(requests.length,beforeLow);
 await enter.waitFor();assert.equal((await enter.textContent()).trim(),'マイハウスに入る');
 await scene.locator('canvas').dispatchEvent('webglcontextlost',{cancelable:true});
 await page.locator('[data-island-renderer="2d"][data-island-home-anchor="'+anchor+'"]').waitFor();
 await enter.waitFor();assert.equal((await enter.textContent()).trim(),'マイハウスに入る');
 await scene.locator('canvas').evaluate(c=>{
   const unit=Math.max(10,Math.min(c.clientWidth/13,c.clientHeight/12));
   const r=.405*unit*c.width/c.clientWidth;
   const rgba=c.getContext('2d').getImageData(Math.round(c.width/2+r)-1,Math.round(c.height/2)-1,3,3).data;
   if(!Array.from({length:9},(_,i)=>[rgba[i*4],rgba[i*4+1],rgba[i*4+2]]).some(([red,green,blue])=>red===49&&green===119&&blue===97)){
     throw Error('The 2D home marker ring should remain visible under the player');
   }
 });
 await page.screenshot({path:join(output,'house-canvas-fallback-phone.png')});
 await restoreAtDoor('normal');
 await page.route('**/models/gakuro-island/housing/island-home-starter-house.glb',r=>r.abort());
 const beforeFail=requests.length;
 const failed=page.waitForEvent('requestfailed',{predicate:r=>r.url().endsWith('/island-home-starter-house.glb')});
 await loadGame(); await failed; await marker('marker');
 assert.equal(requests.length,beforeFail+1,'Load failure retains marker without per-frame retries');
 await enter.waitFor();assert.equal((await enter.textContent()).trim(),'マイハウスに入る');
 assert.deepEqual(errors,[]);
 assert(requests.every(x=>x!=='island-home-mailbox.glb'),'Decorative mailbox is not loaded or represented as a door');
 console.log('PASS normal WebGL tent and cottage; identical map and outdoor anchor; obstruction-free approach and departure, correct enter/leave HUD, permanent near marker, no unnecessary requests in low, Canvas fallback, zero JS errors');
 console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
