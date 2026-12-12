import assert from 'node:assert/strict';
import {createServer as reservePort} from 'node:net';
import {createRequire} from 'node:module';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-visit-local-ui-'));
await mkdir(output,{recursive:true});
const probe=reservePort();
const port=await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',()=>resolve(probe.address().port));});
await new Promise((resolve,reject)=>probe.close(err=>err?reject(err):resolve()));
const origin='http://127.0.0.1:'+port,at=new Date(2026,11,10,11).valueOf();
const enableExercise=process.env.QA_ISLAND_VISIT_COOP==='1';
const compactExercise=enableExercise&&process.env.QA_ISLAND_VISIT_COMPACT==='1';
const treasureTest=enableExercise&&process.env.QA_ISLAND_VISIT_TREASURE==='1';
const pondTest=enableExercise&&process.env.QA_ISLAND_VISIT_POND==='1';
const buildingTest=enableExercise&&process.env.QA_ISLAND_VISIT_BUILD==='1';
const {outputFiles:[file]}=await build({entryPoints:['server/islandVisitLoopback.ts'],bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
const nodeModule={exports:{}};
new Function('require','module','exports',file.text)(createRequire(import.meta.url),nodeModule,nodeModule.exports);
// Existing visit controls keep a fixed server fixture clock. The pond plays against
// the real loopback timer so a cue can only appear from the actual server tick.
let pondClockStart=null;
const serverClock=()=>pondClockStart===null?at:at+Math.max(0,Math.floor(performance.now()-pondClockStart));
const visit=await nodeModule.exports.startIslandVisitLoopback({enabled:true,origin,now:serverClock,cooperativeEnabled:true,farmEnabled:true,cookEnabled:true});
let vite,browser;
const contexts=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  define:{'import.meta.env.VITE_ISLAND_VISIT_LOOPBACK':JSON.stringify('1'),'import.meta.env.VITE_ISLAND_VISIT_LOOPBACK_PORT':JSON.stringify(String(visit.port)),
   'import.meta.env.VITE_ISLAND_VISIT_COOP':JSON.stringify('1'),'import.meta.env.VITE_ISLAND_VISIT_FARM':JSON.stringify('1'),'import.meta.env.VITE_ISLAND_VISIT_COOK':JSON.stringify('1')},
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null},plugins:[{name:'local-island-visit-ui',configureServer(v){
   v.middlewares.use('/island-visit-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await v.transformIndexHtml('/island-visit-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});

 async function session(config){
  const c=await browser.newContext({viewport:config.viewport??(config.touch?{width:390,height:844}:{width:1120,height:740}),hasTouch:config.touch,locale:config.touch?'en-US':'ja-JP'});
  contexts.push(c);
  await c.addInitScript(()=>{
   const Native=window.WebSocket,created=[];
   let nextFailure='';
   window.failNextLocalVisitConnection=kind=>{nextFailure=kind;};
   window.WebSocket=new Proxy(Native,{construct(target,args,newTarget){
    if(!String(args[0]).endsWith('/island-visit-loopback'))return Reflect.construct(target,args,newTarget);
    const attempt=nextFailure;nextFailure='';
    if(attempt==='throw')throw new Error('Simulated local connection unavailable');
    if(attempt==='stall')return new class extends EventTarget{
     readyState=0;
     close(){this.readyState=3;this.dispatchEvent(new Event('close'));}
    }();
    const s=Reflect.construct(target,args,newTarget);created.push(s);
    const send=s.send.bind(s);s.send=data=>{const p=JSON.parse(String(data));if(p.type==='cook-act')window.cookLast=data;return send(data);};
    window.resendCook=data=>send(data);return s;
   }});
   window.endLocalVisitTransport=()=>created.at(-1)?.close();
   window.localVisitTransportCount=()=>created.length;
  });
  const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.clock.setFixedTime(at);
  await page.goto(origin+'/island-visit-test?lang='+config.lang,{waitUntil:'domcontentloaded'});
  const before=await page.evaluate(async({at,who})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const f=await import('/src/mini-games/gakuro-island/islandFieldStations.ts');
   const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'Local island',playerName:who,avatar:'high-school-warrior'},at);
   const world=f.islandFieldStationWorld(s),board=f.islandFieldStations(world).find(x=>x.id==='board');
   const atBoard=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-board.x)+Math.abs(p.z-board.z)===1);
   if(!atBoard)throw new Error('synthetic board route unavailable');
   s.position={x:atBoard.x,z:atBoard.z};
   localStorage.setItem('gakuro-island-save-v1',e.writeIslandSave(s));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
   return {inventory:s.inventory,coins:s.coins,position:s.position};
  },{at,who:config.who});
  const click=locator=>config.touch?locator.tap():locator.click();
  const button=(name,root=page)=>root.getByRole('button',{name});
  await click(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const picker=page.locator('[data-island-problem-entry]');
  await click(picker.getByRole('button',{name:config.touch?'Math':'計算',exact:true}));
  await click(button(config.touch?/Math G1: Addition and Subtraction/:/1(?:けた|ケタ)のたし算/,picker).first());
  await click(button(config.touch?/Start with These Settings/:/この条件で開始/,picker));
  await click(button(config.touch?/Continue/:/つづきから/));
  await click(page.locator('[data-island-learning-board-open]'));
  await click(page.locator('[data-island-visit-entry]'));
  const panel=page.locator('[data-island-visit-panel]'),phase=name=>panel.locator('[data-island-visit-phase="'+name+'"]').waitFor();
  return {before,errors,page,panel,phase,click,button};
 }



 const pc=await session({lang:'ja',who:'Synthetic host',touch:false});
 const a=await session({lang:'en',who:'Synthetic A',touch:true,viewport:{width:390,height:844}});
 const b=await session({lang:'en',who:'Synthetic B',touch:true,viewport:{width:568,height:320}});
 const section=x=>x.panel.locator('[data-island-visit-cook]');
 const action=(x,key)=>section(x).locator('[data-island-cook-action="'+key+'"]');
 const phase=(x,state)=>x.panel.locator('[data-island-visit-cook="'+state+'"]').waitFor();
 const find=(x,name)=>section(x).getByRole('button',{name,exact:true});
 const save=async x=>x.page.evaluate(()=>{
  const v=JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state;
  return {inventory:v.inventory,coins:v.coins,position:v.position,correct:localStorage.getItem('pixel_spire_mode_correct_counts_v1'),kitchen:v.recipeJournal,meals:v.lunchReceipt};
 });
 const saves=await Promise.all([pc,a,b].map(save));
 await pc.panel.getByLabel('見学できる範囲').selectOption('near');await pc.panel.getByRole('checkbox').check();
 await pc.click(pc.button('招待を開く',pc.panel));await pc.phase('hosting');
 const code=await pc.panel.locator('.island-visit-code').innerText();
 for(const x of [a,b]){
  await x.panel.getByLabel('Invitation code').fill(code);
  await x.click(x.button('Request a visit',x.panel));await x.phase('waiting');
  assert.equal(await section(x).count(),0);
 }
 const start=find(pc,'共同料理を始める');await start.focus();await pc.page.keyboard.press('Enter');await phase(pc,'prep');
 assert.equal(await pc.panel.locator('[data-island-visit-farm]').count(),0);
 for(const x of [a,b])assert.equal(await section(x).count(),0);
 const approve=()=>pc.click(pc.button(/見学者 [0-9]+を承認/,pc.panel).first());
 await approve();await a.phase('viewing');assert.equal(await section(b).count(),0);
 await a.click(find(a,'Join the kitchen'));await section(a).getByText('Waiting for two cooks.').waitFor();
 assert.equal(await action(a,'chop').count(),0);
 await approve();await b.phase('viewing');
 const joinB=find(b,'Join the kitchen');const rect=await joinB.boundingBox();assert(rect.width>=44&&rect.height>=44);
 await b.click(joinB);await a.click(action(a,'chop'));await phase(b,'broth');
 const stale=await a.page.evaluate(()=>window.cookLast);assert(stale&&JSON.parse(stale).move==='chop');
 await b.click(find(b,'Leave only the kitchen'));await find(b,'Join the kitchen').waitFor();
 await phase(a,'prep');await a.page.evaluate(data=>window.resendCook(data),stale);
 await pc.page.waitForTimeout(300);await phase(pc,'prep');assert.equal(await section(pc).locator('[data-island-cook-turn]').getAttribute('data-island-cook-turn'),'0');
 await b.click(find(b,'Join the kitchen'));await a.click(action(a,'chop'));assert.equal(await action(a,'broth').count(),0);
 await b.click(action(b,'broth'));await a.click(action(a,'stir'));await b.click(action(b,'season'));
 await phase(a,'simmer');assert.equal(await action(b,'serve').count(),0);
 await a.page.screenshot({path:join(output,'local-island-kitchen-simmer.png'),animations:'disabled'});
 await b.page.evaluate(()=>window.endLocalVisitTransport());await b.phase('paused');
 assert.equal(await section(b).count(),0);
 pondClockStart=performance.now();
 await b.click(b.button('Reconnect in this tab',b.panel));await b.phase('viewing');await phase(b,'serve');
 const serve=action(b,'serve');const square=await serve.boundingBox();assert(square.width>=44&&square.height>=44);
 await serve.focus();await b.page.keyboard.press('Enter');
 for(const x of [pc,a,b])await phase(x,'done');
 await a.page.screenshot({path:join(output,'local-island-kitchen-served.png'),animations:'disabled'});
 await pc.click(find(pc,'共同料理を終了'));
 await pc.panel.locator('[data-island-visit-farm]').waitFor();
 for(const x of [a,b]){await section(x).waitFor({state:'detached'});await x.panel.getByRole('img',{name:'Shared terrain-only map'}).waitFor();}
 await a.click(a.button('Back to bulletin board',a.panel));await a.panel.waitFor({state:'detached'});
 assert.deepEqual(await Promise.all([pc,a,b].map(save)),saves);
 for(const x of [pc,a,b])assert.deepEqual(x.errors,[]);
 console.log('PASS actual kitchen through ordinary bulletin: individually approved guests, alternating real recipe turns, server simmer cue, withdrawal and delayed WebSocket replay, actual guest reconnect, touch and keyboard, soup served, ordinary kitchen and saves unchanged');
}finally{
 await Promise.all(contexts.map(c=>c.close()));await browser?.close();await vite?.close();await visit.close();
}
