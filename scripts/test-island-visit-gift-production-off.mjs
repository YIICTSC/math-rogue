import assert from 'node:assert/strict';
import {createServer as reservePort} from 'node:net';
import {createRequire} from 'node:module';
import {mkdir,mkdtemp,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,relative,resolve} from 'node:path';
import {build as esbuild} from 'esbuild';
import {chromium} from 'playwright';
import {build,loadConfigFromFile,preview} from 'vite';

const root=process.cwd(),out=resolve(process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-production-visit-')));
const inputDir=await mkdtemp(join(root,'scripts','.island-production-guard-'));
const dist=join(out,'dist'),probe=reservePort();
const port=await new Promise((ok,no)=>{probe.once('error',no);probe.listen(0,'127.0.0.1',()=>ok(probe.address().port));});
await new Promise((ok,no)=>probe.close(err=>err?no(err):ok()));
const origin='http://127.0.0.1:'+port,at=Date.parse('2026-02-02T11:00:00+09:00');
let visit,server,browser;
try{
 await mkdir(out,{recursive:true});
 const {outputFiles:[socketBundle]}=await esbuild({entryPoints:['server/islandVisitLoopback.ts'],bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
 const lib={exports:{}};
 new Function('require','module','exports',socketBundle.text)(createRequire(import.meta.url),lib,lib.exports);
 visit=await lib.exports.startIslandVisitLoopback({enabled:true,origin,cooperativeEnabled:true,now:()=>at});
 Object.assign(process.env,{NODE_ENV:'production',VITE_ISLAND_VISIT_LOOPBACK:'1',VITE_ISLAND_VISIT_COOP:'1',VITE_ISLAND_VISIT_GIFT:'1',VITE_ISLAND_VISIT_FARM:'1',VITE_ISLAND_VISIT_COOK:'1',VITE_ISLAND_VISIT_LOOPBACK_PORT:String(visit.port)});
 const config=await loadConfigFromFile({command:'build',mode:'production',isSsrBuild:false,isPreview:false},resolve('vite.config.ts'));
 assert(config,'Read exact repository Vite production configuration');
 const plugins=(await Promise.all([config.config.plugins].flat(Infinity))).flat(Infinity).filter(Boolean);
 assert(plugins.some(p=>p.name==='startup-progress'),'Explicitly omit only site HTML loading plugin for fixture entry');
 const input=join(inputDir,'index.html');
 await writeFile(input,'<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Island production guard QA</title></head><body style="margin:0"><div id="root"></div><script type="module" src="./setup.ts"></script><script type="module" src="../fixtures/gakuro-island.tsx"></script></body></html>');
 await writeFile(join(inputDir,'setup.ts'),[
  "import {createIsland,writeIslandSave,canWalk} from '../../src/mini-games/gakuro-island/engine';",
  "import {islandFieldStationWorld,islandFieldStations} from '../../src/mini-games/gakuro-island/islandFieldStations';",
  "const qa=window as Window&{testIslandProductionEnv:unknown;seedProductionIsland:(at:number)=>unknown};",
  "qa.testIslandProductionEnv={dev:import.meta.env.DEV,prod:import.meta.env.PROD,mode:import.meta.env.MODE,visit:import.meta.env.VITE_ISLAND_VISIT_LOOPBACK,coop:import.meta.env.VITE_ISLAND_VISIT_COOP,gift:import.meta.env.VITE_ISLAND_VISIT_GIFT,farm:import.meta.env.VITE_ISLAND_VISIT_FARM,cook:import.meta.env.VITE_ISLAND_VISIT_COOK,port:import.meta.env.VITE_ISLAND_VISIT_LOOPBACK_PORT};",
  "qa.seedProductionIsland=(at)=>{const state=createIsland({seed:'ribbon-river',mode:'real',name:'QAの島',playerName:'QA Player',avatar:'high-school-warrior'},at); const world=islandFieldStationWorld(state),board=islandFieldStations(world).find(x=>x.id==='board'); const p=board&&world.tiles.find(q=>canWalk(world,q)&&Math.abs(q.x-board.x)+Math.abs(q.z-board.z)===1); if(!p)throw new Error('No synthetic bulletin-board approach'); state.position={x:p.x,z:p.z}; state.coins=321; localStorage.setItem('gakuro-island-save-v1',writeIslandSave(state)); localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low'); return {coins:state.coins,inventory:state.inventory,position:state.position,avatar:state.avatar};};",
 ].join('\n'));
 await build({...config.config,configFile:false,root,mode:'production',logLevel:'warn',publicDir:false,
  plugins:plugins.filter(p=>p.name!=='startup-progress'),
  build:{...config.config.build,outDir:dist,emptyOutDir:true,reportCompressedSize:false,
   rollupOptions:{...config.config.build.rollupOptions,input}}});
 const target=relative(root,input).replaceAll('\\','/');
 assert((await readdir(dist,{recursive:true})).includes(target),'The exact production transform emitted the HTML entry');
 server=await preview({configFile:false,root,publicDir:false,base:config.config.base,build:{outDir:dist},preview:{host:'127.0.0.1',port,strictPort:true,allowedHosts:['127.0.0.1']},logLevel:'error'});
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const ctx=await browser.newContext({viewport:{width:1040,height:740},locale:'ja-JP',serviceWorkers:'block'});
 const errors=[],sockets=[],requests=[];
 await ctx.addInitScript(({port})=>{
  const Original=window.WebSocket;
  window.visitQaSocketAttempts=[];
  window.WebSocket=new Proxy(Original,{construct(target,args,newTarget){
   const u=new URL(String(args[0]),location.href);
   if(u.port===String(port)||u.pathname==='/island-visit-loopback')window.visitQaSocketAttempts.push(String(u));
   return Reflect.construct(target,args,newTarget);
  }});
 },{port:visit.port});
 await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const page=await ctx.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 page.on('websocket',ws=>sockets.push(ws.url()));
 page.on('request',request=>requests.push(request.url()));
 page.setDefaultTimeout(30000);
 await page.clock.setFixedTime(at);
 const forced='?lang=ja&visit=1&coop=1&treasure=1&build=1&pond=1&insects=1&gift=1&farm=1&cook=1';
 const url=origin+'/'+target+forced;
 const response=await page.goto(url,{waitUntil:'domcontentloaded'});
 assert(response.ok(), 'Browse a built static HTML document');
 const injected={dev:false,prod:true,mode:'production',visit:'1',coop:'1',gift:'1',farm:'1',cook:'1',port:String(visit.port)};
 const seed=await page.evaluate(at=>window.seedProductionIsland(at),at);
 assert.deepEqual(await page.evaluate(()=>window.testIslandProductionEnv),injected);
 async function openIsland(){
  await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
  const pick=page.locator('[data-island-problem-entry]');
  await pick.getByRole('button',{name:'計算',exact:true}).click();
  await pick.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
  await pick.getByRole('button',{name:/この条件で開始/}).click();
  await page.getByRole('button',{name:/つづきから/}).click();
  await page.locator('[data-island-phase=field]').waitFor();
  assert.equal(await page.locator('[data-island-phase=field]').getAttribute('data-island-position'),seed.position.x+','+seed.position.z);
 }
 const visitMarkup='[data-island-visit-entry],[data-island-visit-panel],[data-island-visit-phase],[data-island-visit-cooperative],[data-island-visit-treasure],[data-island-visit-building],[data-island-visit-pond],[data-island-visit-gift],[data-island-visit-farm],[data-island-visit-cook]';
 const visitButtons=/見学を試す|見学に参加|協力観察|協力工作|宝さがし|共同宝探し|共同観察|共同虫取り|虫取りに参加|友だちの島|Treasure hunt|Request a visit|Build a blueprint|Start building|Join the building|Try an island visit|Start catching insects together|Join the insect-catching activity/i;
 async function assertVisitAbsent(p){
  assert.equal(await p.locator(visitMarkup).count(),0,'no regular visit or optional activity panels');
  assert.equal(await p.getByRole('button',{name:visitButtons}).count(),0,'no regular visit or optional activity buttons');
  assert.deepEqual(await p.evaluate(()=>window.visitQaSocketAttempts),[]);
 }
 async function checkBoard(){
  await page.locator('[data-island-learning-board-open]').click();
  await page.locator('[data-island-festival-open]').waitFor();
  await assertVisitAbsent(page);
  const data=await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state;
    return {coins:s.coins,inventory:s.inventory,position:s.position,avatar:s.avatar};
  });
  assert.deepEqual(data,seed);
 }
 await openIsland();await checkBoard();
 await page.reload({waitUntil:'domcontentloaded'});
 await openIsland();await checkBoard();
 // Neither the normal origin nor the independent listener offers a legacy HTTP page.
 const direct=await ctx.newPage();
 const appLegacy=await direct.goto(origin+'/island-visit-loopback'+forced,{waitUntil:'domcontentloaded'});
 assert.equal(appLegacy?.status(),404,'production fixture cannot be entered through the previous loopback route');
 await assertVisitAbsent(direct);
 const listenerLegacy=await ctx.request.get('http://127.0.0.1:'+visit.port+'/island-visit-loopback'+forced,{maxRedirects:0});
 assert.equal(listenerLegacy.status(),404,'a plain HTTP request is never a visit');
 await direct.close();
 assert.deepEqual(errors,[]);
 assert.equal(sockets.filter(s=>new URL(s).port===String(visit.port)||s.endsWith('/island-visit-loopback')).length,0);
 assert.equal(requests.filter(s=>new URL(s).port===String(visit.port)).length,0);

 console.log('PASS production-mode fixture: both experimental environment flags present, local server available, existing save/board/reload work; no normal visit, observations, treasure, construction, pond, cooperative insects, synthetic gifts, garden, kitchen, visitor network requests or legacy HTTP route.');
 console.log('Coverage: exact repository Vite production transform; synthetic Island entry; publicDir off and startup-progress HTML plugin omitted. No complete distribution, stores, CDN or hosted publishing tested.');
}finally{
 await browser?.close();
 await server?.close();
 if(visit)await visit.close();
 await rm(inputDir,{recursive:true,force:true});
}
